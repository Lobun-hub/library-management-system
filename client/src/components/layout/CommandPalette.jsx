import { useQuery } from '@tanstack/react-query';
import { BookOpen, CalendarDays, ClipboardList, Search } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, getErrorMessage } from '../../api.js';

function getShortcuts(user) {
  if (user?.role === 'LIBRARIAN') {
    return [
      { label: 'Manage borrow requests', to: '/admin/borrow-requests', icon: ClipboardList },
      { label: 'Manage bookings', to: '/admin/bookings', icon: CalendarDays },
      { label: 'Manage catalog', to: '/admin/books', icon: BookOpen },
    ];
  }

  if (user?.role === 'PATRON') {
    return [
      { label: 'My borrowed books', to: '/borrowed-books', icon: BookOpen },
      { label: 'Book a study space', to: '/bookings', icon: CalendarDays },
    ];
  }

  return [
    { label: 'Sign in', to: '/login', icon: Search },
    { label: 'Browse the catalog', to: '/', icon: BookOpen },
  ];
}

export function CommandPalette({ open, onClose, user }) {
  const [search, setSearch] = useState('');
  const dialogRef = useRef(null);
  const inputRef = useRef(null);
  const navigate = useNavigate();
  const term = search.trim();
  const shortcuts = getShortcuts(user);

  const {
    data: books = [],
    error,
    isFetching,
  } = useQuery({
    queryKey: ['command-palette-books', term],
    queryFn: async ({ signal }) => {
      const { data } = await api.get('/books', {
        params: { search: term, page: 1, limit: 8 },
        signal,
      });
      return data;
    },
    enabled: open && term.length >= 2,
    staleTime: 30_000,
    retry: 1,
  });

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }

    if (open) {
      inputRef.current?.focus();
    }
  }, [open]);

  function closePalette() {
    setSearch('');
    onClose();
  }

  function openBook(bookId) {
    closePalette();
    navigate(`/books/${encodeURIComponent(bookId)}`);
  }

  return (
    <dialog
      ref={dialogRef}
      aria-label="Catalog search and navigation"
      className="fixed inset-0 m-0 h-dvh w-full max-h-none max-w-none bg-transparent p-0 text-foreground backdrop:bg-slate-950/50"
      onClick={(event) => {
        if (event.target === event.currentTarget) closePalette();
      }}
      onClose={closePalette}
    >
      <div className="flex min-h-full items-start justify-center overflow-y-auto p-3 pt-[12vh] sm:p-8 sm:pt-[14vh]">
        <section className="w-full max-w-2xl overflow-hidden rounded-xl border border-border bg-card shadow-2xl">
          <form
            className="flex items-center gap-3 border-b border-border px-4"
            onSubmit={(event) => event.preventDefault()}
            role="search"
          >
            <Search aria-hidden="true" className="h-5 w-5 shrink-0 text-muted-foreground" />
            <input
              ref={inputRef}
              aria-label="Search book titles and authors"
              autoComplete="off"
              className="h-14 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground focus-visible:outline-none"
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search book titles or authors..."
              value={search}
            />
            <kbd className="hidden rounded border border-border bg-muted px-2 py-1 text-xs text-muted-foreground sm:inline">
              ESC
            </kbd>
          </form>

          <div className="max-h-[min(60vh,32rem)] overflow-y-auto p-2">
            {term.length < 2 ? (
              <div className="px-3 py-5">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Quick links
                </p>
                <nav aria-label="Quick links" className="mt-2 space-y-1">
                  {shortcuts.map(({ icon: Icon, label, to }) => (
                    <Link
                      className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-foreground transition-colors hover:bg-muted focus-visible:bg-muted"
                      key={to}
                      onClick={closePalette}
                      to={to}
                    >
                      <Icon aria-hidden="true" className="h-4 w-4 text-muted-foreground" />
                      {label}
                    </Link>
                  ))}
                </nav>
                {term.length === 1 && (
                  <p className="mt-4 text-sm text-muted-foreground">
                    Enter at least two characters to search the catalog.
                  </p>
                )}
              </div>
            ) : (
              <div aria-live="polite" className="p-1">
                {isFetching && (
                  <p className="px-3 py-2 text-sm text-muted-foreground" role="status">
                    Searching the catalog...
                  </p>
                )}
                {error && (
                  <p className="px-3 py-2 text-sm text-danger" role="alert">
                    {getErrorMessage(error)}
                  </p>
                )}
                {!isFetching && !error && books.length === 0 && (
                  <p className="px-3 py-3 text-sm text-muted-foreground">
                    No books match “{term}”.
                  </p>
                )}
                {books.map((book) => (
                  <button
                    aria-label={`${book.title} ${book.author}`}
                    className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors hover:bg-muted focus-visible:bg-muted"
                    key={book.id}
                    onClick={() => openBook(book.id)}
                    type="button"
                  >
                    <BookOpen aria-hidden="true" className="h-4 w-4 shrink-0 text-muted-foreground" />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">{book.title}</span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {book.author}
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="border-t border-border px-4 py-2 text-xs text-muted-foreground">
            Search supports book titles and authors. More fields can be added when the API supports them.
          </div>
        </section>
      </div>
    </dialog>
  );
}
