import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface ResultsState {
  loading: boolean
  error?: string
  results: any | null
  // progress state
  progress: number // 0-100
  phase?: string
  startedAt?: number
  // actions
  setLoading: (v: boolean) => void
  setError: (e?: string) => void
  setResults: (r: any | null) => void
  setProgress: (p: number) => void
  setPhase: (s?: string) => void
  setStartedAt: (t?: number) => void
}

export const useResultsStore = create<ResultsState>()(
  persist(
    (set) => ({
      loading: false,
      error: undefined,
      results: null,
      progress: 0,
      phase: undefined,
      startedAt: undefined,
      setLoading: (v) => set({ loading: v }),
      setError: (e) => set({ error: e }),
      setResults: (r) => set({ results: r }),
      setProgress: (p) => set({ progress: Math.max(0, Math.min(100, p)) }),
      setPhase: (s) => set({ phase: s }),
      setStartedAt: (t) => set({ startedAt: t }),
    }),
    {
      name: 'factsnap-results-storage', // name of item in the storage (must be unique)
      partialize: (state) => ({ results: state.results }), // Only persist results; don't persist loading states
    }
  )
)
