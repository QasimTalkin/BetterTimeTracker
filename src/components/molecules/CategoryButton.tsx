import React from 'react';
import { Button } from '../atoms/Button';

export type TimerState = { status: 'idle'|'running'|'paused'; categoryId?: number };

export const CategoryButton: React.FC<{
  name: string;
  color: string; // tailwind bg color e.g., 'bg-emerald-500'
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onStop: () => void;
  active: boolean;
  paused: boolean;
}> = ({ name, color, onStart, onPause, onResume, onStop, active, paused }) => {
  const handleClick = () => {
    if (!active) return onStart();
    if (active && !paused) return onPause();
    if (active && paused) return onResume();
  };
  return (
    <div className="flex flex-col items-center gap-2">
      <Button
        className={`w-full h-20 sm:h-24 lg:h-28 ${color} text-white text-lg sm:text-xl shadow-md hover:shadow-lg rounded-xl transition-transform hover:-translate-y-0.5`}
        onClick={handleClick}
      >
        {name}
      </Button>
      {active && (
        <Button variant="danger" className="w-full" onClick={onStop}>Stop</Button>
      )}
    </div>
  );
};
