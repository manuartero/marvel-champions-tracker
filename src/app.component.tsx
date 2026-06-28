import { HeroCard } from 'src/heroes/hero-card.component';
import { heroStats, totalGameWins, totalGames } from 'src/heroes/hero.model';
import styles from './app.module.css';

const overallWinRate = Math.round((totalGameWins / totalGames) * 100);

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className={styles.stat}>
      <span className={styles.statValue}>{value}</span>
      <span className={styles.statLabel}>{label}</span>
    </div>
  );
}

export default function App() {
  return (
    <div className={styles.app}>
      <header className={styles.header}>
        <h1 className={styles.title}>
          <span className={styles.brand}>Marvel Champions</span>
          <span className={styles.sub}>Tracker</span>
        </h1>
        <div className={styles.summary}>
          <Stat label="plays" value={totalGames} />
          <Stat label="heroes" value={heroStats.length} />
          <Stat label="win rate" value={`${overallWinRate}%`} />
        </div>
      </header>
      <main className={styles.grid}>
        {heroStats.map((hero) => (
          <HeroCard key={hero.name} {...hero} />
        ))}
      </main>
    </div>
  );
}
