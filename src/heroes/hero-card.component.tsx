import styles from './hero-card.module.css';
import type { Aspect, HeroStats } from './hero.model';

const ASPECT_LABEL: Record<Aspect, string> = {
  Aggression: 'AGG',
  Justice: 'JST',
  Leadership: 'LDR',
  Protection: 'PRO',
  "'Pool": 'POOL',
  Basic: 'BSC',
};

const ASPECT_CLASS: Record<Aspect, string> = {
  Aggression: styles.aggression,
  Justice: styles.justice,
  Leadership: styles.leadership,
  Protection: styles.protection,
  "'Pool": styles.pool,
  Basic: styles.basic,
};

function barColor(winRate: number): string {
  if (winRate >= 0.6) return '#388e3c';
  if (winRate >= 0.4) return '#f57c00';
  return '#c62828';
}

export function HeroCard({
  name,
  imageSlug,
  plays,
  winRate,
  aspects,
}: Omit<HeroStats, 'wins'>) {
  const pct = Math.round(winRate * 100);

  return (
    <article className={styles.card}>
      <div className={styles.portrait}>
        <img
          src={`${import.meta.env.BASE_URL}images/heroes/${imageSlug}.png`}
          alt={name}
          width={300}
          height={300}
          loading="lazy"
        />
      </div>
      <div className={styles.info}>
        <h2 className={styles.name}>{name}</h2>
        <div className={styles.meta}>
          <span>{plays} plays</span>
          <span className={styles.winPct}>{pct}%</span>
        </div>
        <div className={styles.bar}>
          <div
            className={styles.barFill}
            style={
              {
                width: `${pct}%`,
                '--bar-color': barColor(winRate),
              } as React.CSSProperties
            }
          />
        </div>
        <div className={styles.aspects}>
          {aspects.map((aspect) => (
            <span
              key={aspect}
              className={`${styles.badge} ${ASPECT_CLASS[aspect]}`}
            >
              {ASPECT_LABEL[aspect]}
            </span>
          ))}
        </div>
      </div>
    </article>
  );
}
