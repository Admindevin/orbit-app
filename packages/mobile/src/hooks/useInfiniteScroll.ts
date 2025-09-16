import { useState, useEffect, useCallback, useRef } from 'react';
import { useDebounce } from './useDebounce';

interface UseInfiniteScrollProps<T> {
  fetchMore: (page: number) => Promise<T[]>;
  initialData?: T[];
  threshold?: number;
  debounceTime?: number;
  hasMore?: boolean;
}

interface UseInfiniteScrollReturn<T> {
  data: T[];
  loading: boolean;
  error: string | null;
  hasMore: boolean;
  loadMore: () => Promise<void>;
  reset: () => void;
}

export function useInfiniteScroll<T>({
  fetchMore,
  initialData = [],
  threshold = 100,
  debounceTime = 300,
  hasMore: initialHasMore = true,
}: UseInfiniteScrollProps<T>): UseInfiniteScrollReturn<T> {
  const [data, setData] = useState<T[]>(initialData);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const observerRef = useRef<IntersectionObserver | null>(null);
  const lastElementRef = useRef<HTMLDivElement | null>(null);

  const debouncedLoadMore = useDebounce(async () => {
    if (loading || !hasMore) return;
    
    try {
      setLoading(true);
      setError(null);
      const newData = await fetchMore(page);
      
      if (newData.length === 0) {
        setHasMore(false);
      } else {
        setData(prev => [...prev, ...newData]);
        setPage(prev => prev + 1);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load more data');
    } finally {
      setLoading(false);
    }
  }, debounceTime);

  const setupObserver = useCallback((node: HTMLDivElement | null) => {
    if (observerRef.current) {
      observerRef.current.disconnect();
    }

    if (!node) return;

    observerRef.current = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && hasMore && !loading) {
          debouncedLoadMore();
        }
      },
      { threshold: threshold / 100, rootMargin: `${threshold}px` }
    );

    observerRef.current.observe(node);
    lastElementRef.current = node;
  }, [hasMore, loading, threshold, debouncedLoadMore]);

  const loadMore = useCallback(async () => {
    await debouncedLoadMore();
  }, [debouncedLoadMore]);

  const reset = useCallback(() => {
    setData(initialData);
    setPage(1);
    setHasMore(initialHasMore);
    setError(null);
    setLoading(false);
  }, [initialData, initialHasMore]);

  useEffect(() => {
    return () => {
      if (observerRef.current) {
        observerRef.current.disconnect();
      }
    };
  }, []);

  return {
    data,
    loading,
    error,
    hasMore,
    loadMore,
    reset,
    setupObserver,
  };
}