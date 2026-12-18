// Speichert den Lernfortschritt im Browser (localStorage).
// Die Daten bleiben erhalten, solange du die Browserdaten nicht löschst.

export const KEYS = {
  srs: 'fisi.karteikarten',
  trainer: 'fisi.rechentrainer',
  quiz: 'fisi.quiz',
} as const;

export function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function save<T>(key: string, value: T): void {
  localStorage.setItem(key, JSON.stringify(value));
}

export function resetAll(): void {
  Object.values(KEYS).forEach((k) => localStorage.removeItem(k));
}

export function shuffle<T>(items: T[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
