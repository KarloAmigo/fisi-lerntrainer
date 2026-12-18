import { useMemo, useState } from 'react';
import rawQuestions from '../data/quiz.json';
import { KEYS, load, save, shuffle } from '../lib/storage';

interface Question {
  id: string;
  category: string;
  question: string;
  options: string[];
  correct: number;
  explanation: string;
}

interface RunQuestion extends Question {
  order: number[]; // gemischte Reihenfolge der Antworten
}

export type QuizStats = Record<string, { best: number; last: number; total: number }>;

export const QUESTIONS = rawQuestions as Question[];
const ALL = 'Alle Themen';
const PER_ROUND = 10;

export default function Quiz() {
  const [stats, setStats] = useState<QuizStats>(() => load(KEYS.quiz, {}));
  const [category, setCategory] = useState(ALL);
  const [run, setRun] = useState<RunQuestion[] | null>(null);
  const [index, setIndex] = useState(0);
  const [chosen, setChosen] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [wrong, setWrong] = useState<RunQuestion[]>([]);

  const categories = useMemo(() => [ALL, ...new Set(QUESTIONS.map((q) => q.category))], []);

  function start(questions?: Question[]) {
    const pool = questions ?? QUESTIONS.filter((q) => category === ALL || q.category === category);
    setRun(
      shuffle(pool)
        .slice(0, PER_ROUND)
        .map((q) => ({ ...q, order: shuffle(q.options.map((_, i) => i)) })),
    );
    setIndex(0);
    setChosen(null);
    setScore(0);
    setWrong([]);
  }

  function choose(optionIndex: number) {
    if (chosen !== null || !run) return;
    setChosen(optionIndex);
    const q = run[index];
    if (optionIndex === q.correct) setScore((s) => s + 1);
    else setWrong((w) => [...w, q]);
  }

  function next() {
    if (!run) return;
    if (index + 1 < run.length) {
      setIndex(index + 1);
      setChosen(null);
      return;
    }
    const pct = Math.round((score / run.length) * 100);
    const cur = stats[category];
    const nextStats = {
      ...stats,
      [category]: { best: Math.max(cur?.best ?? 0, pct), last: pct, total: (cur?.total ?? 0) + 1 },
    };
    setStats(nextStats);
    save(KEYS.quiz, nextStats);
    setIndex(run.length); // → Ergebnis
  }

  // ----- Ergebnis -----
  if (run && index >= run.length) {
    const pct = Math.round((score / run.length) * 100);
    return (
      <section>
        <h2>Ergebnis</h2>
        <div className="card center">
          <p className="big">
            {score} / {run.length}
          </p>
          <p>
            {pct} % {pct >= 50 ? '– bestanden 👍' : '– noch nicht bestanden, weiter üben!'}
          </p>
          <p className="muted small">(In der IHK-Prüfung brauchst du mindestens 50 Punkte.)</p>
        </div>
        {wrong.length > 0 && (
          <div className="card">
            <strong>Falsch beantwortet:</strong>
            <ul>
              {wrong.map((q) => (
                <li key={q.id}>
                  {q.question}
                  <br />
                  <span className="ok-text">✓ {q.options[q.correct]}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="row">
          {wrong.length > 0 && <button onClick={() => start(wrong)}>Nur Fehler wiederholen</button>}
          <button className="primary" onClick={() => start()}>
            Neue Runde
          </button>
          <button onClick={() => setRun(null)}>Zur Übersicht</button>
        </div>
      </section>
    );
  }

  // ----- Frage -----
  if (run) {
    const q = run[index];
    return (
      <section>
        <button className="link" onClick={() => setRun(null)}>
          ← Quiz abbrechen
        </button>
        <div className="progress">
          <div style={{ width: `${(index / run.length) * 100}%` }} />
        </div>
        <p className="muted small">
          Frage {index + 1} von {run.length} · {q.category}
        </p>
        <div className="card">
          <p className="prompt">{q.question}</p>
          <div className="options">
            {q.order.map((oi) => {
              let cls = 'option';
              if (chosen !== null) {
                if (oi === q.correct) cls += ' ok';
                else if (oi === chosen) cls += ' bad';
              }
              return (
                <button key={oi} className={cls} onClick={() => choose(oi)} disabled={chosen !== null}>
                  {q.options[oi]}
                </button>
              );
            })}
          </div>
          {chosen !== null && (
            <div className="solution">
              <strong>{chosen === q.correct ? 'Richtig! ✓' : 'Leider falsch ✗'}</strong>
              <p>{q.explanation}</p>
            </div>
          )}
        </div>
        {chosen !== null && (
          <div className="row">
            <button className="primary" onClick={next}>
              {index + 1 < run.length ? 'Nächste Frage →' : 'Auswertung'}
            </button>
          </div>
        )}
      </section>
    );
  }

  // ----- Übersicht -----
  const s = stats[category];
  const available = QUESTIONS.filter((q) => category === ALL || q.category === category).length;
  return (
    <section>
      <h2>Quiz</h2>
      <p className="muted">
        {PER_ROUND} zufällige Fragen mit Erklärung. Die Antworten werden jedes Mal neu gemischt.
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
          <strong>{available}</strong>
          <span>Fragen</span>
        </div>
        <div>
          <strong>{s ? `${s.last} %` : '–'}</strong>
          <span>letztes Ergebnis</span>
        </div>
        <div>
          <strong>{s ? `${s.best} %` : '–'}</strong>
          <span>Bestwert</span>
        </div>
      </div>
      <div className="row">
        <button className="primary" onClick={() => start()}>
          Quiz starten
        </button>
      </div>
    </section>
  );
}
