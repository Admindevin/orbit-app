import { useEffect, useRef, useCallback, useState } from 'react'

interface UseInfiniteScrollOptions {
  threshold?: number
  rootMargin?: string
  enabled?: boolean
}

export const useInfiniteScroll = (
  callback: () => void,
  options: UseInfiniteScrollOptions = {}
) => {
  const {
    threshold = 0,
    rootMargin = '0px',
    enabled = true
  } = options

  const [isFetching, setIsFetching] = useState(false)
  const observerRef = useRef<IntersectionObserver | null>(null)
  const sentinelRef = useRef<HTMLDivElement>(null)

  const handleIntersect = useCallback(([entry]: IntersectionObserverEntry[]) => {
    if (entry.isIntersecting && enabled && !isFetching) {
      setIsFetching(true)
      callback()
    }
  }, [callback, enabled, isFetching])

  useEffect(() => {
    if (!sentinelRef.current || !enabled) return

    observerRef.current = new IntersectionObserver(handleIntersect, {
      threshold,
      rootMargin
    })

    observerRef.current.observe(sentinelRef.current)

    return () => {
      if (observerRef.current) {
        observerRef.current.disconnect()
      }
    }
  }, [handleIntersect, threshold, rootMargin, enabled])

  const completeFetch = useCallback(() => {
    setIsFetching(false)
  }, [])

  const reset = useCallback(() => {
    setIsFetching(false)
    if (observerRef.current && sentinelRef.current) {
      observerRef.current.unobserve(sentinelRef.current)
      observerRef.current.observe(sentinelRef.current)
    }
  }, [])

  return {
    sentinelRef,
    isFetching,
    completeFetch,
    reset
  }
}