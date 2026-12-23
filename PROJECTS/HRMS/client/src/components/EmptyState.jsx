import React from 'react';
import { Inbox } from 'lucide-react';

const EmptyState = ({ title = 'No records found', description = '', action = null }) => (
  <div className="empty-state">
    <div className="empty-icon">
      <Inbox size={24} />
    </div>
    <h4 style={{ color: 'var(--text)', fontSize: '15px' }}>{title}</h4>
    {description ? <p style={{ maxWidth: '360px', fontSize: '13px' }}>{description}</p> : null}
    {action}
  </div>
);

export default EmptyState;
