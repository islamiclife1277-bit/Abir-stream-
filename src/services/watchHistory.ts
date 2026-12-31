import type { ContinueWatchingItem, MediaItem } from '../types/media';

const STORAGE_KEY = 'cinestream_continue_watching_v1';
const MAX_ITEMS = 12;

export function loadContinueWatching(): ContinueWatchingItem[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is ContinueWatchingItem =>
        item &&
        typeof item.id === 'number' &&
        (item.media_type === 'movie' || item.media_type === 'tv') &&
        typeof item.title === 'string',
    );
  } catch {
    return [];
  }
}

export function saveContinueWatching(
  item: MediaItem,
  season?: number,
  episode?: number,
): ContinueWatchingItem[] {
  const existing = loadContinueWatching();
  const filtered = existing.filter(
    (entry) => !(entry.id === item.id && entry.media_type === item.media_type),
  );

  const nextEntry: ContinueWatchingItem = {
    ...item,
    season: item.media_type === 'tv' ? season ?? 1 : undefined,
    episode: item.media_type === 'tv' ? episode ?? 1 : undefined,
    updatedAt: Date.now(),
  };

  const nextList = [nextEntry, ...filtered].slice(0, MAX_ITEMS);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextList));
  } catch {
    // Ignore storage quota errors in restricted WebViews.
  }
  return nextList;
}

export function removeContinueWatching(
  id: number,
  mediaType: 'movie' | 'tv',
): ContinueWatchingItem[] {
  const nextList = loadContinueWatching().filter(
    (entry) => !(entry.id === id && entry.media_type === mediaType),
  );
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextList));
  } catch {
    // Ignore storage quota errors.
  }
  return nextList;
}
