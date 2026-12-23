import { useState } from 'react';
import { PageHero } from '../../components/PageHero';
import { AppShell } from '../../components/AppShell';
import { DictionarySearch } from '../../components/DictionarySearch';
import { DictionaryResult } from '../../components/DictionaryResult';
import { useDictionary } from '../../hooks/useDictionary';
import { MotionConfig } from 'framer-motion';
import { usePrefersReducedMotion } from '../../lib/useReducedMotionPref';
import '../../components/home/home.css';
import '../../components/page-skin.css';
import { addRecentSearch, getRecentSearches } from '../../services/localPrefs';

const SUGGESTIONS = ['Pragmatic', 'Ambivalent', 'Resilient', 'Eloquent', 'Nuance'];

const CHIP = 'ps-chip min-h-9 cursor-pointer rounded-full border border-line-strong px-4 text-sm font-semibold text-ink-900 font-ui';

export function DictionaryPage() {
  const { data, loading, error, searched, search } = useDictionary();
  const [recent, setRecent] = useState(getRecentSearches());
  const reduceMotion = usePrefersReducedMotion();

  function handleSearch(term: string) {
    addRecentSearch(term);
    setRecent(getRecentSearches());
    search(term);
  }

  return (
    <AppShell title="Dictionary">
      <MotionConfig reducedMotion={reduceMotion ? 'always' : 'never'}>
      <div className={`page-skin home-page flex w-full flex-col gap-7 py-5 ${reduceMotion ? '' : 'home-motion'}`}>
        {/* Header */}
        <PageHero animated caption="Curi's Dictionary" title="Look up any" accent="word" sub="Definitions, phonetics and real usage examples for any English word, all in one place." bubble="Ask me about any word!" mood="thinking" />

        {/* Search card */}
        <section
          aria-label="Search the dictionary"
          className="flex flex-col gap-4"
        >
          <DictionarySearch onSearch={handleSearch} loading={loading} />

          {!searched && !loading && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="ps-mono mr-1">Try</span>
              {SUGGESTIONS.map((word) => (
                <button key={word} type="button" onClick={() => handleSearch(word)} className={CHIP}>
                  {word}
                </button>
              ))}
            </div>
          )}

          {!searched && !loading && recent.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="ps-mono mr-1">Recent</span>
              {recent.map((word) => (
                <button key={word} type="button" onClick={() => handleSearch(word)} className={CHIP}>
                  {word}
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Result / Skeleton / Error / Empty */}
        <section aria-live="polite" aria-busy={loading}>
          <DictionaryResult
            data={data}
            loading={loading}
            error={error}
            searched={searched}
          />
        </section>
      </div>
      </MotionConfig>
    </AppShell>
  );
}
