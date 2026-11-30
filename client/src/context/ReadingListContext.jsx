import { createContext, useContext, useEffect, useMemo, useReducer } from 'react';
import { useAuth } from './AuthContext.jsx';

const GUEST_KEY = 'readingList:guest';
const keyFor = (user) => (user ? `readingList:user:${user.id}` : GUEST_KEY);

function readList(key) {
  try {
    const parsed = JSON.parse(localStorage.getItem(key));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

// Keeps everything in `base` and adds books from `extra` that are not already there.
function mergeLists(base, extra) {
  const ids = new Set(base.map((book) => book.id));
  return [...base, ...extra.filter((book) => !ids.has(book.id))];
}

// State is { key, items }. `key` records which localStorage entry the items
// belong to, so one person's list is never written into another's.
export function readingListReducer(state, action) {
  switch (action.type) {
    case 'ADD_BOOK':
      if (state.items.some((book) => book.id === action.book.id)) return state;
      return { ...state, items: [...state.items, action.book] };
    case 'REMOVE_BOOK':
      return { ...state, items: state.items.filter((book) => book.id !== action.id) };
    case 'CLEAR_LIST':
      return { ...state, items: [] };
    case 'HYDRATE': // load a different person's list after login or logout
      return { key: action.key, items: action.items };
    default:
      return state;
  }
}

const ReadingListContext = createContext(null);

export function ReadingListProvider({ children }) {
  const { user } = useAuth();
  const storageKey = keyFor(user);

  // Restore the saved list from localStorage on first load.
  const [state, dispatch] = useReducer(readingListReducer, storageKey, (key) => ({
    key,
    items: readList(key),
  }));

  // Login or logout changes the key: load that account's list, and on login
  // merge in anything the guest saved, then clear the guest list.
  useEffect(() => {
    if (state.key === storageKey) return;

    let items = readList(storageKey);
    if (user) {
      const guestItems = readList(GUEST_KEY);
      if (guestItems.length > 0) {
        items = mergeLists(items, guestItems);
        localStorage.removeItem(GUEST_KEY);
      }
    }
    dispatch({ type: 'HYDRATE', key: storageKey, items });
  }, [storageKey, state.key, user]);

  // Persist every change, but only into the key the items belong to.
  useEffect(() => {
    if (state.key !== storageKey) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(state.items));
    } catch {
      // Storage full or blocked: the list still works for this session.
    }
  }, [state, storageKey]);

  const items = state.key === storageKey ? state.items : [];

  const value = useMemo(
    () => ({
      items,
      count: items.length,
      hasBook: (id) => items.some((book) => book.id === id),
      addBook: (book) =>
        dispatch({
          type: 'ADD_BOOK',
          book: {
            id: book.id,
            title: book.title,
            author: book.author,
            genreName: book.genre?.name ?? '',
            addedAt: Date.now(),
          },
        }),
      removeBook: (id) => dispatch({ type: 'REMOVE_BOOK', id }),
      clearList: () => dispatch({ type: 'CLEAR_LIST' }),
    }),
    [items],
  );

  return <ReadingListContext.Provider value={value}>{children}</ReadingListContext.Provider>;
}

export function useReadingList() {
  const ctx = useContext(ReadingListContext);
  if (!ctx) throw new Error('useReadingList must be used inside <ReadingListProvider>');
  return ctx;
}
