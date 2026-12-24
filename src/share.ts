// Guardado en el navegador y enlaces para compartir.
export interface Saved { current: string; drafts: Record<string, string>; done: string[] }

export function loadSaved(): Saved {
  const empty: Saved = { current: '', drafts: {}, done: [] };
  try { return { ...empty, ...JSON.parse(localStorage.getItem('cpu8') ?? '{}') }; } catch { return empty; }
}

export function store(saved: Saved) {
  try { localStorage.setItem('cpu8', JSON.stringify(saved)); } catch { /* sin almacenamiento */ }
}

export const toHash = (code: string) => btoa(encodeURIComponent(code));

export function fromHash(hash: string): string | null {
  if (hash.length < 2) return null;
  try { return decodeURIComponent(atob(hash.slice(1))); } catch { return null; }
}
