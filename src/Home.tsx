import type { Tab } from './App';
import { CARDS, BoxBar } from './cards/Flashcards';
import { QUESTIONS, type QuizStats } from './quiz/Quiz';
import type { TrainerStats } from './trainer/Trainer';
import { GENERATORS } from './trainer/generators';
import { KEYS, load, resetAll } from './lib/storage';
import { isDue, type SrsState } from './lib/srs';

export default function Home({ onNavigate }: { onNavigate: (t: Tab) => void }) {
  const srs = load<SrsState>(KEYS.srs, {});
  const trainer = load<TrainerStats>(KEYS.trainer, {});
  const quiz = load<QuizStats>(KEYS.quiz, {});

  const due = CARDS.filter((c) => isDue(srs, c.id)).length;
  const fresh = CARDS.filter((c) => !srs[c.id]).length;
  const tCorrect = Object.values(trainer).reduce((a, s) => a + s.correct, 0);
  const tTotal = Object.values(trainer).reduce((a, s) => a + s.total, 0);
  const quizAll = quiz['Alle Themen'];

  function reset() {
    if (confirm('Wirklich den gesamten Lernfortschritt löschen? Das kann nicht rückgängig gemacht werden.')) {
      resetAll();
      location.reload();
    }
  }

  return (
    <section>
      <h2>Willkommen! 👋</h2>
      <p className="muted">Ein paar Minuten am Tag bringen mehr als stundenlanges Lernen kurz vor der Prüfung.</p>

      <button className="card tile wide" onClick={() => onNavigate('karten')}>
        <strong>🗂️ Karteikarten</strong>
        <span>
          {due > 0 ? `${due} Karte(n) heute fällig` : 'Heute nichts fällig'} · {fresh} neu · {CARDS.length} insgesamt
        </span>
        <BoxBar srs={srs} ids={CARDS.map((c) => c.id)} />
      </button>

      <button className="card tile wide" onClick={() => onNavigate('trainer')}>
        <strong>🧮 Rechentrainer</strong>
        <span>
          {GENERATORS.length} Aufgabentypen (Subnetting, RAID, Stromkosten …)
          {tTotal > 0 && ` · ${tCorrect}/${tTotal} Aufgaben richtig (${Math.round((tCorrect / tTotal) * 100)} %)`}
        </span>
      </button>

      <button className="card tile wide" onClick={() => onNavigate('quiz')}>
        <strong>❓ Quiz</strong>
        <span>
          {QUESTIONS.length} Fragen
          {quizAll && ` · zuletzt ${quizAll.last} % · Bestwert ${quizAll.best} %`}
        </span>
      </button>

      <p className="muted small footer-note">
        Dein Fortschritt wird nur in diesem Browser gespeichert.{' '}
        <button className="link small" onClick={reset}>
          Fortschritt zurücksetzen
        </button>
      </p>
    </section>
  );
}
