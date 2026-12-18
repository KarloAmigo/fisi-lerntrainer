// Einfaches Leitner-System für Karteikarten.
// Jede Karte liegt in einem „Fach“ (1–5). Wer eine Karte weiß, schiebt sie ein Fach weiter,
// dann kommt sie erst später wieder dran. Wer sie nicht weiß, schiebt sie zurück in Fach 1.

export interface CardState {
  box: number; // 1–5
  due: number; // Zeitstempel, ab wann die Karte wieder fällig ist
}

export type SrsState = Record<string, CardState>;

const DAY = 24 * 60 * 60 * 1000;
// Wartezeit in Tagen je Fach (Index = Fach)
export const INTERVALS = [0, 1, 3, 7, 14, 30];
export const MAX_BOX = 5;

export function grade(state: SrsState, id: string, knew: boolean, failedThisSession: boolean): SrsState {
  const current = state[id]?.box ?? 0;
  let box: number;
  if (!knew) box = 1;
  else if (failedThisSession) box = 1; // heute falsch gehabt → morgen nochmal
  else box = Math.min(current + 1, MAX_BOX);
  const due = knew ? Date.now() + INTERVALS[box] * DAY : Date.now();
  return { ...state, [id]: { box, due } };
}

export function isDue(state: SrsState, id: string): boolean {
  const s = state[id];
  return !!s && s.due <= Date.now();
}
