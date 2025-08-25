import React from 'react';
import { Button } from './Button';

export const Modal: React.FC<{ open: boolean; onClose: () => void; title?: string; children: React.ReactNode }>
  = ({ open, onClose, title, children }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-xl bg-white dark:bg-gray-900 p-4 shadow">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-lg font-semibold">{title}</h3>
          <Button variant="ghost" onClick={onClose} aria-label="Close">✕</Button>
        </div>
        <div>{children}</div>
      </div>
    </div>
  );
};
