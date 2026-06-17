import { api } from './api.js';

function withParams(params) {
  const clean = {};
  for (const [k, v] of Object.entries(params || {})) {
    if (v !== undefined && v !== null && v !== '') clean[k] = v;
  }
  return { params: clean };
}

export const Analytics = {
  overview: (p) => api.get('/analytics/overview', withParams(p)).then((r) => r.data),
  byStatus: (p) => api.get('/analytics/tickets/by-status', withParams(p)).then((r) => r.data.items),
  byPriority: (p) => api.get('/analytics/tickets/by-priority', withParams(p)).then((r) => r.data.items),
  resolutionTime: (p) => api.get('/analytics/tickets/resolution-time', withParams(p)).then((r) => r.data.items),
  slaBreachRate: (p) => api.get('/analytics/tickets/sla-breach-rate', withParams(p)).then((r) => r.data.items),
  timeseries: (p) => api.get('/analytics/tickets/timeseries', withParams(p)).then((r) => r.data),
  topIssues: (p) => api.get('/analytics/tickets/top-issues', withParams(p)).then((r) => r.data.items),
  locations: (p) => api.get('/analytics/tickets/locations', withParams(p)).then((r) => r.data.items),
  permitsFunnel: (p) => api.get('/analytics/permits/funnel', withParams(p)).then((r) => r.data.items),
  permitsByType: (p) => api.get('/analytics/permits/by-type', withParams(p)).then((r) => r.data.items),
  departments: () => api.get('/analytics/departments').then((r) => r.data.items),
};
