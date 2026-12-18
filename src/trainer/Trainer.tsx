import { useState, type FormEvent } from 'react';
import { GENERATORS, checkField, formatAnswer, type Generator, type Task } from './generators';
import { KEYS, load, save } from '../lib/storage';

export type TrainerStats = Record<string, { correct: number; total: number }>;

export default function Trainer() {
  const [active, setActive] = useState<Generator | null>(null);
  const [stats, setStats] = useState<TrainerStats>(() => load(KEYS.trainer, {}));

  function record(id: string, ok: boolean) {
    const cur = stats[id] ?? { correct: 0, total: 0 };
    const next = { ...stats, [id]: { correct: cur.correct + (ok ? 1 : 0), total: cur.total + 1 } };
    setStats(next);
    save(KEYS.trainer, next);
  }

  if (active) return <TaskView gen={active} onBack={() => setActive(null)} onResult={record} />;

  return (
    <section>
      <h2>Rechentrainer</h2>
      <p className="muted">Jede Aufgabe wird neu erzeugt, die Aufgaben gehen dir also nie aus.</p>
      <div className="grid">
        {GENERATORS.map((g) => {
          const s = stats[g.id];
          return (
            <button key={g.id} className="tile" onClick={() => setActive(g)}>
              <span className="tag">{g.topic}</span>
              <strong>{g.name}</strong>
              <span className="muted small">{g.description}</span>
              {s && (
                <span className="small">
                  {s.correct}/{s.total} richtig
                </span>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}

function TaskView({
  gen,
  onBack,
  onResult,
}: {
  gen: Generator;
  onBack: () => void;
  onResult: (id: string, ok: boolean) => void;
}) {
  const [task, setTask] = useState<Task>(() => gen.generate());
  const [inputs, setInputs] = useState<string[]>(() => task.fields.map(() => ''));
  const [results, setResults] = useState<boolean[] | null>(null);
  const [showSolution, setShowSolution] = useState(false);

  function check(e: FormEvent) {
    e.preventDefault();
    if (results) return next();
    const r = task.fields.map((f, i) => checkField(f, inputs[i]));
    setResults(r);
    onResult(gen.id, r.every(Boolean));
    if (!r.every(Boolean)) setShowSolution(true);
  }

  function next() {
    const t = gen.generate();
    setTask(t);
    setInputs(t.fields.map(() => ''));
    setResults(null);
    setShowSolution(false);
  }

  const allCorrect = results?.every(Boolean);

  return (
    <section>
      <button className="link" onClick={onBack}>
        ← Alle Aufgabentypen
      </button>
      <h2>{gen.name}</h2>
      <div className="card">
        <p className="prompt">{task.prompt}</p>
        {task.hint && <p className="muted small">{task.hint}</p>}
        <form onSubmit={check} className="fields">
          {task.fields.map((f, i) => (
            <label key={i} className={results ? (results[i] ? 'ok' : 'bad') : ''}>
              <span>
                {f.label}
                {f.kind === 'number' && f.unit ? ` (${f.unit})` : ''}
              </span>
              <input
                value={inputs[i]}
                inputMode={f.kind === 'number' || (f.kind === 'base' && f.base !== 16) ? 'decimal' : 'text'}
                autoComplete="off"
                autoFocus={i === 0}
                readOnly={!!results}
                onChange={(e) => setInputs(inputs.map((v, j) => (j === i ? e.target.value : v)))}
              />
              {results && !results[i] && <span className="small">Richtig: {formatAnswer(f)}</span>}
            </label>
          ))}
          <div className="row">
            {!results ? (
              <>
                <button type="submit" className="primary">
                  Prüfen
                </button>
                <button type="button" onClick={() => setShowSolution((s) => !s)}>
                  {showSolution ? 'Lösungsweg ausblenden' : 'Lösungsweg zeigen'}
                </button>
              </>
            ) : (
              <button type="submit" className="primary">
                Nächste Aufgabe →
              </button>
            )}
          </div>
        </form>
        {results && <p className={allCorrect ? 'feedback ok' : 'feedback bad'}>{allCorrect ? 'Alles richtig! 🎉' : 'Noch nicht ganz. Schau dir den Lösungsweg an.'}</p>}
        {showSolution && (
          <div className="solution">
            <strong>Lösungsweg</strong>
            <ol>
              {task.solution.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ol>
          </div>
        )}
      </div>
    </section>
  );
}
