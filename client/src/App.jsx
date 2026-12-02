import { Route, Routes } from 'react-router-dom';
import BookDetail from './pages/BookDetail.jsx';
import HomePage from './pages/HomePage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import ForgotPasswordPage from './pages/ForgotPasswordPage.jsx';
import ResetPasswordPage from './pages/ResetPasswordPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import ReadingListPage from './pages/ReadingListPage.jsx';
import SpaceBookingPage from './pages/SpaceBookingPage.jsx';
import BorrowedBooksPage from './pages/BorrowedBooksPage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';
import AdminBooksPage from './pages/AdminBooksPage.jsx';
import AdminBorrowRequestsPage from './pages/AdminBorrowRequestsPage.jsx';
import AdminBookingsPage from './pages/AdminBookingsPage.jsx';
import SignedOutPage from './pages/SignedOutPage.jsx';
import { AppShell } from './components/layout/AppShell.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import './App.css';

function App() {
  return (
    <AppShell>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/books/:id" element={<BookDetail />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/signed-out" element={<SignedOutPage />} />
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
    </AppShell>
  );
}

export default App;
