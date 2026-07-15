import { ASPECT_ORDER } from 'src/heroes/hero.model';
import type { Aspect, HeroAspectStats } from 'src/heroes/hero.model';
import styles from './aspect-chart.module.css';

const ASPECT_LABEL: Record<Aspect, string> = {
  Aggression: 'Aggression',
  Justice: 'Justice',
  Leadership: 'Leadership',
  Protection: 'Protection',
  "'Pool": 'Deadpool',
  Basic: 'Basic',
};

const ASPECT_COLOR: Record<Aspect, string> = {
  Aggression: 'var(--aspect-aggression)',
  Justice: 'var(--aspect-justice)',
  Leadership: 'var(--aspect-leadership)',
  Protection: 'var(--aspect-protection)',
  "'Pool": 'var(--aspect-pool)',
  Basic: 'var(--aspect-basic)',
};

type Props = {
  aspectStats: HeroAspectStats;
  plays: number;
};

export function AspectChart({ aspectStats, plays }: Props) {
  const rows = ASPECT_ORDER.filter((a) => aspectStats[a] !== undefined);

  if (rows.length === 0) return null;

  return (
    <div className={styles.chart}>
      {rows.map((aspect) => {
        const s = aspectStats[aspect] ?? { plays: 0, wins: 0 };
        const widthPct = plays > 0 ? (s.plays / plays) * 100 : 0;
        const winPct = s.plays > 0 ? Math.round((s.wins / s.plays) * 100) : 0;
        return (
          <div key={aspect} className={styles.row}>
            <span className={styles.label}>{ASPECT_LABEL[aspect]}</span>
            <div className={styles.track}>
              <div
                className={styles.fill}
                style={{
                  width: `${widthPct}%`,
                  background: ASPECT_COLOR[aspect],
                }}
              />
            </div>
            <span className={styles.stats}>
              {winPct}% · {s.plays}p
            </span>
          </div>
        );
      })}
    </div>
  );
}
