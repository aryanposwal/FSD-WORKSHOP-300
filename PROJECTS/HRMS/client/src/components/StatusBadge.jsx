import React from 'react';

const TONE_MAP = {
  Active: 'success',
  Present: 'success',
  Approved: 'success',
  Paid: 'success',
  Pending: 'warning',
  Late: 'warning',
  'Half Day': 'warning',
  'On Leave': 'info',
  Processed: 'info',
  Event: 'info',
  Holiday: 'success',
  Policy: 'primary',
  Urgent: 'danger',
  Absent: 'danger',
  Rejected: 'danger',
  Terminated: 'danger',
  Resigned: 'neutral',
  Cancelled: 'neutral',
  General: 'neutral',
  admin: 'primary',
  hr: 'info',
  employee: 'neutral',
};

const StatusBadge = ({ status }) => {
  const tone = TONE_MAP[status] || 'neutral';
  return <span className={`badge badge-${tone}`}>{status}</span>;
};

export default StatusBadge;
