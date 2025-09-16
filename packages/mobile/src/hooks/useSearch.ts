import { useState, useCallback, useEffect } from 'react';
import { useDebounce } from './useDebounce';

interface UseSearchProps<T> {
  searchFunction: (query: string) => Promise<T[]>;
  initialQuery?: string;
  debounceTime?: number;
  minQueryLength?: number;
}

interface UseSearchReturn<T> {
  query: string;
  results: T[];
  loading: boolean;
  error: string | null;
  setQuery: (query: string) => void;
  search: (query: string) => Promise<void>;
  clearResults: () => void;
}

export function useSearch<T>({
  searchFunction,
  initialQuery = '',
  debounceTime = 300,
  minQueryLength = 2,
}: UseSearchProps<T>): UseSearchReturn<T> {
  const [query, setQuery] = useState(initialQuery);
  const [results, setResults] = useState<T[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const performSearch = useCallback(async (searchQuery: string) => {
    if (searchQuery.length < minQueryLength) {
      setResults([]);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const searchResults = await searchFunction(searchQuery);
      setResults(searchResults);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Search failed');
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, [searchFunction, minQueryLength]);

  const debouncedSearch = useDebounce(performSearch, debounceTime);

  const handleSetQuery = useCallback((newQuery: string) => {
    setQuery(newQuery);
    debouncedSearch(newQuery);
  }, [debouncedSearch]);

  const search = useCallback(async (searchQuery: string) => {
    setQuery(searchQuery);
    await performSearch(searchQuery);
  }, [performSearch]);

  const clearResults = useCallback(() => {
    setResults([]);
    setQuery('');
    setError(null);
  }, []);

  useEffect(() => {
    if (initialQuery) {
      handleSetQuery(initialQuery);
    }
  }, []);

  return {
    query,
    results,
    loading,
    error,
    setQuery: handleSetQuery,
    search,
    clearResults,
  };
}