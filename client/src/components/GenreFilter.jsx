import { useEffect, useState } from 'react';

const API_URL = import.meta.env.VITE_API_URL;

export default function GenreFilter({ value, onChange }) {
  const [genres, setGenres] = useState([]);
  const [status, setStatus] = useState('loading'); // loading | error | success

  useEffect(() => {
    const controller = new AbortController();
    fetch(`${API_URL}/genres`, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error(`Status ${res.status}`);
        return res.json();
      })
      .then((data) => {
        setGenres(data);
        setStatus('success');
      })
      .catch((err) => {
        if (err.name !== 'AbortError') setStatus('error');
      });
    return () => controller.abort();
  }, []);

  if (status === 'loading') {
    return <div className="chips" aria-busy="true">
      {[0, 1, 2, 3].map((n) => (
        <span key={n} className="chip-skeleton skeleton" />
      ))}
    </div>;
  }

  if (status === 'error') {
    return <p className="muted">Genres couldn&rsquo;t be loaded. Search still works.</p>;
  }

  return (
    <div className="chips" role="group" aria-label="Filter by genre">
      <button
        type="button"
        className="chip"
        aria-pressed={value === ''}
        onClick={() => onChange('')}
      >
        All genres
      </button>
      {genres.map((genre) => (
        <button
          key={genre.id}
          type="button"
          className="chip"
          aria-pressed={value === String(genre.id)}
          onClick={() => onChange(String(genre.id))}
        >
          {genre.name}
          <span className="chip-count">{genre._count?.books ?? 0}</span>
        </button>
      ))}
    </div>
  );
}
