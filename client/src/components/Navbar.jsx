import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useReadingList } from '../context/ReadingListContext.jsx';

export default function Navbar() {
  const { token, user, logout } = useAuth();
  const { count } = useReadingList();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <header className="site-header">
      <div className="page navbar">
        <Link to="/" className="site-title">
          Library catalog
        </Link>

        <nav className="nav-links" aria-label="Main">
          <NavLink to="/" end className="nav-link">
            Browse
          </NavLink>
          <NavLink to="/reading-list" className="nav-link">
            Reading list
            <span className="nav-count" aria-label={`${count} books in your reading list`}>
              {count}
            </span>
          </NavLink>
          <NavLink to="/book-space" className="nav-link">
            Book a space
          </NavLink>

          {token ? (
            <>
              <span className="nav-user">{user?.name}</span>
              <button type="button" className="btn btn-secondary btn-small" onClick={handleLogout}>
                Log out
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login" className="nav-link">
                Log in
              </NavLink>
              <Link to="/register" className="btn btn-small">
                Register
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
