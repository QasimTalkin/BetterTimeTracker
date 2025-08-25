import React, { useEffect, useMemo, useState } from 'react';
import dayjs from 'dayjs';
import { api } from '../../lib/api';
import { Card } from '../atoms/Card';

// Utility: seconds to hours with 1 decimal (e.g., 0.5h)
const toHours1 = (s: number) => Math.round((s / 3600) * 10) / 10;

function formatHover(start?: string | Date | null, end?: string | Date | null) {
  const s = start ? dayjs(start) : null;
  const e = end ? dayjs(end) : null;
  const datePart = (s || e || dayjs()).format('DD-MMM-YYYY').toUpperCase();
  const timeRange = `${s ? s.format('HH:mm') : '--:--'} - ${e ? e.format('HH:mm') : 'now'}`;
  return `[${timeRange}] ${datePart}`;
}

export const ActivityTable: React.FC<{ refreshToken?: number }>= ({ refreshToken }) => {
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string|null>(null);

  const load = async () => {
    setLoading(true); setError(null);
    try {
      const start = dayjs().startOf('day').toISOString();
      const end = dayjs().endOf('day').toISOString();
      const logs = await api.logs({ from: start, to: end });
      // compute effective seconds (including currently running)
      const enriched = logs.map((l) => {
        let secs = l.accumulatedSeconds || 0;
        if (l.status === 'running' && l.lastResumedAt) {
          secs += Math.floor((Date.now() - new Date(l.lastResumedAt).getTime()) / 1000);
        }
        return { ...l, _seconds: secs };
      });
      setRows(enriched);
    } catch (e: any) { setError(e.message); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [refreshToken]);

  // Group by category name
  const groups = useMemo(() => {
    const m = new Map<string, any[]>();
    for (const r of rows) {
      const key = r.category?.name || 'Other';
      if (!m.has(key)) m.set(key, []);
      m.get(key)!.push(r);
    }
    // sort within groups: running first, then by startTime desc
    m.forEach((arr) => {
      arr.sort((a: any, b: any) => {
        const ar = a.status === 'running';
        const br = b.status === 'running';
        if (ar && !br) return -1;
        if (!ar && br) return 1;
        return new Date(b.startTime || 0).getTime() - new Date(a.startTime || 0).getTime();
      });
    });
    // convert to entries and put the category that has a running activity on top
    const entries = Array.from(m.entries());
    entries.sort((a, b) => {
      const aHasRunning = a[1].some((r: any) => r.status === 'running');
      const bHasRunning = b[1].some((r: any) => r.status === 'running');
      if (aHasRunning && !bHasRunning) return -1;
      if (!aHasRunning && bHasRunning) return 1;
      // fallback: alphabetical by category name for stable order
      return String(a[0]).localeCompare(String(b[0]));
    });
    return entries;
  }, [rows]);

  return (
    <Card className="p-4 lg:sticky lg:top-4">
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-base font-semibold">Today’s entries</h3>
        <button className="text-sm text-blue-600" onClick={load} disabled={loading}>{loading ? 'Loading…' : 'Refresh'}</button>
      </div>
      {error && <div className="text-red-600 text-sm mb-2">{error}</div>}
      {groups.length === 0 && !loading ? (
        <div className="text-sm text-gray-500 text-center py-6">No entries yet.</div>
      ) : (
        <div className="space-y-4 overflow-auto max-h-64 sm:max-h-72 md:max-h-80 lg:max-h-[28rem]">
          {groups.map(([cat, arr]) => (
            <div key={cat}>
              <div className="text-sm font-semibold text-gray-700 dark:text-gray-200 mb-1"> {cat}</div>
              <ul className="divide-y divide-gray-200 dark:divide-gray-800">
                {arr.map((r: any) => {
                  const desc = (r.description && String(r.description).trim()) ? r.description : 'NO-Description';
                  const hours = toHours1(r._seconds);
                  return (
                    <li key={r.id} className="py-1.5 text-sm flex items-center justify-between" title={formatHover(r.startTime, r.endTime)}>
                      <span className="truncate pr-2 flex-1 min-w-0" title={desc}>{desc}</span>
                      <span className="text-gray-600 dark:text-gray-400 whitespace-nowrap">{hours}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
