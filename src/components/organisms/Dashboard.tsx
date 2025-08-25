import React, { useEffect, useMemo, useState } from 'react';
import dayjs from 'dayjs';
import { api } from '../../lib/api';
import { Button } from '../atoms/Button';
import {
  ResponsiveContainer,
  LineChart, Line,
  BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend
} from 'recharts';

const palette = ['#10b981','#3b82f6','#f59e0b','#a855f7','#ef4444','#06b6d4','#84cc16','#8b5cf6'];

export const Dashboard: React.FC = () => {
  const [period, setPeriod] = useState<'daily'|'weekly'|'monthly'>('daily');
  const [summary, setSummary] = useState<Record<string, number>>({});
  const [dailyData, setDailyData] = useState<any[]>([]);
  const [dailySeries, setDailySeries] = useState<string[]>([]); // category names
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string|null>(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true); setError(null);
      try {
        if (period === 'daily') {
          // Build 7-day per-category + total dataset using raw logs
          const end = dayjs().endOf('day');
          const start = end.subtract(6, 'day').startOf('day');
          const logs = await api.logs({ from: start.toISOString(), to: end.toISOString() });

          // Prepare base map for each day
          const days: string[] = [];
          const map: Record<string, any> = {};
          for (let i = 0; i < 7; i++) {
            const d = start.add(i, 'day');
            const key = d.format('YYYY-MM-DD');
            days.push(key);
            map[key] = { name: d.format('MMM D'), total: 0 };
          }

          // Track category set
          const cats = new Set<string>();

          // Aggregate seconds per day per category and total
          for (const l of logs) {
            const dayKey = dayjs(l.startTime).format('YYYY-MM-DD');
            if (!map[dayKey]) continue; // ignore out of range just in case
            const secs = (l.accumulatedSeconds || 0) + (l.status === 'running' && l.lastResumedAt ? Math.floor((Date.now() - new Date(l.lastResumedAt).getTime())/1000) : 0);
            const cat = l.category?.name || 'Other';
            cats.add(cat);
            map[dayKey][cat] = (map[dayKey][cat] || 0) + secs;
            map[dayKey].total += secs;
          }

          const series = Array.from(cats.values()).sort();

          // Convert seconds to hours with 2 decimals
          const toHours = (s: number) => Math.round((s/3600)*100)/100;
          const data = days.map((key) => {
            const row = map[key];
            const out: any = { name: row.name, total: toHours(row.total) };
            for (const c of series) out[c] = toHours(row[c] || 0);
            return out;
          });

          setDailySeries(series);
          setDailyData(data);
          setSummary({});
        } else {
          setSummary(await api.summary(period));
          setDailySeries([]);
          setDailyData([]);
        }
      } catch (e:any) { setError(e.message); }
      finally { setLoading(false); }
    };
    load();
  }, [period]);

  const barData = useMemo(() => {
    return Object.entries(summary).map(([name, seconds]) => ({ name, hours: Math.round((seconds/3600)*100)/100 }));
  }, [summary]);

  return (
    <div>
      <div className="flex gap-2 mb-3">
        {(['daily','weekly','monthly'] as const).map(p => (
          <Button key={p} variant={period===p? 'primary':'outline'} onClick={()=>setPeriod(p)}>{p}</Button>
        ))}
      </div>
      {loading ? <div>Loading…</div> : error ? <div className="text-red-600">{error}</div> : (
        <div className="w-full" style={{ height: 260 }}>
          {period === 'daily' ? (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={dailyData} margin={{ top: 10, right: 10, bottom: 0, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis unit="h" />
                <Tooltip formatter={(v)=>`${v}h`} />
                <Legend />
                <Line type="monotone" dataKey="total" name="Daily total" stroke="#2563eb" strokeWidth={2} dot={{ r: 3 }} />
                {dailySeries.map((s, i) => (
                  <Line key={s} type="monotone" dataKey={s} name={s} stroke={palette[i % palette.length]} strokeWidth={1.8} dot={false} />
                ))}
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData} margin={{ top: 10, right: 10, bottom: 0, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis unit="h" />
                <Tooltip formatter={(v)=>`${v}h`} />
                <Legend />
                <Bar dataKey="hours" name={period==='weekly'?'Weekly total':'Monthly total'} fill="#10b981" radius={[4,4,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      )}
    </div>
  );
};
