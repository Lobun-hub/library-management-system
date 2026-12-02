import {
  BookOpen,
  CalendarDays,
  ClipboardList,
  LogIn,
  LogOut,
  Menu,
  Moon,
  Search,
  Sun,
  UserRound,
  UserRoundPlus,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth.js';
import { useReadingList } from '../../hooks/useReadingList.js';
import { cn } from '../../lib/utils.js';
import { Button } from '../ui/Button.jsx';
import { CommandPalette } from './CommandPalette.jsx';

function getInitialTheme() {
  const savedTheme = window.localStorage.getItem('lobun-theme');
  if (savedTheme === 'light' || savedTheme === 'dark') return savedTheme;
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light';
}

function getNavigation(user, loading, authError, readingListCount) {
  const items = [{ label: 'Discover', to: '/', icon: BookOpen, end: true }];

  if (user?.role === 'PATRON') {
    items.push(
      {
        label: `Reading list${readingListCount ? ` (${readingListCount})` : ''}`,
        to: '/reading-list',
        icon: BookOpen,
      },
      { label: 'Borrowed books', to: '/borrowed-books', icon: ClipboardList },
      { label: 'Study spaces', to: '/bookings', icon: CalendarDays },
    );
  } else if (user?.role === 'LIBRARIAN') {
    items.push(
      { label: 'Borrow requests', to: '/admin/borrow-requests', icon: ClipboardList },
      { label: 'Study bookings', to: '/admin/bookings', icon: CalendarDays },
      { label: 'Manage catalog', to: '/admin/books', icon: BookOpen },
    );
  } else if (!user && !loading && !authError) {
    items.push({ label: 'Reading list', to: '/reading-list', icon: BookOpen });
  }

  if (user) {
    items.push({ label: 'Profile', to: '/profile', icon: UserRound });
  } else if (!loading && !authError) {
    items.push(
      { label: 'Sign in', to: '/login', icon: LogIn },
      { label: 'Create account', to: '/register', icon: UserRoundPlus },
    );
  }

  return items;
}

function Navigation({ items, onNavigate }) {
  return (
    <nav aria-label="Main navigation" className="space-y-1">
      {items.map(({ end, icon: Icon, label, to }) => (
        <NavLink
          aria-label={label}
          className={({ isActive }) =>
            cn(
              'flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors',
              isActive
                ? 'bg-primary/10 text-primary'
                : 'text-muted-foreground hover:bg-muted hover:text-foreground',
            )
          }
          end={end}
          key={to}
          onClick={onNavigate}
          to={to}
        >
          <Icon aria-hidden="true" className="h-4 w-4 shrink-0" />
          <span className="truncate">{label}</span>
        </NavLink>
      ))}
    </nav>
  );
}

function pageTitle(pathname) {
  if (pathname.startsWith('/admin/borrow-requests')) return 'Borrow requests';
  if (pathname.startsWith('/admin/bookings')) return 'Study bookings';
  if (pathname.startsWith('/admin/books')) return 'Manage catalog';
  if (pathname.startsWith('/borrowed-books')) return 'Borrowed books';
  if (pathname.startsWith('/bookings')) return 'Study spaces';
  if (pathname.startsWith('/reading-list')) return 'Reading list';
  if (pathname.startsWith('/profile')) return 'Profile';
  if (pathname.startsWith('/books/')) return 'Book details';
  if (pathname.startsWith('/login')) return 'Sign in';
  if (pathname.startsWith('/forgot-password')) return 'Password recovery';
  if (pathname.startsWith('/reset-password')) return 'Set a new password';
  if (pathname.startsWith('/register')) return 'Create account';
  if (pathname.startsWith('/signed-out')) return 'Signed out';
  return 'Discover';
}

function SidebarContent({
  authError,
  handleSignOut,
  isLibrarian,
  loading,
  mobile = false,
  navigation,
  retryProfile,
  setMobileOpen,
  user,
}) {
  return (
    <>
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-border px-5">
        <Link
          aria-label="Lobun Library home"
          className="flex min-w-0 items-center gap-3"
          onClick={mobile ? () => setMobileOpen(false) : undefined}
          to="/"
        >
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground">
            <BookOpen aria-hidden="true" className="h-5 w-5" />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold tracking-tight">
              Lobun Library
            </span>
            <span className="block truncate text-xs text-muted-foreground">
              Library management
            </span>
          </span>
        </Link>
        {mobile && (
          <Button
            aria-label="Close navigation"
            className="text-muted-foreground"
            onClick={() => setMobileOpen(false)}
            size="icon"
            variant="ghost"
          >
            <X aria-hidden="true" className="h-5 w-5" />
          </Button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-5">
        <Navigation
          items={navigation}
          onNavigate={mobile ? () => setMobileOpen(false) : undefined}
        />
      </div>

      <div className="border-t border-border p-4">
        {authError ? (
          <div className="space-y-2">
            <p className="text-sm text-danger" role="alert">
              {authError}
            </p>
            <Button className="w-full" onClick={retryProfile} variant="outline">
              Retry account
            </Button>
          </div>
        ) : user ? (
          <div className="flex items-center gap-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
              {user.name?.trim()?.[0]?.toUpperCase() ?? 'U'}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{user.name}</p>
              <p className="text-xs text-muted-foreground">
                {isLibrarian ? 'Librarian' : 'Patron'}
              </p>
            </div>
            <Button
              aria-label="Sign out"
              className="text-muted-foreground"
              onClick={handleSignOut}
              size="icon"
              variant="ghost"
            >
              <LogOut aria-hidden="true" className="h-4 w-4" />
            </Button>
          </div>
        ) : loading ? (
          <p className="text-sm text-muted-foreground" role="status">
            Checking account...
          </p>
        ) : (
          <p className="text-sm text-muted-foreground">
            Browse the collection and find your next read.
          </p>
        )}
      </div>
    </>
  );
}

export function AppShell({ children }) {
  const { user, loading, error: authError, retryProfile, signOut } = useAuth();
  const { readingList } = useReadingList();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [theme, setTheme] = useState(getInitialTheme);
  const navigation = getNavigation(
    user,
    loading,
    authError,
    readingList.length,
  );
  const isLibrarian = user?.role === 'LIBRARIAN';
  const shortcutLabel = /Mac|iPhone|iPad/.test(window.navigator.platform)
    ? '⌘ K'
    : 'Ctrl K';

  useEffect(() => {
    const isDark = theme === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
    window.localStorage.setItem('lobun-theme', theme);
  }, [theme]);

  useEffect(() => {
    function handleShortcut(event) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setPaletteOpen(true);
      }
    }

    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, []);

  function handleSignOut() {
    setMobileOpen(false);
    signOut();
    navigate('/signed-out', { replace: true });
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-border bg-card lg:flex">
        <SidebarContent
          authError={authError}
          handleSignOut={handleSignOut}
          isLibrarian={isLibrarian}
          loading={loading}
          navigation={navigation}
          retryProfile={retryProfile}
          setMobileOpen={setMobileOpen}
          user={user}
        />
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <button
            aria-label="Close navigation"
            className="absolute inset-0 bg-slate-950/50"
            onClick={() => setMobileOpen(false)}
            type="button"
          />
          <aside className="relative z-10 flex h-full w-[min(19rem,88vw)] flex-col border-r border-border bg-card shadow-2xl">
            <SidebarContent
              authError={authError}
              handleSignOut={handleSignOut}
              isLibrarian={isLibrarian}
              loading={loading}
              mobile
              navigation={navigation}
              retryProfile={retryProfile}
              setMobileOpen={setMobileOpen}
              user={user}
            />
          </aside>
        </div>
      )}

      <div className="min-h-screen lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-border bg-card/90 px-3 backdrop-blur-md sm:px-5 lg:px-8">
          <Button
            aria-label="Open navigation"
            className="lg:hidden"
            onClick={() => setMobileOpen(true)}
            size="icon"
            variant="outline"
          >
            <Menu aria-hidden="true" className="h-5 w-5" />
          </Button>
          <p className="min-w-0 flex-1 truncate text-sm font-semibold tracking-tight sm:text-base">
            {pageTitle(location.pathname)}
          </p>
          <Button
            aria-label="Search the catalog"
            className="min-w-10 justify-start text-muted-foreground sm:w-64"
            onClick={() => setPaletteOpen(true)}
            variant="outline"
          >
            <Search aria-hidden="true" className="h-4 w-4 shrink-0" />
            <span className="hidden truncate sm:inline">Search titles and authors</span>
            <kbd className="ml-auto hidden rounded border border-border bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground sm:inline">
              {shortcutLabel}
            </kbd>
          </Button>
          <Button
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            aria-pressed={theme === 'dark'}
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            size="icon"
            variant="outline"
          >
            {theme === 'dark' ? (
              <Sun aria-hidden="true" className="h-4 w-4" />
            ) : (
              <Moon aria-hidden="true" className="h-4 w-4" />
            )}
          </Button>
        </header>

        <main className="min-h-[calc(100vh-4rem)]">{children}</main>

        <footer className="flex flex-col gap-2 border-t border-border px-5 py-5 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <span>Made for curious minds.</span>
          <span>
            Your next chapter is waiting.{' '}
            <a
              className="underline underline-offset-4 hover:text-foreground"
              href="https://openlibrary.org/"
              rel="noreferrer"
              target="_blank"
            >
              Cover images via Open Library
            </a>
          </span>
        </footer>
      </div>

      <CommandPalette
        onClose={() => setPaletteOpen(false)}
        open={paletteOpen}
        user={user}
      />
    </div>
  );
}
