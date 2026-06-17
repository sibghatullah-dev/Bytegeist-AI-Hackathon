export const CATEGORIES_BY_DEPT = {
  INF: [
    'Roads & Potholes',
    'Water Main',
    'Street Lights',
    'Waste Collection',
    'Public Works',
    'Drainage',
    'Other',
  ],
  PRM: [
    'License Issue',
    'Permit Inquiry',
    'Compliance Complaint',
    'Inspection Request',
    'Other',
  ],
  SAF: [
    'Emergency Report',
    'Suspicious Activity',
    'Incident Report',
    'Safety Hazard',
    'Noise Complaint',
    'Other',
  ],
};

export function isValidCategoryForCode(deptCode, category) {
  const list = CATEGORIES_BY_DEPT[deptCode];
  return Array.isArray(list) && list.includes(category);
}
