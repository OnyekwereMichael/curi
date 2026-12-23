import { useState, useEffect, type FormEvent } from 'react';
import { Search } from 'lucide-react';
import './dictionary.css';

interface DictionarySearchProps {
  onSearch: (term: string) => void;
  loading?: boolean;
}

export function DictionarySearch({ onSearch, loading }: DictionarySearchProps) {
  const [query, setQuery] = useState('');

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        document.getElementById('dictionary-search-input')?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = query.trim().toLowerCase();
    if (trimmed) onSearch(trimmed);
  }

  return (
    <form onSubmit={handleSubmit} className="w-full">
      <div className="dx-search flex items-center gap-2 py-1.5 pl-4 pr-1.5 transition-colors">
        <Search size={20} className="text-ink-900 flex-shrink-0" aria-hidden="true" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search any word…"
          className="min-w-0 flex-1 bg-transparent text-ink-900 placeholder:text-ink-500/60 text-base font-semibold font-ui outline-none"
          aria-label="Word to look up"
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          id="dictionary-search-input"
        />
        <div className="hidden sm:flex items-center gap-0.5 px-1.5 py-0.5 pointer-events-none text-ink-500/40 text-[10px] font-bold border border-line-strong rounded-tag tracking-widest bg-ink-900/5">
          <span className="font-sans">⌘</span>
          <span>K</span>
        </div>
        <button
          type="submit"
          disabled={!query.trim() || loading}
          className="min-h-10 flex-shrink-0 cursor-pointer rounded-full bg-ember-600 px-5 text-sm font-bold text-on-ember font-ui disabled:cursor-not-allowed disabled:opacity-50"
          id="dictionary-search-submit"
        >
          {loading ? 'Searching…' : 'Look up'}
        </button>
      </div>
    </form>
  );
}
