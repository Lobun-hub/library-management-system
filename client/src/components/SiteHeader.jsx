import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';
import { useReadingList } from '../hooks/useReadingList.js';

function SiteHeader() {
  const { user, loading, error: authError, signOut } = useAuth();
  const { readingList } = useReadingList();
  const isPatron = user?.role === 'PATRON';
  const isLibrarian = user?.role === 'LIBRARIAN';

  return (
    <header className="site-header">
      <div className="header-inner mx-auto flex w-full max-w-[1440px] items-center justify-between px-5">
        <Link
          className="brand"
          to="/"
          aria-label="Lobun Library Management System home"
        >
          <span className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 32 32" fill="none">
              <path
                d="M7 6.5h8.2c2.4 0 4.3 1.9 4.3 4.3v14.7h-8.2A4.3 4.3 0 0 0 7 29.8V6.5Z"
                fill="currentColor"
              />
              <path
                d="M25 6.5h-5.5v19h5.5a4.3 4.3 0 0 1 4.3 4.3V10.8A4.3 4.3 0 0 0 25 6.5Z"
                fill="currentColor"
                opacity=".52"
              />
              <path
                d="M9.8 11h6.4M9.8 14.5h6.4"
                stroke="#f8f6ef"
                strokeWidth="1.5"
              />
            </svg>
          </span>
          <span className="brand-copy">
            <span className="brand-name">Lobun Library</span>
            <span className="brand-caption">Library management system</span>
          </span>
        </Link>

        <nav className="main-nav" aria-label="Main navigation">
          <NavLink
            to="/"
            end
            className={({ isActive }) => (isActive ? 'active' : '')}
          >
            Discover
          </NavLink>
          <Link to="/#catalog">The collection</Link>
          {isPatron && (
            <>
              <NavLink
                to="/borrowed-books"
                className={({ isActive }) => (isActive ? 'active' : '')}
              >
                Borrowed books
              </NavLink>
              <NavLink
                to="/bookings"
                className={({ isActive }) => (isActive ? 'active' : '')}
              >
                Study space
              </NavLink>
            </>
          )}
          {(isPatron || (!user && !loading && !authError)) && (
            <NavLink
              to="/reading-list"
              className={({ isActive }) => (isActive ? 'active' : '')}
            >
              Reading list ({readingList.length})
            </NavLink>
          )}
          {user && (
            <NavLink
              to="/profile"
              className={({ isActive }) => (isActive ? 'active' : '')}
            >
              Profile
            </NavLink>
          )}
          {isLibrarian && (
            <NavLink
              to="/admin/books"
              className={({ isActive }) => (isActive ? 'active' : '')}
            >
              Manage books
            </NavLink>
          )}
          {user ? (
            <button className="nav-action" onClick={signOut} type="button">
              Log out
            </button>
          ) : (
            !loading && (
              <>
                <NavLink
                  to="/login"
                  className={({ isActive }) => (isActive ? 'active' : '')}
                >
                  Log in
                </NavLink>
                <NavLink
                  to="/register"
                  className={({ isActive }) => (isActive ? 'active' : '')}
                >
                  Join
                </NavLink>
              </>
            )
          )}
        </nav>

        <Link className="header-note" to="/#catalog">
          <span className="status-dot" aria-hidden="true" />
          Find your next read
          <span aria-hidden="true">↗</span>
        </Link>
      </div>
    </header>
  );
}

export default SiteHeader;
