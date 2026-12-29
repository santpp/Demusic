// What the journey was like, station by station.
import type { Sim } from '../sim/sim';

const clock = (s: number) => { const m = Math.floor(s / 60) % 1440; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
export interface Row { name: string; due: string; at: string; late: number; error: number | null; state: string }
export function report(s: Sim) {
  const last = s.stops.length - 1, rows: Row[] = s.stops.filter((p, i) => i > s.from && (p.at !== undefined || p.state === 'missed')).map(p => { const due = p.due - 25, late = p.at === undefined ? 0 : Math.floor(Math.max(0, p.at - due) / 60); return { name: p.st.name, due: clock(due), at: p.at === undefined ? '' : clock(p.at), late, error: p.error ?? null, state: p.state === 'missed' ? 'Passed' : late > 0 ? `${late} min late` : 'On time' }; });
  const made = rows.filter(r => r.at), err = made.filter(r => r.error !== null).map(r => Math.abs(r.error!)), pct = made.length ? Math.round(made.filter(r => r.late < 3).length / made.length * 100) : null;
  return { rows, done: s.next > last, punctual: pct, perfect: err.filter(e => e < 1).length, stops: made.length, mean: err.length ? err.reduce((a, b) => a + b, 0) / err.length : null, missed: rows.length - made.length, solved: s.incidents.solved, carried: s.riders.carried, left: s.riders.left, score: Math.max(0, s.score), km: Math.max(0, s.s - s.stops[s.from].stop) / 1000, min: Math.round((s.time - s.began) / 60) };
}
