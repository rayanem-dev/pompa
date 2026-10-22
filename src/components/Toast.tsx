import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';

type T = { id: number; text: string; tone: 'ok' | 'err' };
const Ctx = createContext<(text: string, tone?: 'ok' | 'err') => void>(() => {});
export const useToast = () => useContext(Ctx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<T[]>([]);
  const push = useCallback((text: string, tone: 'ok' | 'err' = 'ok') => {
    const id = Date.now() + Math.random();
    setItems((x) => [...x, { id, text, tone }]);
    setTimeout(() => setItems((x) => x.filter((i) => i.id !== id)), 3500);
  }, []);
  return (
    <Ctx.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-20 z-[60] flex flex-col items-center gap-2 px-4 md:bottom-6">
        {items.map((i) => (
          <div key={i.id} className={`pointer-events-auto rounded-xl px-4 py-2.5 text-sm font-semibold text-white shadow-lg ${i.tone === 'ok' ? 'bg-ink-800' : 'bg-red-600'}`}>{i.text}</div>
        ))}
      </div>
    </Ctx.Provider>
  );
}
