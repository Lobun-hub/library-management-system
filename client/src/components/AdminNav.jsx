import { NavLink } from 'react-router-dom';

function AdminNav() {
  return (
    <nav className="admin-nav" aria-label="Librarian tools">
      <NavLink
        to="/admin/borrow-requests"
        className={({ isActive }) => (isActive ? 'active' : '')}
      >
        Borrow requests
      </NavLink>
      <NavLink
        to="/admin/bookings"
        className={({ isActive }) => (isActive ? 'active' : '')}
      >
        Bookings
      </NavLink>
      <NavLink
        to="/admin/books"
        className={({ isActive }) => (isActive ? 'active' : '')}
      >
        Catalog
      </NavLink>
    </nav>
  );
}

export default AdminNav;
