import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  addRecentSearch,
  clearRecentSearches,
  getRecentSearches,
} from '../recent-searches';

describe('recent-searches', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
  });

  describe('getRecentSearches', () => {
    it('returns empty array when no searches stored', () => {
      const searches = getRecentSearches();
      expect(searches).toEqual([]);
    });

    it('returns stored searches', () => {
      localStorage.setItem(
        'planning-recent-searches',
        JSON.stringify(['auth', 'plan']),
      );

      const searches = getRecentSearches();
      expect(searches).toEqual(['auth', 'plan']);
    });

    it('filters out non-string values', () => {
      localStorage.setItem(
        'planning-recent-searches',
        JSON.stringify(['auth', 123, null, 'plan']),
      );

      const searches = getRecentSearches();
      expect(searches).toEqual(['auth', 'plan']);
    });

    it('filters out empty strings', () => {
      localStorage.setItem(
        'planning-recent-searches',
        JSON.stringify(['auth', '', '  ', 'plan']),
      );

      const searches = getRecentSearches();
      expect(searches).toEqual(['auth', 'plan']);
    });

    it('handles corrupted JSON gracefully', () => {
      localStorage.setItem('planning-recent-searches', 'invalid json');

      const searches = getRecentSearches();
      expect(searches).toEqual([]);

      // Should clear corrupted data
      expect(localStorage.getItem('planning-recent-searches')).toBeNull();
    });

    it('handles non-array values gracefully', () => {
      localStorage.setItem(
        'planning-recent-searches',
        JSON.stringify({ invalid: 'object' }),
      );

      const searches = getRecentSearches();
      expect(searches).toEqual([]);
    });
  });

  describe('addRecentSearch', () => {
    it('adds search to beginning of list', () => {
      addRecentSearch('authentication');

      const searches = getRecentSearches();
      expect(searches).toEqual(['authentication']);
    });

    it('adds multiple searches in order', () => {
      addRecentSearch('first');
      addRecentSearch('second');
      addRecentSearch('third');

      const searches = getRecentSearches();
      expect(searches).toEqual(['third', 'second', 'first']);
    });

    it('limits to 5 most recent searches', () => {
      addRecentSearch('1');
      addRecentSearch('2');
      addRecentSearch('3');
      addRecentSearch('4');
      addRecentSearch('5');
      addRecentSearch('6');

      const searches = getRecentSearches();
      expect(searches).toEqual(['6', '5', '4', '3', '2']);
      expect(searches.length).toBe(5);
    });

    it('removes duplicate searches (case-insensitive)', () => {
      addRecentSearch('auth');
      addRecentSearch('plan');
      addRecentSearch('AUTH'); // Duplicate of 'auth'

      const searches = getRecentSearches();
      expect(searches).toEqual(['AUTH', 'plan']);
      expect(searches.length).toBe(2);
    });

    it('trims whitespace', () => {
      addRecentSearch('  auth  ');

      const searches = getRecentSearches();
      expect(searches).toEqual(['auth']);
    });

    it('ignores empty strings', () => {
      addRecentSearch('');
      addRecentSearch('   ');

      const searches = getRecentSearches();
      expect(searches).toEqual([]);
    });

    it('handles localStorage errors gracefully', () => {
      const consoleWarnSpy = vi
        .spyOn(console, 'warn')
        .mockImplementation(() => {});

      // Mock localStorage.setItem to throw
      const setItemSpy = vi
        .spyOn(Storage.prototype, 'setItem')
        .mockImplementation(() => {
          throw new Error('Storage quota exceeded');
        });

      // Should not throw
      expect(() => addRecentSearch('test')).not.toThrow();

      expect(consoleWarnSpy).toHaveBeenCalledWith(
        'Failed to save recent search:',
        expect.any(Error),
      );

      setItemSpy.mockRestore();
      consoleWarnSpy.mockRestore();
    });
  });

  describe('clearRecentSearches', () => {
    it('removes all searches from storage', () => {
      addRecentSearch('auth');
      addRecentSearch('plan');

      clearRecentSearches();

      const searches = getRecentSearches();
      expect(searches).toEqual([]);
      expect(localStorage.getItem('planning-recent-searches')).toBeNull();
    });

    it('handles missing storage gracefully', () => {
      // No searches stored
      expect(() => clearRecentSearches()).not.toThrow();
    });

    it('handles localStorage errors gracefully', () => {
      const consoleWarnSpy = vi
        .spyOn(console, 'warn')
        .mockImplementation(() => {});

      // Mock localStorage.removeItem to throw
      const removeItemSpy = vi
        .spyOn(Storage.prototype, 'removeItem')
        .mockImplementation(() => {
          throw new Error('Storage error');
        });

      // Should not throw
      expect(() => clearRecentSearches()).not.toThrow();

      expect(consoleWarnSpy).toHaveBeenCalledWith(
        'Failed to clear recent searches:',
        expect.any(Error),
      );

      removeItemSpy.mockRestore();
      consoleWarnSpy.mockRestore();
    });
  });
});
