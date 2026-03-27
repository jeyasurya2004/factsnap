import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { analyzeText, fetchDomains } from '@/api/endpoints'
import { useResultsStore } from '@/store/useResultsStore'
import { IconEmotion, IconScale, IconSearch } from '@/components/InfoPanel'

export default function AnalyzeText() {
  const [text, setText] = useState('')
  const [extractClaims, setExtractClaims] = useState(true)
  const [xaiEnabled, setXaiEnabled] = useState(false)
  const [domain, setDomain] = useState<string>('')
  const [domainList, setDomainList] = useState<string[]>([])
  const [loadingDomains, setLoadingDomains] = useState(false)

  const navigate = useNavigate()
  const { setLoading, setError, setResults, setProgress, setPhase, setStartedAt } = useResultsStore()

  useEffect(() => {
    setLoadingDomains(true)
    fetchDomains()
      .then(data => {
        if (data.ok && data.domains) {
          setDomainList(data.domains)
        }
      })
      .catch(err => console.error("Failed to load domains", err))
      .finally(() => setLoadingDomains(false))
  }, [])

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!text.trim()) return
    setLoading(true)
    setError(undefined)
    setPhase('Processing')
    setProgress(10)
    setStartedAt(Date.now())

    const timer = window.setInterval(() => {
      const cur = (useResultsStore.getState().progress || 0)
      setProgress(Math.min(90, cur + 1))
    }, 300) as unknown as number

    try {
      const res = await analyzeText(text, {
        extractClaims,
        xaiEnabled,
        domain: domain || undefined
      })
      if (!res.ok) throw new Error(res.error || 'Analysis failed')
      setResults(res.results)
      navigate('/results')
    } catch (err: any) {
      setError(err.message)
    } finally {
      window.clearInterval(timer)
      setPhase('Finalizing')
      setProgress(100)
      setLoading(false)
      setStartedAt(undefined)
    }
  }

  return (
    <div className="max-w-screen-2xl mx-auto px-4">
      {/* Hero banner */}
      <div className="gradient-banner px-8 py-6 mb-6">
        <div className="flex items-center gap-3">
          <IconSearch />
          <div>
            <h2 className="text-4xl md:text-5xl font-bold">Analyze Text</h2>
            <p className="text-textMuted">Paste text → run Emotion, Bias, and optional Fact checks — no audio required.</p>
          </div>
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-8">
        {/* Editor (2/3) */}
        <div className="md:col-span-2">
          <form onSubmit={onSubmit} className="glass p-8 min-h-[460px] flex flex-col">
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Paste or type your text here..."
              className="w-full flex-1 min-h-[300px] p-4 rounded-lg bg-black/40 border border-primary/40 focus:outline-none focus:ring-2 focus:ring-primary"
            />

            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-3">
                <label className="flex items-center gap-3">
                  <input type="checkbox" checked={extractClaims} onChange={(e) => setExtractClaims(e.target.checked)} />
                  <span className="text-textMuted">Enable Fact Verification</span>
                </label>
                <label className="flex items-center gap-3">
                  <input type="checkbox" checked={xaiEnabled} onChange={(e) => setXaiEnabled(e.target.checked)} />
                  <span className="text-textMuted">Enable Explainable AI (XAI) {xaiEnabled ? '(Auto Mode)' : '(On-Demand)'}</span>
                </label>
              </div>
              <div className="relative">
                <label className="block text-sm font-medium text-textMuted mb-2">Analysis Domain (DAPACE)</label>
                <CustomDomainDropdown
                  value={domain}
                  onChange={setDomain}
                  options={domainList}
                  loading={loadingDomains}
                />
              </div>
            </div>

            <div className="mt-6 flex justify-end">
              <button type="submit" disabled={!text.trim()} className="glow-ring px-8 py-3 rounded-2xl bg-[hsl(0,84%,60%)] text-white font-medium disabled:opacity-50">
                Start Analysis
              </button>
            </div>
          </form>
        </div>

        {/* Metrics Sidebar (1/3) */}
        <div className="space-y-4">
          <div className="glass p-5 text-center">
            <div className="text-textMuted text-sm">Characters</div>
            <div className="text-3xl font-semibold">{text.length}</div>
          </div>
          <div className="glass p-5 text-center">
            <div className="text-textMuted text-sm">Words</div>
            <div className="text-3xl font-semibold">{text.trim() ? text.trim().split(/\s+/).length : 0}</div>
          </div>
          <div className="glass p-5 text-center">
            <div className="text-textMuted text-sm">Sentences</div>
            <div className="text-3xl font-semibold">{text ? (text.match(/[^.!?]+[.!?]+/g)?.length || 1) : 0}</div>
          </div>
        </div>
      </div>
    </div>
  )
}

function CustomDomainDropdown({ value, onChange, options, loading }: { value: string, onChange: (v: string) => void, options: string[], loading: boolean }) {
  const [isOpen, setIsOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
    }
  }, [])

  const selectedLabel = value
    ? value.charAt(0).toUpperCase() + value.slice(1).replace('_', ' ')
    : "✨ Auto-detect Domain (Recommended)"

  return (
    <div className="relative" ref={rootRef}>
      <button
        type="button"
        onClick={() => !loading && setIsOpen(!isOpen)}
        className={`w-full text-left px-4 py-3 rounded-lg border transition-all duration-300 flex items-center justify-between
          ${isOpen
            ? 'bg-white/10 border-[hsl(0,84%,60%)] ring-1 ring-[hsl(0,84%,60%)] text-white'
            : 'bg-white/5 border-white/10 text-white hover:bg-white/10 hover:border-white/20'
          }
          ${loading ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
        `}
      >
        <span className="truncate">{selectedLabel}</span>
        <svg
          className={`w-5 h-5 text-textMuted transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`}
          fill="none" viewBox="0 0 24 24" stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      <div
        className={`absolute z-50 mt-2 w-full rounded-lg border border-white/10 bg-[#1a1a1a]/95 backdrop-blur-xl shadow-xl overflow-hidden transition-all duration-300 origin-top
          ${isOpen ? 'opacity-100 scale-100 translate-y-0' : 'opacity-0 scale-95 -translate-y-2 pointer-events-none'}
        `}
      >
        <div className="max-h-60 overflow-y-auto py-1">
          <button
            type="button"
            onClick={() => { onChange(""); setIsOpen(false) }}
            className={`w-full text-left px-4 py-2.5 text-sm transition-colors flex items-center gap-2
              ${value === "" ? 'bg-[hsl(0,84%,60%)]/20 text-[hsl(0,84%,60%)]' : 'text-gray-300 hover:bg-white/10 hover:text-white'}
            `}
          >
            <span>✨</span> Auto-detect Domain (Recommended)
          </button>
          <div className="h-px bg-white/10 my-1 mx-2" />
          {options.map(opt => (
            <button
              key={opt}
              type="button"
              onClick={() => { onChange(opt); setIsOpen(false) }}
              className={`w-full text-left px-4 py-2.5 text-sm transition-colors
                ${value === opt ? 'bg-[hsl(0,84%,60%)]/20 text-[hsl(0,84%,60%)]' : 'text-gray-300 hover:bg-white/10 hover:text-white'}
              `}
            >
              {opt.charAt(0).toUpperCase() + opt.slice(1).replace('_', ' ')}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

