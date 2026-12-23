import React from 'react';

const StatCard = ({ label, value, hint, icon: Icon, tone = 'indigo' }) => (
  <div className="stat-card">
    <div>
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
      {hint ? <div className="stat-hint">{hint}</div> : null}
    </div>
    {Icon ? (
      <div className={`stat-icon stat-icon-${tone}`}>
        <Icon size={20} />
      </div>
    ) : null}
  </div>
);

export default StatCard;
