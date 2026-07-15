import { ASPECT_ORDER, STANDARD_SET_ORDER } from 'src/heroes/hero.model';
import type { Aspect, StandardSet, StatsFilter } from 'src/heroes/hero.model';
import styles from './filter-bar.module.css';

const ASPECT_LABEL: Record<Aspect, string> = {
  Aggression: 'Aggression',
  Justice: 'Justice',
  Leadership: 'Leadership',
  Protection: 'Protection',
  "'Pool": 'Deadpool',
  Basic: 'Basic',
};

const ASPECT_CLASS: Record<Aspect, string> = {
  Aggression: styles.aggression,
  Justice: styles.justice,
  Leadership: styles.leadership,
  Protection: styles.protection,
  "'Pool": styles.pool,
  Basic: styles.basic,
};

type Props = {
  filter: StatsFilter;
  onToggleAspect: (a: Aspect) => void;
  onToggleStandardSet: (s: StandardSet) => void;
  onClear: () => void;
};

export function FilterBar({
  filter,
  onToggleAspect,
  onToggleStandardSet,
  onClear,
}: Props) {
  const hasFilter = filter.aspect !== null || filter.standardSet !== null;

  return (
    <div className={styles.bar}>
      <div className={styles.group}>
        <span className={styles.label}>Aspect</span>
        <div className={styles.pills}>
          {ASPECT_ORDER.map((aspect) => {
            const isActive = filter.aspect === aspect;
            return (
              <button
                key={aspect}
                type="button"
                aria-pressed={isActive}
                aria-label={`Filter by ${ASPECT_LABEL[aspect]}`}
                onClick={() => onToggleAspect(aspect)}
                className={[
                  styles.pill,
                  ASPECT_CLASS[aspect],
                  isActive ? styles.pillActive : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
              >
                {ASPECT_LABEL[aspect]}
              </button>
            );
          })}
        </div>
      </div>

      <div className={styles.group}>
        <span className={styles.label}>Standard set</span>
        <div className={styles.pills}>
          {STANDARD_SET_ORDER.map((set) => {
            const isActive = filter.standardSet === set;
            return (
              <button
                key={set}
                type="button"
                aria-pressed={isActive}
                aria-label={`Filter by standard set ${set}`}
                onClick={() => onToggleStandardSet(set)}
                className={[
                  styles.pill,
                  styles.setPill,
                  isActive ? styles.setPillActive : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
              >
                {set}
              </button>
            );
          })}
        </div>
      </div>

      {hasFilter ? (
        <button type="button" onClick={onClear} className={styles.clear}>
          Clear
        </button>
      ) : null}
    </div>
  );
}
