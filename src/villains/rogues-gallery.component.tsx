import { useState } from 'react';
import styles from './rogues-gallery.module.css';
import type { VillainStats } from './villain.model';

function barColor(winRate: number): string {
  if (winRate >= 0.6) return 'var(--win-good)';
  if (winRate >= 0.4) return 'var(--win-mid)';
  return 'var(--win-bad)';
}

type MugshotProps = {
  villain: VillainStats;
  isNemesis: boolean;
};

function VillainMugshot({ villain, isNemesis }: MugshotProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const src = `${import.meta.env.BASE_URL}images/villains/${villain.imageSlug}.png`;
  const pct = Math.round(villain.winRate * 100);
  const color = barColor(villain.winRate);
  const losses = villain.plays - villain.wins;

  return (
    <div
      className={[styles.tile, isNemesis ? styles.nemesis : '']
        .filter(Boolean)
        .join(' ')}
    >
      {isNemesis ? <span className={styles.eyebrow}>Nemesis</span> : null}
      <div className={styles.portrait}>
        {imgFailed ? (
          <div className={styles.noPhoto}>NO PHOTO ON FILE</div>
        ) : (
          <img
            src={src}
            alt={villain.name}
            width={300}
            height={300}
            loading="lazy"
            onError={() => setImgFailed(true)}
          />
        )}
      </div>
      <p className={styles.villainName}>{villain.name.toUpperCase()}</p>
      <p className={styles.record}>
        {villain.wins}–{losses}
      </p>
      <div className={styles.bar}>
        <div
          className={styles.barFill}
          style={{ width: `${pct}%`, background: color }}
        />
      </div>
    </div>
  );
}

type Props = {
  villains: VillainStats[];
};

export function RoguesGallery({ villains }: Props) {
  if (villains.length === 0) {
    return <p className={styles.empty}>No villains on record.</p>;
  }

  return (
    <div className={styles.strip}>
      {villains.map((villain, idx) => (
        <VillainMugshot
          key={villain.name}
          villain={villain}
          isNemesis={idx === 0}
        />
      ))}
    </div>
  );
}
