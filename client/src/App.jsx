import { Route, Routes } from 'react-router-dom';
import BookDetail from './pages/BookDetail.jsx';
import HomePage from './pages/HomePage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import ReadingListPage from './pages/ReadingListPage.jsx';
import SpaceBookingPage from './pages/SpaceBookingPage.jsx';
import BorrowedBooksPage from './pages/BorrowedBooksPage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';
import AdminBooksPage from './pages/AdminBooksPage.jsx';
import AdminBorrowRequestsPage from './pages/AdminBorrowRequestsPage.jsx';
import AdminBookingsPage from './pages/AdminBookingsPage.jsx';
import SiteHeader from './components/SiteHeader.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import './App.css';

function App() {
  return (
    <div className="app-shell min-h-screen bg-[#f7f5ef] text-[#18342c]">
      <SiteHeader />
      <main>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/books/:id" element={<BookDetail />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/reading-list" element={<ReadingListPage />} />
          <Route element={<ProtectedRoute roles={['PATRON']} />}>
            <Route path="/borrowed-books" element={<BorrowedBooksPage />} />
            <Route path="/bookings" element={<SpaceBookingPage />} />
          </Route>
          <Route element={<ProtectedRoute />}>
            <Route path="/profile" element={<ProfilePage />} />
          </Route>
          <Route element={<ProtectedRoute roles={['LIBRARIAN']} />}>
            <Route
              path="/admin/borrow-requests"
              element={<AdminBorrowRequestsPage />}
            />
            <Route path="/admin/bookings" element={<AdminBookingsPage />} />
            <Route path="/admin/books" element={<AdminBooksPage />} />
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
      <footer className="site-footer">
        <span className="footer-mark" aria-hidden="true">
          LL
        </span>
        <span>Made for curious minds.</span>
        <span className="footer-note">
          Your next chapter is waiting.{' '}
          <a
            href="https://openlibrary.org/"
            rel="noreferrer"
            target="_blank"
          >
            Cover images via Open Library
          </a>
        </span>
      </footer>
    </div>
  );
}

export default App;
