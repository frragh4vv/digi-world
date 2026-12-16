import { useEffect, useState } from 'react';

// Raghav's live status, set from Telegram through the digi-status Worker
// (see bot/). Set VITE_STATUS_URL to the Worker's URL, e.g.
// https://digi-status.<you>.workers.dev. Without it, nothing is fetched.
const STATUS_URL = import.meta.env.VITE_STATUS_URL;
const REFRESH_MS = 2 * 60 * 1000;

export function useLiveStatus() {
  const [data, setData] = useState({ status: null, song: null, note: null });

  useEffect(() => {
    if (!STATUS_URL) return;
    let cancelled = false;
    const load = async () => {
      try {
        const res = await fetch(`${STATUS_URL.replace(/\/$/, '')}/api/status`);
        if (!res.ok) return;
        const json = await res.json();
        if (!cancelled) setData({ status: json.status || null, song: json.song || null, note: json.note || null });
      } catch {
        // offline or Worker down: keep the last known status
      }
    };
    load();
    const id = setInterval(load, REFRESH_MS);
    return () => { cancelled = true; clearInterval(id); };
  }, []);

  return data;
}

// "just now", "5m ago", "3h ago", "2d ago"
export function timeAgo(ms, now = Date.now()) {
  const s = Math.max(0, Math.floor((now - ms) / 1000));
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

// Night from 7 pm to 6 am, visitor's local time. Re-checked every minute.
export function useIsNight() {
  const check = () => { const h = new Date().getHours(); return h >= 19 || h < 6; };
  const [night, setNight] = useState(check);
  useEffect(() => {
    const id = setInterval(() => setNight(check()), 60 * 1000);
    return () => clearInterval(id);
  }, []);
  return night;
}
