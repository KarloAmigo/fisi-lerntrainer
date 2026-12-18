import { useState } from 'react';
import Home from './Home';
import Trainer from './trainer/Trainer';
import Flashcards from './cards/Flashcards';
import Quiz from './quiz/Quiz';

export type Tab = 'start' | 'trainer' | 'karten' | 'quiz';

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'start', label: 'Start', icon: '🏠' },
  { id: 'trainer', label: 'Rechnen', icon: '🧮' },
  { id: 'karten', label: 'Karten', icon: '🗂️' },
  { id: 'quiz', label: 'Quiz', icon: '❓' },
];

export default function App() {
  const [tab, setTab] = useState<Tab>('start');

  return (
    <div className="app">
      <header>
        <h1>FISI Lerntrainer</h1>
        <span className="muted small">Fachinformatiker Systemintegration</span>
      </header>
      <main>
        {tab === 'start' && <Home onNavigate={setTab} />}
        {tab === 'trainer' && <Trainer />}
        {tab === 'karten' && <Flashcards />}
        {tab === 'quiz' && <Quiz />}
      </main>
      <nav>
        {TABS.map((t) => (
          <button key={t.id} className={tab === t.id ? 'active' : ''} onClick={() => setTab(t.id)}>
            <span className="icon">{t.icon}</span>
            {t.label}
          </button>
        ))}
      </nav>
    </div>
  );
}
