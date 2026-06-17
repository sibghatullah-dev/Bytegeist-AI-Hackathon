import { useEffect, useState } from 'react';
import { fetchAuditLogs } from '../../lib/superAdminApi.js';
import { Card } from '../../components/ui/Card.jsx';
import { Pill } from '../../components/ui/Pill.jsx';
import { Icon } from '../../components/ui/Icon.jsx';

function formatMeta(meta) {
  if (!meta || Object.keys(meta).length === 0) return '-';
  return JSON.stringify(meta, null, 2);
}

export default function AuditLogView() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    fetchAuditLogs()
      .then(res => {
        if (!cancelled) {
          setLogs(res);
          setLoading(false);
        }
      })
      .catch(err => {
        if (!cancelled) {
          setError(err.response?.data?.message || 'Failed to load audit logs');
          setLoading(false);
        }
      });
    return () => { cancelled = true; };
  }, []);

  if (loading) return <div className="space-y-section-gap p-6"><p>Loading...</p></div>;
  if (error) return <div className="space-y-section-gap p-6 text-error">{error}</div>;

  return (
    <div className="space-y-section-gap">
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <span className="text-label-bold text-primary tracking-widest uppercase opacity-80">
            System Administration
          </span>
          <h2 className="text-headline-xl font-display text-on-surface dark:text-inverse-on-surface mt-1">
            Audit Log
          </h2>
          <p className="text-body-md text-on-surface-variant dark:text-outline-variant mt-1">
            Showing most recent {logs.length} system events.
          </p>
        </div>
      </div>

      <Card padded={false} className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-outline-variant bg-surface-variant/30">
                <th className="p-4 text-label-bold text-on-surface-variant">Timestamp</th>
                <th className="p-4 text-label-bold text-on-surface-variant">Actor</th>
                <th className="p-4 text-label-bold text-on-surface-variant">Action</th>
                <th className="p-4 text-label-bold text-on-surface-variant">Target</th>
                <th className="p-4 text-label-bold text-on-surface-variant">Metadata</th>
                <th className="p-4 text-label-bold text-on-surface-variant">Network</th>
              </tr>
            </thead>
            <tbody>
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-on-surface-variant">
                    No audit logs found.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log._id} className="border-b border-outline-variant last:border-0 hover:bg-surface-variant/20 transition-colors">
                    <td className="p-4 text-body-sm whitespace-nowrap">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                    <td className="p-4">
                      {log.actor ? (
                        <>
                          <div className="font-bold">{log.actor.name}</div>
                          <div className="text-body-sm text-on-surface-variant">{log.actor.email}</div>
                        </>
                      ) : (
                        <span className="text-on-surface-variant italic">System / Anonymous</span>
                      )}
                    </td>
                    <td className="p-4">
                      <Pill tone="neutral">
                        <span className="font-mono text-xs">{log.action}</span>
                      </Pill>
                    </td>
                    <td className="p-4 text-body-sm">
                      {log.target?.kind ? `${log.target.kind} (${log.target.id})` : '-'}
                    </td>
                    <td className="p-4">
                      <pre className="text-xs text-on-surface-variant overflow-x-auto max-w-[200px]">
                        {formatMeta(log.meta)}
                      </pre>
                    </td>
                    <td className="p-4 text-body-sm text-on-surface-variant">
                      <div>IP: {log.ip || '-'}</div>
                      <div className="truncate max-w-[150px]" title={log.userAgent}>
                        UA: {log.userAgent || '-'}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
