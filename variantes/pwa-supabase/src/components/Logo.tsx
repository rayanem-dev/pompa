import { useSyncExternalStore } from 'react';

export type LogoId = 'goutte' | 'pistolet' | 'vague';
export const LOGOS: { id: LogoId; label: string }[] = [
  { id: 'goutte', label: 'Goutte & Jauge' },
  { id: 'pistolet', label: 'Pistolet dynamique' },
  { id: 'vague', label: 'Mouvement liquide' },
];

const BLUE = '#1e5aa8';
const ORANGE = '#f58220';

/** Inner SVG markup (viewBox 0 0 64 64), shared by the UI and the favicon. */
const MARKS: Record<LogoId, string> = {
  goutte: `<defs><linearGradient id="pg" x1="0" y1="0" x2="0" y2="1"><stop offset=".45" stop-color="${BLUE}"/><stop offset="1" stop-color="${ORANGE}"/></linearGradient></defs>
    <path d="M32 3C32 3 11 26 11 41a21 21 0 0 0 42 0C53 26 32 3 32 3Z" fill="url(#pg)"/>
    <rect x="18" y="31" width="28" height="15" rx="3.5" fill="#fff"/>
    <text x="32" y="43" font-size="11" font-weight="800" text-anchor="middle" fill="${BLUE}" font-family="Inter,Arial,sans-serif">123</text>`,
  pistolet: `<circle cx="30" cy="38" r="17" fill="none" stroke="${BLUE}" stroke-width="9"/>
    <path d="M40 8h14a3 3 0 0 1 3 3v9h-8v-4h-9z" fill="${ORANGE}"/>
    <path d="M14 30 36 12" stroke="${ORANGE}" stroke-width="6" stroke-linecap="round"/>
    <path d="m36 4 15 2-6 13z" fill="${ORANGE}"/>`,
  vague: `<path d="M5 40C18 14 34 56 56 22" fill="none" stroke="${BLUE}" stroke-width="9" stroke-linecap="round"/>
    <path d="M7 55C21 34 37 66 56 40" fill="none" stroke="${ORANGE}" stroke-width="5.5" stroke-linecap="round"/>
    <path d="m61 31-13-3 6 12z" fill="${ORANGE}"/>`,
};

const KEY = 'pompa_logo';
const listeners = new Set<() => void>();
const read = (): LogoId => {
  try { const v = localStorage.getItem(KEY) as LogoId | null; return v && v in MARKS ? v : 'goutte'; } catch { return 'goutte'; }
};
let current = read();

const markSvg = (id: LogoId) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${MARKS[id]}</svg>`;
export const applyFavicon = (id: LogoId) => {
  const l = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
  if (l) { l.type = 'image/svg+xml'; l.href = `data:image/svg+xml,${encodeURIComponent(markSvg(id))}`; }
};
applyFavicon(current);

export function setLogo(id: LogoId) {
  current = id;
  try { localStorage.setItem(KEY, id); } catch { /* ignore */ }
  applyFavicon(id);
  listeners.forEach((l) => l());
}
export const useLogo = () => useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => current);

export function LogoMark({ id, size = 32 }: { id?: LogoId; size?: number }) {
  const chosen = useLogo();
  const v = id ?? chosen;
  return <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden dangerouslySetInnerHTML={{ __html: MARKS[v] }} />;
}

export function Logo({ size = 32, subtitle, light }: { size?: number; subtitle?: string; light?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <LogoMark size={size} />
      <div className="leading-none">
        <div className="font-extrabold tracking-tight" style={{ fontSize: size * 0.62 }}>
          <span className={light ? 'text-white' : 'text-brand-600'}>POM</span><span className="text-accent-500">PA</span>
        </div>
        {subtitle && <div className="mt-1 max-w-[10rem] truncate text-xs text-ink-500">{subtitle}</div>}
      </div>
    </div>
  );
}

export function LogoPicker() {
  const chosen = useLogo();
  return (
    <div className="grid grid-cols-3 gap-2">
      {LOGOS.map((l) => (
        <button key={l.id} type="button" onClick={() => setLogo(l.id)}
          className={`flex flex-col items-center gap-1.5 rounded-xl border p-3 text-center text-xs font-semibold transition ${chosen === l.id ? 'border-brand-500 bg-brand-50 text-brand-700 ring-2 ring-brand-100' : 'border-ink-200 text-ink-600 hover:bg-ink-50'}`}>
          <LogoMark id={l.id} size={44} />
          {l.label}
        </button>
      ))}
    </div>
  );
}
