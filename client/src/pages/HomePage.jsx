import { useState } from 'react';
import BookGrid from '../components/BookGrid.jsx';
import GenreFilter from '../components/GenreFilter.jsx';
import SearchBar from '../components/SearchBar.jsx';

// HomePage owns the filter state so the search bar, genre filter,
// sort control and grid always agree with each other.
export default function HomePage() {
  const [search, setSearch] = useState('');
  const [genreId, setGenreId] = useState('');
  const [sortBy, setSortBy] = useState('title');
  const [page, setPage] = useState(1);
  // Changing this key remounts SearchBar so its text box clears too.
  const [searchKey, setSearchKey] = useState(0);

  // Every filter change returns to the first page of results.
  const handleSearch = (value) => {
    setSearch(value);
    setPage(1);
  };
  const handleGenre = (value) => {
    setGenreId(value);
    setPage(1);
  };
  const handleSort = (event) => {
    setSortBy(event.target.value);
    setPage(1);
  };
  const handlePage = (nextPage) => {
    setPage(nextPage);
    window.scrollTo({ top: 0 });
  };
  const handleReset = () => {
    setSearch('');
    setGenreId('');
    setPage(1);
    setSearchKey((k) => k + 1);
  };

  return (
    <>
      <h1 className="page-title">Find a book</h1>

      <section className="controls" aria-label="Search and filter books">
        <div className="controls-row">
          <SearchBar key={searchKey} onSearch={handleSearch} />
          <label className="sort">
            <span className="sort-label">Sort by</span>
            <select value={sortBy} onChange={handleSort}>
              <option value="title">Title</option>
              <option value="author">Author</option>
            </select>
          </label>
        </div>
        <GenreFilter value={genreId} onChange={handleGenre} />
      </section>

      <BookGrid
        genreId={genreId}
        search={search}
        sortBy={sortBy}
        page={page}
        onPageChange={handlePage}
        onReset={handleReset}
      />
    </>
  );
}
