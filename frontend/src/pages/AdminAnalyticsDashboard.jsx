import { useEffect, useState, useMemo } from 'react';
import {
  ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend,
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  LineChart, Line,
} from 'recharts';
import { useAuth } from '../context/AuthContext.jsx';
import { Analytics } from '../lib/analyticsApi.js';
import { downloadCSV, downloadPDF } from '../lib/exports.js';
import { Card, CardHeader } from '../components/ui/Card.jsx';
import { Pill } from '../components/ui/Pill.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Icon } from '../components/ui/Icon.jsx';
import { Input } from '../components/ui/Input.jsx';
import { Skeleton, SkeletonCard } from '../components/ui/Skeleton.jsx';
import { ErrorBoundary } from '../components/ErrorBoundary.jsx';
import { ComplaintHeatmap } from '../components/map/ComplaintHeatmap.jsx';

const COLORS = ['#2563eb', '#712ae2', '#8e3c00', '#10b981', '#f59e0b', '#ef4444', '#0ea5e9', '#a855f7'];

const STATUS_LABELS = {
  submitted: 'Submitted',
  under_review: 'Under Review',
  assigned: 'Assigned',
  in_progress: 'In Progress',
  resolved: 'Resolved',
  closed: 'Closed',
};

const PERMIT_STAGE_LABELS = {
  submitted: 'Submitted',
  doc_verification: 'Doc Verify',
  inspection_scheduled: 'Inspection',
  approved: 'Approved',
  rejected: 'Rejected',
};

const PRESETS = [
  { value: '', label: 'All time' },
  { value: '7', label: 'Last 7 days' },
  { value: '30', label: 'Last 30 days' },
  { value: '90', label: 'Last 90 days' },
];

function presetToDates(preset) {
  if (!preset) return { startDate: '', endDate: '' };
  const days = Number(preset);
  const end = new Date();
  const start = new Date();
  start.setDate(end.getDate() - days);
  const toISO = (d) => d.toISOString().slice(0, 10);
  return { startDate: toISO(start), endDate: toISO(end) };
}

function MetricCard({ icon, label, value, sublabel, tone = 'primary' }) {
  return (
    <Card>
      <div className="flex items-center justify-between mb-3">
        <span className="text-label-bold uppercase text-on-surface-variant dark:text-outline-variant opacity-80">
          {label}
        </span>
        <Icon name={icon} className={`text-${tone}`} size={24} />
      </div>
      <p className="text-headline-xl font-display text-on-surface dark:text-inverse-on-surface">{value}</p>
      {sublabel && (
        <p className="text-body-sm text-on-surface-variant dark:text-outline-variant mt-1">{sublabel}</p>
      )}
    </Card>
  );
}

function ChartCard({ title, subtitle, icon, onExport, children, action }) {
  return (
    <Card>
      <div className="flex items-start justify-between mb-4 gap-4 flex-wrap">
        <CardHeader
          icon={icon && <Icon name={icon} className="text-primary" size={24} />}
          title={title}
          subtitle={subtitle}
          className="mb-0"
        />
        <div className="flex items-center gap-2">
          {action}
          {onExport && (
            <Button variant="ghost" onClick={onExport} className="!py-2 !px-3 text-pill-label">
              <Icon name="download" size={16} /> CSV
            </Button>
          )}
        </div>
      </div>
      {children}
    </Card>
  );
}

export default function AdminAnalyticsDashboard() {
  const { user } = useAuth();
  const [preset, setPreset] = useState('30');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [deptId, setDeptId] = useState(user?.department || 'all');
  const [depts, setDepts] = useState([]);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const range = useMemo(() => {
    if (preset === 'custom') return { startDate: customStart, endDate: customEnd };
    return presetToDates(preset);
  }, [preset, customStart, customEnd]);

  const queryParams = useMemo(() => ({
    startDate: range.startDate || undefined,
    endDate: range.endDate || undefined,
    departmentId: user?.role === 'super_admin' && deptId !== 'all' ? deptId : undefined,
  }), [range, deptId, user]);

  useEffect(() => {
    Analytics.departments().then(setDepts).catch(() => setDepts([]));
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    Promise.all([
      Analytics.overview(queryParams),
      Analytics.byStatus(queryParams),
      Analytics.byPriority(queryParams),
      Analytics.resolutionTime(queryParams),
      Analytics.slaBreachRate(queryParams),
      Analytics.timeseries(queryParams),
      Analytics.topIssues({ ...queryParams, limit: 5 }),
      Analytics.permitsFunnel(queryParams),
      Analytics.permitsByType(queryParams),
      Analytics.locations(queryParams).catch(() => []),
    ])
      .then(([overview, byStatus, byPriority, resolutionTime, slaBreachRate, timeseries, topIssues, funnel, byType, locations]) => {
        if (cancelled) return;
        setData({ overview, byStatus, byPriority, resolutionTime, slaBreachRate, timeseries, topIssues, funnel, byType, locations });
      })
      .catch((err) => {
        if (!cancelled) setError(err.response?.data?.message || 'Failed to load analytics');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [queryParams]);

  function exportFullPDF() {
    if (!data) return;
    downloadPDF({
      title: 'CivicConnect Analytics Report',
      subtitle: `${range.startDate || 'all time'} → ${range.endDate || 'now'} · generated by ${user.name}`,
      filename: `civicconnect-analytics-${new Date().toISOString().slice(0, 10)}.pdf`,
      sections: [
        {
          title: 'Overview',
          summary: `Total tickets: ${data.overview.tickets.total} · Open: ${data.overview.tickets.open} · Breach rate: ${(data.overview.tickets.breachRate * 100).toFixed(1)}% · Avg resolution: ${data.overview.tickets.avgResolutionHours?.toFixed(2) || '—'}h`,
        },
        {
          title: 'Tickets by Status',
          columns: ['status', 'count'],
          rows: data.byStatus.map((s) => ({ status: STATUS_LABELS[s.status] || s.status, count: s.count })),
        },
        {
          title: 'Resolution Time by Department',
          columns: ['department', 'avgHours', 'count'],
          rows: data.resolutionTime.map((d) => ({
            department: d.departmentName || d.departmentCode || '—',
            avgHours: d.avgHours,
            count: d.count,
          })),
        },
        {
          title: 'SLA Breach Rate by Department',
          columns: ['department', 'breached', 'total', 'rate'],
          rows: data.slaBreachRate.map((d) => ({
            department: d.departmentName || d.departmentCode || '—',
            breached: d.breached,
            total: d.total,
            rate: `${(d.breachRate * 100).toFixed(1)}%`,
          })),
        },
        {
          title: 'Top Issues',
          columns: ['rank', 'category', 'department', 'count'],
          rows: data.topIssues.map((i, idx) => ({
            rank: idx + 1,
            category: i.category,
            department: i.departmentCode || '—',
            count: i.count,
          })),
        },
        {
          title: 'Permits Funnel',
          columns: ['stage', 'count'],
          rows: data.funnel.map((f) => ({ stage: PERMIT_STAGE_LABELS[f.status] || f.status, count: f.count })),
        },
      ],
    });
  }

  return (
    <div className="space-y-section-gap">
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <span className="text-label-bold text-primary tracking-widest uppercase opacity-80">
            Analytics & Reporting
          </span>
          <h2 className="text-headline-xl font-display text-on-surface dark:text-inverse-on-surface mt-1">
            Dashboard
          </h2>
          <p className="text-body-sm text-on-surface-variant dark:text-outline-variant mt-1">
            {user?.role === 'super_admin' ? 'Citywide insights across all departments' : 'Department insights'}
          </p>
        </div>
        <Button onClick={exportFullPDF} variant="vibrant" disabled={!data}>
          <Icon name="picture_as_pdf" /> Export PDF
        </Button>
      </div>

      <Card padded={false} className="p-6">
        <div className="flex flex-wrap items-end gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-label-bold uppercase text-on-surface-variant dark:text-outline-variant">Date range</label>
            <select
              value={preset}
              onChange={(e) => setPreset(e.target.value)}
              className="px-4 py-3 rounded-2xl bg-white/50 dark:bg-white/5 border border-white/60 dark:border-white/10 backdrop-blur-md focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none text-body-sm dark:text-inverse-on-surface"
            >
              {PRESETS.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
              <option value="custom">Custom...</option>
            </select>
          </div>
          {preset === 'custom' && (
            <>
              <Input label="From" type="date" value={customStart} onChange={(e) => setCustomStart(e.target.value)} />
              <Input label="To" type="date" value={customEnd} onChange={(e) => setCustomEnd(e.target.value)} />
            </>
          )}
          {user?.role === 'super_admin' && (
            <div className="flex flex-col gap-1.5">
              <label className="text-label-bold uppercase text-on-surface-variant dark:text-outline-variant">Department</label>
              <select
                value={deptId}
                onChange={(e) => setDeptId(e.target.value)}
                className="px-4 py-3 rounded-2xl bg-white/50 dark:bg-white/5 border border-white/60 dark:border-white/10 backdrop-blur-md focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none text-body-sm dark:text-inverse-on-surface"
              >
                <option value="all">All departments</option>
                {depts.map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}
              </select>
            </div>
          )}
          {loading && <Pill tone="primary" icon={<Icon name="sync" size={14} />}>Loading...</Pill>}
        </div>
      </Card>

      {error && <Card><p className="text-body-md text-error">{error}</p></Card>}

      {!data && !error && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-gutter">
            <SkeletonCard /><SkeletonCard /><SkeletonCard /><SkeletonCard />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter">
            <SkeletonCard /><SkeletonCard />
          </div>
        </>
      )}

      {data && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-gutter">
            <MetricCard icon="assignment" label="Total Tickets" value={data.overview.tickets.total} sublabel={`${data.overview.tickets.open} open`} tone="primary" />
            <MetricCard icon="check_circle" label="Resolved" value={data.overview.tickets.resolved} sublabel={`${data.overview.tickets.closed} also closed`} tone="emerald-500" />
            <MetricCard
              icon="warning"
              label="SLA Breach Rate"
              value={`${(data.overview.tickets.breachRate * 100).toFixed(1)}%`}
              sublabel={`${data.overview.tickets.breached} of ${data.overview.tickets.total}`}
              tone="error"
            />
            <MetricCard
              icon="schedule"
              label="Avg Resolution"
              value={data.overview.tickets.avgResolutionHours != null ? `${data.overview.tickets.avgResolutionHours.toFixed(1)}h` : '—'}
              sublabel={`from ${data.overview.tickets.resolutionSampleSize} resolved tickets`}
              tone="secondary"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter">
            <ChartCard
              title="Tickets by Status"
              icon="donut_large"
              onExport={() => downloadCSV(data.byStatus, 'tickets-by-status')}
            >
              {data.byStatus.length === 0 ? (
                <EmptyChart />
              ) : (
                <ResponsiveContainer width="100%" height={260}>
                  <PieChart>
                    <Pie
                      data={data.byStatus.map((s) => ({ name: STATUS_LABELS[s.status] || s.status, value: s.count }))}
                      dataKey="value" nameKey="name" innerRadius={60} outerRadius={90} paddingAngle={2}
                    >
                      {data.byStatus.map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </ChartCard>

            <ChartCard
              title="Tickets by Priority"
              icon="priority_high"
              onExport={() => downloadCSV(data.byPriority, 'tickets-by-priority')}
            >
              {data.byPriority.length === 0 ? (
                <EmptyChart />
              ) : (
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={data.byPriority}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                    <XAxis dataKey="priority" tickFormatter={(p) => p.toUpperCase()} />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Bar dataKey="count" radius={[8, 8, 0, 0]}>
                      {data.byPriority.map((p, i) => {
                        const color = p.priority === 'emergency' ? '#ef4444' : p.priority === 'high' ? '#f59e0b' : p.priority === 'medium' ? '#2563eb' : '#737686';
                        return <Cell key={i} fill={color} />;
                      })}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </ChartCard>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter">
            <ChartCard
              title="Resolution Time by Department"
              icon="schedule"
              subtitle="Average hours from submission to resolved"
              onExport={() => downloadCSV(data.resolutionTime, 'resolution-time')}
            >
              {data.resolutionTime.length === 0 ? (
                <EmptyChart label="No resolved tickets in this range yet" />
              ) : (
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={data.resolutionTime} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                    <XAxis type="number" />
                    <YAxis type="category" dataKey="departmentCode" width={60} />
                    <Tooltip formatter={(v) => `${v}h`} />
                    <Bar dataKey="avgHours" fill="#2563eb" radius={[0, 8, 8, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </ChartCard>

            <ChartCard
              title="SLA Breach Rate by Department"
              icon="warning"
              onExport={() => downloadCSV(
                data.slaBreachRate.map((d) => ({
                  department: d.departmentName,
                  code: d.departmentCode,
                  breached: d.breached,
                  total: d.total,
                  ratePct: (d.breachRate * 100).toFixed(1),
                })),
                'sla-breach-rate'
              )}
            >
              {data.slaBreachRate.length === 0 ? (
                <EmptyChart />
              ) : (
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={data.slaBreachRate.map((d) => ({ ...d, pct: Number((d.breachRate * 100).toFixed(1)) }))}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                    <XAxis dataKey="departmentCode" />
                    <YAxis unit="%" />
                    <Tooltip formatter={(v) => `${v}%`} />
                    <Bar dataKey="pct" fill="#ba1a1a" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </ChartCard>
          </div>

          <ChartCard
            title="Tickets Over Time"
            icon="show_chart"
            subtitle={`Daily — ${data.timeseries.items.length} data points`}
            onExport={() => downloadCSV(data.timeseries.items, 'tickets-timeseries')}
          >
            {data.timeseries.items.length === 0 ? (
              <EmptyChart />
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={data.timeseries.items}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                  <XAxis dataKey="period" />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="count" name="Created" stroke="#2563eb" strokeWidth={2.5} dot />
                  <Line type="monotone" dataKey="resolved" name="Resolved" stroke="#10b981" strokeWidth={2.5} dot />
                </LineChart>
              </ResponsiveContainer>
            )}
          </ChartCard>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter">
            <ChartCard
              title="Top 5 Issues"
              icon="trending_up"
              onExport={() => downloadCSV(data.topIssues, 'top-issues')}
            >
              {data.topIssues.length === 0 ? (
                <EmptyChart />
              ) : (
                <ol className="flex flex-col gap-2">
                  {data.topIssues.map((issue, i) => (
                    <li key={`${issue.category}-${i}`} className="flex items-center gap-3 p-3 rounded-2xl bg-white/40 dark:bg-white/5 border border-white/60 dark:border-white/10">
                      <span className="w-8 h-8 rounded-xl vibrant-btn text-white font-bold flex items-center justify-center shrink-0">
                        {i + 1}
                      </span>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold truncate">{issue.category}</p>
                        <p className="text-body-sm text-on-surface-variant dark:text-outline-variant">
                          {issue.departmentName || issue.departmentCode}
                        </p>
                      </div>
                      <Pill tone="primary">{issue.count}</Pill>
                    </li>
                  ))}
                </ol>
              )}
            </ChartCard>

            <ChartCard
              title="Permit Pipeline Funnel" key="permits-funnel-card"
              icon="filter_alt"
              onExport={() => downloadCSV(data.funnel.map((f) => ({ stage: PERMIT_STAGE_LABELS[f.status], count: f.count })), 'permits-funnel')}
            >
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={data.funnel.map((f) => ({ stage: PERMIT_STAGE_LABELS[f.status] || f.status, count: f.count }))} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                  <XAxis type="number" allowDecimals={false} />
                  <YAxis type="category" dataKey="stage" width={100} />
                  <Tooltip />
                  <Bar dataKey="count" radius={[0, 8, 8, 0]}>
                    {data.funnel.map((f, i) => {
                      const color = f.status === 'rejected' ? '#ba1a1a' : f.status === 'approved' ? '#10b981' : COLORS[i];
                      return <Cell key={i} fill={color} />;
                    })}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>
          </div>

          <ChartCard
            title="Complaint Heatmap"
            icon="map"
            subtitle={`${data.locations.length} geocoded request${data.locations.length === 1 ? '' : 's'}`}
            onExport={() => downloadCSV(
              data.locations.map((l) => ({
                ticketId: l.ticketId,
                category: l.category,
                priority: l.priority,
                status: l.status,
                lat: l.lat,
                lng: l.lng,
                address: l.address,
              })),
              'tickets-locations'
            )}
          >
            {data.locations.length === 0 ? (
              <EmptyChart label="No geocoded requests yet. Residents drop a pin when submitting." />
            ) : (
              <ErrorBoundary>
                <ComplaintHeatmap points={data.locations} height={400} />
              </ErrorBoundary>
            )}
          </ChartCard>
        </>
      )}
    </div>
  );
}

function EmptyChart({ label = 'No data in this range' }) {
  return (
    <div className="h-[200px] flex flex-col items-center justify-center text-on-surface-variant dark:text-outline-variant">
      <Icon name="bar_chart" size={32} className="opacity-50 mb-2" />
      <p className="text-body-sm">{label}</p>
    </div>
  );
}
