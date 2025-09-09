import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { useState, useEffect } from 'react'
import React from 'react'

interface CacheEntry {
  key: string
  data: any
  timestamp: number
  ttl: number // Time to live in milliseconds
  size: number // Approximate size in bytes
}

interface CacheMetrics {
  hits: number
  misses: number
  evictions: number
  totalRequests: number
}

interface CacheStore {
  // Cache data
  cache: Map<string, CacheEntry>
  metrics: CacheMetrics
  maxSize: number // Maximum cache size in bytes
  currentSize: number
  defaultTTL: number // Default TTL in milliseconds

  // Cache operations
  get: (key: string) => any | null
  set: (key: string, data: any, ttl?: number) => void
  delete: (key: string) => void
  clear: () => void
  
  // Cache management
  evictExpired: () => void
  evictLRU: () => void
  getStats: () => {
    hitRate: number
    size: number
    entries: number
    metrics: CacheMetrics
  }
  
  // Configuration
  setMaxSize: (size: number) => void
  setDefaultTTL: (ttl: number) => void
}

const calculateSize = (data: any): number => {
  return JSON.stringify(data).length * 2 // Rough estimate: 2 bytes per character
}

const isExpired = (entry: CacheEntry): boolean => {
  return Date.now() - entry.timestamp > entry.ttl
}

export const useCacheStore = create<CacheStore>()(
  persist(
    (set, get) => ({
      cache: new Map(),
      metrics: {
        hits: 0,
        misses: 0,
        evictions: 0,
        totalRequests: 0,
      },
      maxSize: 50 * 1024 * 1024, // 50MB default
      currentSize: 0,
      defaultTTL: 30 * 60 * 1000, // 30 minutes default

      get: (key: string) => {
        const state = get()
        const entry = state.cache.get(key)
        
        set((state) => ({
          metrics: {
            ...state.metrics,
            totalRequests: state.metrics.totalRequests + 1,
          }
        }))

        if (!entry) {
          set((state) => ({
            metrics: {
              ...state.metrics,
              misses: state.metrics.misses + 1,
            }
          }))
          return null
        }

        if (isExpired(entry)) {
          get().delete(key)
          set((state) => ({
            metrics: {
              ...state.metrics,
              misses: state.metrics.misses + 1,
            }
          }))
          return null
        }

        // Update timestamp for LRU
        entry.timestamp = Date.now()
        
        set((state) => ({
          metrics: {
            ...state.metrics,
            hits: state.metrics.hits + 1,
          }
        }))

        return entry.data
      },

      set: (key: string, data: any, ttl?: number) => {
        const state = get()
        const size = calculateSize(data)
        const entryTTL = ttl || state.defaultTTL

        // Check if we need to evict
        let newSize = state.currentSize + size
        const existingEntry = state.cache.get(key)
        if (existingEntry) {
          newSize -= existingEntry.size
        }

        // Evict expired entries first
        get().evictExpired()

        // Evict LRU entries if needed
        while (newSize > state.maxSize && state.cache.size > 0) {
          get().evictLRU()
          newSize = get().currentSize + size - (existingEntry?.size || 0)
        }

        const entry: CacheEntry = {
          key,
          data,
          timestamp: Date.now(),
          ttl: entryTTL,
          size,
        }

        set((state) => {
          const newCache = new Map(state.cache)
          const oldEntry = newCache.get(key)
          newCache.set(key, entry)
          
          return {
            cache: newCache,
            currentSize: state.currentSize + size - (oldEntry?.size || 0),
          }
        })
      },

      delete: (key: string) => {
        set((state) => {
          const newCache = new Map(state.cache)
          const entry = newCache.get(key)
          if (entry) {
            newCache.delete(key)
            return {
              cache: newCache,
              currentSize: state.currentSize - entry.size,
            }
          }
          return state
        })
      },

      clear: () => {
        set({
          cache: new Map(),
          currentSize: 0,
          metrics: {
            hits: 0,
            misses: 0,
            evictions: 0,
            totalRequests: 0,
          },
        })
      },

      evictExpired: () => {
        set((state) => {
          const newCache = new Map(state.cache)
          let sizeReduction = 0
          let evictions = 0

          for (const [key, entry] of newCache.entries()) {
            if (isExpired(entry)) {
              newCache.delete(key)
              sizeReduction += entry.size
              evictions++
            }
          }

          return {
            cache: newCache,
            currentSize: state.currentSize - sizeReduction,
            metrics: {
              ...state.metrics,
              evictions: state.metrics.evictions + evictions,
            },
          }
        })
      },

      evictLRU: () => {
        set((state) => {
          if (state.cache.size === 0) return state

          const newCache = new Map(state.cache)
          let oldestKey = ''
          let oldestTimestamp = Date.now()

          for (const [key, entry] of newCache.entries()) {
            if (entry.timestamp < oldestTimestamp) {
              oldestTimestamp = entry.timestamp
              oldestKey = key
            }
          }

          if (oldestKey) {
            const entry = newCache.get(oldestKey)!
            newCache.delete(oldestKey)
            
            return {
              cache: newCache,
              currentSize: state.currentSize - entry.size,
              metrics: {
                ...state.metrics,
                evictions: state.metrics.evictions + 1,
              },
            }
          }

          return state
        })
      },

      getStats: () => {
        const state = get()
        return {
          hitRate: state.metrics.totalRequests > 0 
            ? state.metrics.hits / state.metrics.totalRequests 
            : 0,
          size: state.currentSize,
          entries: state.cache.size,
          metrics: state.metrics,
        }
      },

      setMaxSize: (size: number) => {
        set({ maxSize: size })
      },

      setDefaultTTL: (ttl: number) => {
        set({ defaultTTL: ttl })
      },
    }),
    {
      name: 'cache-store',
      // Only persist configuration, not the actual cache data
      partialize: (state) => ({
        maxSize: state.maxSize,
        defaultTTL: state.defaultTTL,
        metrics: state.metrics,
      }),
    }
  )
)

// Cache utility functions
export const createCacheKey = (...parts: (string | number)[]): string => {
  return parts.join(':')
}

export const useCachedQuery = <T>(
  key: string,
  queryFn: () => Promise<T>,
  ttl?: number
): {
  data: T | null
  isLoading: boolean
  error: Error | null
  refetch: () => Promise<void>
} => {
  const cache = useCacheStore()
  const [data, setData] = useState<T | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<Error | null>(null)

  const fetchData = async () => {
    setIsLoading(true)
    setError(null)

    try {
      // Check cache first
      const cachedData = cache.get(key)
      if (cachedData) {
        setData(cachedData)
        setIsLoading(false)
        return
      }

      // Fetch new data
      const result = await queryFn()
      cache.set(key, result, ttl)
      setData(result)
    } catch (err) {
      setError(err as Error)
    } finally {
      setIsLoading(false)
    }
  }

  const refetch = async () => {
    cache.delete(key)
    await fetchData()
  }

  // Initial fetch
  React.useEffect(() => {
    fetchData()
  }, [key])

  return { data, isLoading, error, refetch }
}

// Response caching for API routes
export const withCache = (
  handler: (req: any, res: any) => Promise<any>,
  cacheKeyFn: (req: any) => string,
  ttl?: number
) => {
  return async (req: any, res: any) => {
    const cache = useCacheStore.getState()
    const cacheKey = cacheKeyFn(req)
    
    // Try to get from cache
    const cachedResponse = cache.get(cacheKey)
    if (cachedResponse) {
      return res.json(cachedResponse)
    }

    // Execute handler and cache result
    const result = await handler(req, res)
    cache.set(cacheKey, result, ttl)
    
    return result
  }
}
