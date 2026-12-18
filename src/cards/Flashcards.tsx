import { useMemo, useState } from 'react';
import rawCards from '../data/karteikarten.json';
import { KEYS, load, save, shuffle } from '../lib/storage';
import { MAX_BOX, grade, isDue, type SrsState } from '../lib/srs';

export interface Flashcard {
  id: string;
  category: string;
  front: string;
  back: string;
}

export const CARDS = rawCards as Flashcard[];
const NEW_PER_SESSION = 10;
const ALL = 'Alle Themen';

export default function Flashcards() {
  const [srs, setSrs] = useState<SrsState>(() => load(KEYS.srs, {}));
  const [category, setCategory] = useState(ALL);
  const [queue, setQueue] = useState<Flashcard[] | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [failed, setFailed] = useState<Set<string>>(new Set());
  const [done, setDone] = useState(0);

  const categories = useMemo(() => [ALL, ...new Set(CARDS.map((c) => c.category))], []);
  const pool = CARDS.filter((c) => category === ALL || c.category === category);
  const due = pool.filter((c) => isDue(srs, c.id));
  const fresh = pool.filter((c) => !srs[c.id]);
  const mastered = pool.filter((c) => (srs[c.id]?.box ?? 0) >= 4);

  function start() {
    setQueue([...shuffle(due), ...shuffle(fresh).slice(0, NEW_PER_SESSION)]);
    setRevealed(false);
    setFailed(new Set());
    setDone(0);
  }

  function answer(knew: boolean) {
    if (!queue) return;
    const [card, ...rest] = queue;
    const next = grade(srs, card.id, knew, failed.has(card.id));
    setSrs(next);
    save(KEYS.srs, next);
    if (knew) {
      setQueue(rest);
      setDone((d) => d + 1);
    } else {
      setFailed(new Set(failed).add(card.id));
      setQueue([...rest, card]); // kommt am Ende der Runde nochmal
    }
    setRevealed(false);
  }

  // ----- Lernrunde läuft -----
  if (queue && queue.length > 0) {
    const card = queue[0];
    const box = srs[card.id]?.box;
    return (
      <section>
        <button className="link" onClick={() => setQueue(null)}>
          ← Runde beenden
        </button>
        <p className="muted small">
          Noch {queue.length} Karte(n) in dieser Runde · {done} geschafft
        </p>
        <div className="card flashcard" onClick={() => setRevealed(true)}>
          <span className="tag">
            {card.category}
            {box ? ` · Fach ${box}` : ' · neu'}
          </span>
          <p className="prompt">{card.front}</p>
          {revealed ? (
            <div className="answer">{card.back}</div>
          ) : (
            <p className="muted small">Erst selbst überlegen, dann tippen zum Aufdecken.</p>
          )}
        </div>
        {revealed ? (
          <div className="row">
            <button className="bad-btn" onClick={() => answer(false)}>
              ✗ Wusste ich nicht
            </button>
            <button className="ok-btn" onClick={() => answer(true)}>
              ✓ Gewusst
            </button>
          </div>
        ) : (
          <div className="row">
            <button className="primary" onClick={() => setRevealed(true)}>
              Antwort zeigen
            </button>
          </div>
        )}
      </section>
    );
  }

  // ----- Übersicht -----
  return (
    <section>
      <h2>Karteikarten</h2>
      {queue && <p className="feedback ok">Runde geschafft! {done} Karte(n) gelernt. 🎉</p>}
      <p className="muted">
        Karten, die du weißt, kommen erst nach 1, 3, 7, 14 und 30 Tagen wieder. Karten, die du nicht weißt, kommen
        sofort nochmal.
      </p>
      <label className="select">
        <span>Thema</span>
        <select value={category} onChange={(e) => setCategory(e.target.value)}>
          {categories.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </label>
      <div className="stats">
        <div>
          <strong>{due.length}</strong>
          <span>fällig</span>
        </div>
        <div>
          <strong>{fresh.length}</strong>
          <span>neu</span>
        </div>
        <div>
          <strong>
            {mastered.length}/{pool.length}
          </strong>
          <span>sicher (Fach 4+)</span>
        </div>
      </div>
      <BoxBar srs={srs} ids={pool.map((c) => c.id)} />
      <div className="row">
        <button className="primary" disabled={due.length + fresh.length === 0} onClick={start}>
          {due.length + fresh.length === 0
            ? 'Heute nichts fällig 👍'
            : `Lernen starten (${due.length + Math.min(fresh.length, NEW_PER_SESSION)} Karten)`}
        </button>
      </div>
    </section>
  );
}

export function BoxBar({ srs, ids }: { srs: SrsState; ids: string[] }) {
  const counts = Array.from({ length: MAX_BOX + 1 }, () => 0);
  ids.forEach((id) => counts[srs[id]?.box ?? 0]++);
  return (
    <div className="boxbar" title="Verteilung der Karten auf die Fächer">
      {counts.map((n, box) => (
        <div key={box} className={`box b${box}`}>
          <span>{box === 0 ? 'Neu' : `Fach ${box}`}</span>
          <strong>{n}</strong>
        </div>
      ))}
    </div>
  );
}
