import { useState } from 'react';

const genreThemes = {
  fantasy: 'fantasy',
  'science fiction': 'science',
  mystery: 'mystery',
  history: 'history',
};

function getOpenLibraryCoverUrl(isbn, large) {
  const normalized = isbn?.replace(/[-\s]/g, '').toUpperCase();
  if (!normalized) {
    return '';
  }

  if (/^\d{13}$/.test(normalized)) {
    const checksum = [...normalized.slice(0, 12)].reduce(
      (sum, digit, index) => sum + Number(digit) * (index % 2 ? 3 : 1),
      0,
    );
    if ((10 - (checksum % 10)) % 10 !== Number(normalized[12])) {
      return '';
    }
  } else if (/^\d{9}[\dX]$/.test(normalized)) {
    const checksum = [...normalized].reduce(
      (sum, digit, index) =>
        sum + (digit === 'X' ? 10 : Number(digit)) * (10 - index),
      0,
    );
    if (checksum % 11 !== 0) {
      return '';
    }
  } else {
    return '';
  }

  const size = large ? 'L' : 'M';
  return `https://covers.openlibrary.org/b/isbn/${normalized}-${size}.jpg?default=false`;
}

function BookCover({ book, large = false }) {
  const theme = genreThemes[book.genre?.name?.toLowerCase()] || 'default';
  const initials = book.title
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join('');
  const coverUrl = getOpenLibraryCoverUrl(book.isbn, large);
  const [loadedCoverUrl, setLoadedCoverUrl] = useState('');
  const [failedCoverUrl, setFailedCoverUrl] = useState('');
  const coverLoaded = coverUrl && loadedCoverUrl === coverUrl;
  const showCoverImage = coverUrl && failedCoverUrl !== coverUrl;

  return (
    <div
      className={`book-cover cover-${theme}${large ? ' book-cover-large' : ''}${coverLoaded ? ' cover-image-loaded' : ''}`}
      role="img"
      aria-label={`Book cover for ${book.title} by ${book.author}`}
    >
      {!coverLoaded && (
        <>
          <span className="cover-rule" aria-hidden="true" />
          <span className="cover-kicker">
            LOBUN LIBRARY · {book.genre?.name || 'COLLECTION'}
          </span>
          <span className="cover-initials" aria-hidden="true">
            {initials}
          </span>
          <span className="cover-title">{book.title}</span>
          <span className="cover-author">{book.author}</span>
          <span className="cover-seal" aria-hidden="true">
            L
          </span>
        </>
      )}
      {showCoverImage && (
        <img
          alt=""
          className="book-cover-image"
          decoding="async"
          loading="lazy"
          onError={() => setFailedCoverUrl(coverUrl)}
          onLoad={() => setLoadedCoverUrl(coverUrl)}
          src={coverUrl}
        />
      )}
    </div>
  );
}

export default BookCover;
