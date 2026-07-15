import { Fragment, useEffect, useMemo, useState } from 'react';
import { FilterBar } from 'src/filters/filter-bar.component';
import { HeroCard } from 'src/heroes/hero-card.component';
import { HeroDetail } from 'src/heroes/hero-detail.component';
import { computeStats } from 'src/heroes/hero.model';
import type { Aspect, StandardSet, StatsFilter } from 'src/heroes/hero.model';
import styles from './app.module.css';

function getGridColumns(): number {
  // Mirrors CSS: repeat(auto-fill, minmax(155px, 1fr)) gap 10px
  // Container: max-width 1280px, padding 1.5rem each side (≈24px at 16px base)
  const px = Math.min(window.innerWidth, 1280) - 48;
  return Math.max(1, Math.floor((px + 10) / 165));
}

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
  const [columns, setColumns] = useState(() => getGridColumns());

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

  // Track window width for column count
  useEffect(() => {
    function handleResize() {
      setColumns(getGridColumns());
    }
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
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
        <main className={styles.grid}>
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
