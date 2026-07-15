import {
  Fragment,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { FilterBar } from 'src/filters/filter-bar.component';
import { HeroCard } from 'src/heroes/hero-card.component';
import { HeroDetail } from 'src/heroes/hero-detail.component';
import { computeStats } from 'src/heroes/hero.model';
import type { Aspect, StandardSet, StatsFilter } from 'src/heroes/hero.model';
import styles from './app.module.css';

const EMPTY_FILTER: StatsFilter = { aspect: null, standardSet: null };

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className={styles.stat}>
      <span className={styles.statValue}>{value}</span>
      <span className={styles.statLabel}>{label}</span>
    </div>
  );
}

export default function App() {
  const [filter, setFilter] = useState<StatsFilter>(EMPTY_FILTER);
  const [selectedHero, setSelectedHero] = useState<string | null>(null);
  const [columns, setColumns] = useState(1);
  const gridObserver = useRef<ResizeObserver | null>(null);

  const { heroStats, totalGames, totalGameWins } = useMemo(
    () => computeStats(filter),
    [filter]
  );
  const overallWinRate =
    totalGames > 0 ? Math.round((totalGameWins / totalGames) * 100) : 0;

  // Derived during render — auto-clears if filter removes the selected hero
  const selected = heroStats.find((h) => h.name === selectedHero) ?? null;
  const selectedIdx = selected
    ? heroStats.findIndex((h) => h.name === selectedHero)
    : -1;
  const insertAfter =
    selectedIdx >= 0
      ? Math.min(
          Math.ceil((selectedIdx + 1) / columns) * columns - 1,
          heroStats.length - 1
        )
      : -1;

  const gridRef = useCallback((node: HTMLElement | null) => {
    gridObserver.current?.disconnect();
    if (!node) return;
    gridObserver.current = new ResizeObserver(() => {
      const count = getComputedStyle(node)
        .gridTemplateColumns.split(' ')
        .filter(Boolean).length;
      if (count > 0) setColumns(count);
    });
    gridObserver.current.observe(node);
  }, []);

  // Escape closes the detail panel (only active while a panel is open)
  useEffect(() => {
    if (!selected) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setSelectedHero(null);
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [selected]);

  function toggleAspect(a: Aspect) {
    setFilter((f) => ({ ...f, aspect: f.aspect === a ? null : a }));
  }
  function toggleStandardSet(s: StandardSet) {
    setFilter((f) => ({
      ...f,
      standardSet: f.standardSet === s ? null : s,
    }));
  }
  function clearFilter() {
    setFilter(EMPTY_FILTER);
  }
  function selectHero(name: string) {
    setSelectedHero((prev) => (prev === name ? null : name));
  }
  function closeDetail() {
    setSelectedHero(null);
  }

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
      <FilterBar
        filter={filter}
        onToggleAspect={toggleAspect}
        onToggleStandardSet={toggleStandardSet}
        onClear={clearFilter}
      />
      {heroStats.length > 0 ? (
        <main ref={gridRef} className={styles.grid}>
          {heroStats.map((hero, idx) => (
            <Fragment key={hero.name}>
              <HeroCard
                {...hero}
                isSelected={selected?.name === hero.name}
                onSelect={() => selectHero(hero.name)}
              />
              {idx === insertAfter && selected ? (
                <div data-detail="true" className={styles.detail}>
                  <HeroDetail hero={selected} onClose={closeDetail} />
                </div>
              ) : null}
            </Fragment>
          ))}
        </main>
      ) : (
        <p className={styles.empty}>No plays match these filters.</p>
      )}
    </div>
  );
}
