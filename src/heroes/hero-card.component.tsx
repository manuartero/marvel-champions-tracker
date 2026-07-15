import { useState } from 'react';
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
  if (winRate >= 0.6) return 'var(--win-good)';
  if (winRate >= 0.4) return 'var(--win-mid)';
  return 'var(--win-bad)';
}

type Props = Omit<HeroStats, 'wins'> & {
  onSelect: () => void;
  isSelected: boolean;
};

export function HeroCard({
  name,
  imageSlug,
  plays,
  winRate,
  aspects,
  aspectStats,
  onSelect,
  isSelected,
}: Props) {
  const [activeAspect, setActiveAspect] = useState<Aspect | null>(null);

  const displayedPlays = activeAspect
    ? (aspectStats[activeAspect]?.plays ?? 0)
    : plays;
  const displayedWinRate = activeAspect
    ? (() => {
        const s = aspectStats[activeAspect];
        return s && s.plays > 0 ? s.wins / s.plays : 0;
      })()
    : winRate;

  const pct = Math.round(displayedWinRate * 100);

  function handleAspectClick(aspect: Aspect) {
    setActiveAspect((prev) => (prev === aspect ? null : aspect));
  }

  return (
    <article
      className={[styles.card, isSelected ? styles.cardSelected : '']
        .filter(Boolean)
        .join(' ')}
    >
      <button
        type="button"
        className={styles.selectArea}
        aria-pressed={isSelected}
        aria-label={`View ${name} details`}
        onClick={onSelect}
      >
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
            <span>{displayedPlays} plays</span>
            <span className={styles.winPct}>{pct}%</span>
          </div>
          <div className={styles.bar}>
            <div
              className={styles.barFill}
              style={
                {
                  width: `${pct}%`,
                  '--bar-color': barColor(displayedWinRate),
                } as React.CSSProperties
              }
            />
          </div>
        </div>
      </button>
      <div className={styles.aspects}>
        {aspects.map((aspect) => {
          const isActive = activeAspect === aspect;
          const isDimmed = activeAspect !== null && !isActive;
          return (
            <button
              key={aspect}
              type="button"
              aria-pressed={isActive}
              aria-label={`Filter by ${aspect}`}
              onClick={() => handleAspectClick(aspect)}
              className={[
                styles.badge,
                ASPECT_CLASS[aspect],
                isActive ? styles.badgeActive : '',
                isDimmed ? styles.badgeDimmed : '',
              ]
                .filter(Boolean)
                .join(' ')}
            >
              {ASPECT_LABEL[aspect]}
            </button>
          );
        })}
      </div>
    </article>
  );
}
