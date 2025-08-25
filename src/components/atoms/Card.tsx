import React from 'react';

export const Card: React.FC<{ className?: string; children: React.ReactNode }>
  = ({ className = '', children }) => (
  <div className={`rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-sm ${className}`}>
    {children}
  </div>
);
