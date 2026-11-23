import { createContext } from 'react';

export const ReadingListContext = createContext(null);

export function readingListReducer(state, action) {
  switch (action.type) {
    case 'SET_LIST':
      return action.payload;
    case 'ADD_BOOK':
      return state.some((book) => book.id === action.payload.id)
        ? state
        : [...state, action.payload];
    case 'REMOVE_BOOK':
      return state.filter((book) => book.id !== action.payload);
    case 'CLEAR_LIST':
      return [];
    default:
      throw new Error(`Unknown reading list action: ${action.type}`);
  }
}
