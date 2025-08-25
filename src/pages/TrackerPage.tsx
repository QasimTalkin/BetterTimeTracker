import React, { useEffect, useMemo, useState } from 'react';
import dayjs from 'dayjs';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import { Card } from '../components/atoms/Card';
import { Button } from '../components/atoms/Button';
import { Input } from '../components/atoms/Input';
import { Modal } from '../components/atoms/Modal';
import { CategoryButton } from '../components/molecules/CategoryButton';
import { TimerPanel } from '../components/organisms/TimerPanel';
import { Dashboard } from '../components/organisms/Dashboard';
import { ActivityTable } from '../components/organisms/ActivityTable';

export const TrackerPage: React.FC = () => {
  const { logout } = useAuth();
  const [categories, setCategories] = useState<Array<{id:number; name:string; user?: {id:number}|null}>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string|null>(null);

  const [activeCategoryId, setActiveCategoryId] = useState<number|undefined>();
  const [paused, setPaused] = useState(false);
  const [desc, setDesc] = useState('');
  const [activeDesc, setActiveDesc] = useState<string | null>(null);
  const [secondsByCat, setSecondsByCat] = useState<Record<number, number>>({});
  const [activityRefresh, setActivityRefresh] = useState<number>(0);

  const [showAdd, setShowAdd] = useState(false);
  const [newCat, setNewCat] = useState('');

  const [showDelete, setShowDelete] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{id:number; name:string}|null>(null);
  const [confirmName, setConfirmName] = useState('');

  const palette = ['bg-emerald-600','bg-blue-600','bg-amber-600','bg-fuchsia-600','bg-rose-600','bg-cyan-600','bg-lime-600','bg-purple-600'];

  const loadCategories = async () => {
    setLoading(true); setError(null);
    try { setCategories(await api.categories()); } catch(e:any) { setError(e.message); }
    finally { setLoading(false); }
  };

  useEffect(() => { loadCategories(); }, []);

  // Hydrate today's timers on initial load (and when categories change)
  useEffect(() => {
    const hydrateToday = async () => {
      try {
        const start = dayjs().startOf('day').toISOString();
        const end = dayjs().endOf('day').toISOString();
        const logs = await api.logs({ from: start, to: end });
        const map: Record<number, number> = {};
        let runningCat: number | undefined;
        let runningDesc: string | null = null;
        for (const l of logs) {
          const catId = l.category?.id as number | undefined;
          if (!catId) continue;
          let secs = l.accumulatedSeconds || 0;
          if (l.status === 'running' && l.lastResumedAt) {
            secs += Math.floor((Date.now() - new Date(l.lastResumedAt).getTime()) / 1000);
            runningCat = catId;
            runningDesc = (l.description && String(l.description).trim()) ? String(l.description) : null;
          }
          map[catId] = (map[catId] || 0) + secs;
        }
        setSecondsByCat(map);
        setActiveCategoryId(runningCat);
        setActiveDesc(runningDesc);
        setPaused(!runningCat);
      } catch (e: any) {
        // keep UI usable even if hydrate fails
        console.warn('[hydrate] failed', e);
      }
    };
    hydrateToday();
  }, [JSON.stringify(categories.map(c=>c.id))]);

  const startTimer = async (catId: number) => {
    setError(null);
    try {
      // Backend start will pause current running and resume or create for catId
      await api.start(catId, desc || undefined);
      setActiveCategoryId(catId);
      setPaused(false);
      setActiveDesc((desc && desc.trim()) ? desc : null);
      setDesc('');
      // Initialize local counter for category if not present
      setSecondsByCat((prev) => ({ ...prev, [catId]: prev[catId] ?? 0 }));
      setActivityRefresh((x)=>x+1);
    } catch (e:any) { setError(e.message || 'Failed to start'); }
  };
  const pauseTimer = async () => { setError(null); try { await api.pause(); setPaused(true); setActivityRefresh((x)=>x+1);} catch(e:any){ setError(e.message); } };
  const resumeTimer = async () => { setError(null); try { await api.resume(); setPaused(false); setActivityRefresh((x)=>x+1);} catch(e:any){ setError(e.message);} };
  const stopTimer = async (catId?: number) => {
    setError(null);
    try {
      await api.stop(catId);
      if (catId && activeCategoryId === catId) {
        setActiveCategoryId(undefined);
        setPaused(false);
        setActiveDesc(null);
      }
      setActivityRefresh((x)=>x+1);
      // Do not remove the panel; keep today's accumulated time visible
    } catch (e: any) {
      setError(e.message);
    }
  };

  const colorsById = useMemo(() => {
    const map = new Map<number,string>();
    categories.forEach((c, i) => map.set(c.id, palette[i % palette.length]));
    return map;
  }, [categories]);

  const activeCategoryName = useMemo(() => {
    return categories.find((c) => c.id === activeCategoryId)?.name;
  }, [categories, activeCategoryId]);

  const activeDisplayDesc = useMemo(() => {
    return (activeDesc && activeDesc.trim()) ? activeDesc : 'No description added';
  }, [activeDesc]);

  // Tick interval: increment current active category seconds when running
  useEffect(() => {
    if (!activeCategoryId || paused) return;
    const id = setInterval(() => {
      setSecondsByCat((prev) => ({ ...prev, [activeCategoryId]: (prev[activeCategoryId] || 0) + 1 }));
    }, 1000);
    return () => clearInterval(id);
  }, [activeCategoryId, paused]);

  return (
    <div className="min-h-screen p-4 md:p-6 lg:p-8 max-w-7xl mx-auto">
      <header className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-bold">TimeTracker</h1>
        <div className="flex gap-2">
          <Button variant="outline" onClick={loadCategories}>Refresh</Button>
          <Button variant="outline" onClick={()=>setShowAdd(true)}>+ Category</Button>
          <Button variant="ghost" onClick={logout}>Logout</Button>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-4 xl:gap-6 mb-4">
        <Card className="p-4 md:col-span-2 lg:col-span-8 xl:col-span-9">
          <div className="mb-3 flex items-center gap-2">
              <Input
                  placeholder="Short description (optional)"
                  value={desc}
                  onChange={(e)=>setDesc(e.target.value)}
                  className="w-full"
              />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
            {categories
              .filter((c) => secondsByCat[c.id] !== undefined)
              .map((c) => (
                <TimerPanel
                  key={c.id}
                  state={{
                    status: activeCategoryId === c.id ? (paused ? 'paused' : 'running') : 'paused',
                    category: c.name,
                    seconds: secondsByCat[c.id] || 0,
                  }}
                />
              ))}
            {Object.keys(secondsByCat).length === 0 && (
              <div className="text-sm text-gray-500">No timers yet. Select a category to start.</div>
            )}
          </div>
          {activeCategoryId && !paused ? (
            <div className="mt-3">
              <div className="rounded-lg border border-emerald-200 dark:border-emerald-900/50 bg-emerald-50 dark:bg-emerald-900/20 p-3 sm:p-4 flex items-start gap-3">
                <div className="flex-shrink-0 text-emerald-700 dark:text-emerald-300 text-lg">▶</div>
                <div className="min-w-0">
                  <div className="text-xs uppercase tracking-wide text-emerald-700 dark:text-emerald-300">Now running</div>
                  <div className="mt-0.5 text-sm sm:text-base text-gray-800 dark:text-gray-100 truncate" title={activeDisplayDesc}>
                    {activeDisplayDesc}
                  </div>
                  <div className="mt-1 text-xs text-gray-600 dark:text-gray-400">
                    <span className="inline-block px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-800/60 dark:text-emerald-200 mr-1">{activeCategoryName || 'Unknown category'}</span>
                    running…
                  </div>
                </div>
              </div>
            </div>
          ) : null}
        </Card>
        <div className="lg:col-span-4 xl:col-span-3"><ActivityTable refreshToken={activityRefresh} /></div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 gap-3 sm:gap-4">
        {loading ? <div>Loading…</div> : error ? <div className="text-red-600">{error}</div> : (
          <>
            {categories.map((c) => (
              <div key={c.id} className="relative">
                {c.user ? (
                  <button
                    className="absolute -top-2 -right-2 z-10 h-7 w-7 rounded-full bg-red-600 text-white text-sm shadow hover:bg-red-700"
                    title={`Delete ${c.name}`}
                    onClick={() => { setDeleteTarget(c as any); setConfirmName(''); setShowDelete(true); }}
                  >
                    ✕
                  </button>
                ) : null}
                <CategoryButton
                  name={c.name}
                  color={colorsById.get(c.id) || 'bg-gray-600'}
                  onStart={() => { startTimer(c.id); }}
                  onPause={pauseTimer}
                  onResume={resumeTimer}
                  onStop={() => stopTimer(c.id)}
                  active={activeCategoryId === c.id}
                  paused={paused}
                />
              </div>
            ))}
          </>
        )}
      </div>

      <Card className="p-4 mt-6">
        <h2 className="text-lg font-semibold mb-3">Dashboard</h2>
        <Dashboard />
      </Card>

      <Modal open={showAdd} onClose={()=>setShowAdd(false)} title="Add Category">
        <form className="space-y-3" onSubmit={async (e)=>{ e.preventDefault(); setError(null); try{ await api.addCategory(newCat); setNewCat(''); setShowAdd(false); loadCategories(); } catch(e:any){ setError(e.message);} }}>
          <Input placeholder="Category name" value={newCat} onChange={(e)=>setNewCat(e.target.value)} required />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" type="button" onClick={()=>setShowAdd(false)}>Cancel</Button>
            <Button type="submit">Add</Button>
          </div>
        </form>
      </Modal>

      <Modal open={showDelete} onClose={()=>{ setShowDelete(false); setDeleteTarget(null); }} title="Delete Category">
        {deleteTarget && (
          <form className="space-y-3" onSubmit={async (e)=>{
            e.preventDefault();
            setError(null);
            try {
              if (confirmName.trim() !== deleteTarget.name) {
                throw new Error('Please type the category name exactly to confirm');
              }
              await api.deleteCategory(deleteTarget.id);
              // Remove any local timer for this category
              setSecondsByCat((prev) => { const copy = { ...prev }; delete copy[deleteTarget.id]; return copy; });
              if (activeCategoryId === deleteTarget.id) { setActiveCategoryId(undefined); setPaused(false); }
              setShowDelete(false);
              setDeleteTarget(null);
              setConfirmName('');
              await loadCategories();
            } catch (e:any) {
              setError(e.message);
            }
          }}>
            <div className="text-sm text-gray-600">Type <span className="font-semibold">{deleteTarget.name}</span> to confirm deletion.</div>
            <Input placeholder={deleteTarget.name} value={confirmName} onChange={(e)=>setConfirmName(e.target.value)} />
            <div className="flex justify-end gap-2">
              <Button variant="ghost" type="button" onClick={()=>{ setShowDelete(false); setDeleteTarget(null); }}>Cancel</Button>
              <Button variant="danger" type="submit" disabled={confirmName.trim() !== deleteTarget.name}>Delete</Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};
