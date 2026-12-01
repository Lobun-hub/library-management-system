import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import BookCover from './BookCover.jsx';

const book = {
  title: 'Atomic Habits',
  author: 'James Clear',
  isbn: '9780735211292',
  genre: { name: 'Self-Help' },
};

describe('BookCover', () => {
  it('loads a real cover from Open Library for a valid ISBN', () => {
    const { container } = render(<BookCover book={book} />);
    const image = container.querySelector('img');

    expect(image).not.toBeNull();
    expect(image.getAttribute('src')).toBe(
      'https://covers.openlibrary.org/b/isbn/9780735211292-M.jpg?default=false',
    );

    fireEvent.load(image);
    expect(
      container.querySelector('.book-cover').classList.contains('cover-image-loaded'),
    ).toBe(true);
  });

  it('keeps the designed cover when an ISBN is invalid or an image is unavailable', () => {
    const invalidBook = { ...book, isbn: '9780000000001' };
    const { container, rerender } = render(<BookCover book={invalidBook} />);

    expect(container.querySelector('img')).toBeNull();
    expect(screen.getByText('Atomic Habits')).toBeTruthy();

    rerender(<BookCover book={book} />);
    fireEvent.error(container.querySelector('img'));

    expect(container.querySelector('img')).toBeNull();
    expect(screen.getByText('Atomic Habits')).toBeTruthy();
  });
});
