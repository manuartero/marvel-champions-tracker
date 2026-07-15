import { RoguesGallery } from 'src/villains/rogues-gallery.component';
import { AspectChart } from './aspect-chart.component';
import styles from './hero-detail.module.css';
import type { HeroStats } from './hero.model';

type Props = {
  hero: HeroStats;
  onClose: () => void;
};

export function HeroDetail({ hero, onClose }: Props) {
  const pct = Math.round(hero.winRate * 100);
  const src = `${import.meta.env.BASE_URL}images/heroes/${hero.imageSlug}.png`;

  return (
    <section className={styles.panel} aria-label={`${hero.name} details`}>
      <button
        type="button"
        className={styles.close}
        aria-label="Close details"
        onClick={onClose}
      >
        ×
      </button>

      <div className={styles.header}>
        <img
          src={src}
          alt={hero.name}
          width={300}
          height={300}
          className={styles.portrait}
        />
        <div className={styles.heroInfo}>
          <h2 className={styles.name}>{hero.name.toUpperCase()}</h2>
          <p className={styles.meta}>
            {hero.plays} plays · {pct}%
          </p>
        </div>
      </div>

      <div className={styles.section}>
        <h3 className={styles.sectionLabel}>Aspects</h3>
        <AspectChart aspectStats={hero.aspectStats} plays={hero.plays} />
      </div>

      <div className={styles.section}>
        <h3 className={styles.sectionLabel}>Rogues Gallery</h3>
        <RoguesGallery villains={hero.villains} />
      </div>
    </section>
  );
}
