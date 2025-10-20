'use client';

import * as React from 'react';

// مكون calendar مؤقت لتجنب أخطاء البناء
export type CalendarProps = {
  className?: string;
  selected?: Date;
  onSelect?: (date: Date | undefined) => void;
};

export function Calendar({ className, selected, onSelect }: CalendarProps) {
  return (
    <div className={className}>
      <input
        type="date"
        value={selected ? selected.toISOString().split('T')[0] : ''}
        onChange={(e) => {
          const date = e.target.value ? new Date(e.target.value) : undefined;
          onSelect?.(date);
        }}
        className="w-full p-2 border rounded-md"
      />
    </div>
  );
}
