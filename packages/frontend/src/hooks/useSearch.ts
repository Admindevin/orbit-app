import { useState, useCallback, useRef, useEffect } from 'react'
import { debounce } from '@/lib/utils'
import { api } from '@/lib/api'

interface SearchResult {
  type: 'user' | 'post' | 'hashtag'
  id: string
  title: string
  subtitle?: string
  image?: string
  metadata?: any
}

interface SearchOptions {
  debounceTime?: number
  minQueryLength?: number
  types?: ('user' | 'post' | 'hashtag')[]
}

export const useSearch = (options: SearchOptions = {}) => {
  const {
    debounceTime = 300,
    minQueryLength = 2,
    types = ['user', 'post', 'hashtag']
  } = options

  const [query, setQuery] = useState('')
  const [results, setResults] = useState<SearchResult[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [hasSearched, setHasSearched] = useState(false)

  const searchAbortController = useRef<AbortController | null>(null)

  const performSearch = useCallback(async (searchQuery: string) => {
    if (searchQuery.length < minQueryLength) {
      setResults([])
      setHasSearched(false)
      return
    }

    if (searchAbortController.current) {
      searchAbortController.current.abort()
    }

    searchAbortController.current = new AbortController()
    setLoading(true)
    setError(null)

    try {
      const response = await api.get('/search', {
        params: { q: searchQuery, types: types.join(',') },
        signal: searchAbortController.current.signal
      })

      setResults(response.data.results)
      setHasSearched(true)
    } catch (err: any) {
      if (err.name !== 'AbortError') {
        setError('Search failed. Please try again.')
        console.error('Search error:', err)
      }
    } finally {
      setLoading(false)
      searchAbortController.current = null
    }
  }, [minQueryLength, types])

  const debouncedSearch = useCallback(
    debounce((searchQuery: string) => {
      performSearch(searchQuery)
    }, debounceTime),
    [performSearch, debounceTime]
  )

  const handleSearch = useCallback((searchQuery: string) => {
    setQuery(searchQuery)
    debouncedSearch(searchQuery)
  }, [debouncedSearch])

  const clearSearch = useCallback(() => {
    setQuery('')
    setResults([])
    setHasSearched(false)
    setError(null)
    
    if (searchAbortController.current) {
      searchAbortController.current.abort()
      searchAbortController.current = null
    }
  }, [])

  const refreshSearch = useCallback(() => {
    if (query) {
      performSearch(query)
    }
  }, [query, performSearch])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (searchAbortController.current) {
        searchAbortController.current.abort()
      }
    }
  }, [])

  return {
    query,
    results,
    loading,
    error,
    hasSearched,
    search: handleSearch,
    clearSearch,
    refreshSearch
  }
}