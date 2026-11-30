import { useEffect, useRef, useState } from 'react';

const DELAY_MS = 400;

// Keeps what the person types in local state and only tells the parent
// once they have paused typing for DELAY_MS.
export default function SearchBar({ onSearch, placeholder = 'Search by title or author' }) {
  const [value, setValue] = useState('');
  const lastSent = useRef('');
  const onSearchRef = useRef(onSearch);

  // Always call the latest callback without restarting the timer.
  useEffect(() => {
    onSearchRef.current = onSearch;
  });

  useEffect(() => {
    const term = value.trim();
    if (term === lastSent.current) return undefined;

    const timer = setTimeout(() => {
      lastSent.current = term;
      onSearchRef.current(term);
    }, DELAY_MS);

    // Cleanup cancels the pending call if the person keeps typing.
    return () => clearTimeout(timer);
  }, [value]);

  return (
    <div className="search">
      <label className="sr-only" htmlFor="book-search">
        Search books by title or author
      </label>
      <input
        id="book-search"
        type="search"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder={placeholder}
        autoComplete="off"
      />
    </div>
  );
}
