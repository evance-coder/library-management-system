import { Link, Route, Routes } from 'react-router-dom';
import BookDetail from './pages/BookDetail.jsx';
import HomePage from './pages/HomePage.jsx';

function NotFound() {
  return (
    <div className="state">
      <h2>Page not found</h2>
      <p>That address doesn&rsquo;t match anything in the catalog.</p>
      <Link className="btn" to="/">
        Browse all books
      </Link>
    </div>
  );
}

export default function App() {
  return (
    <>
      <header className="site-header">
        <div className="page">
          <Link to="/" className="site-title">
            Library catalog
          </Link>
        </div>
      </header>
      <main className="page">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/books/:id" element={<BookDetail />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
    </>
  );
}
