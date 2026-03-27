import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { analyzeFile, fetchDomains } from '@/api/endpoints'
import { useResultsStore } from '@/store/useResultsStore'
import { IconEmotion, IconScale, IconSearch } from '@/components/InfoPanel'

export default function AnalyzeFile() {
  const [file, setFile] = useState<File | null>(null)
  const [extractClaims, setExtractClaims] = useState(true)
  const [xaiEnabled, setXaiEnabled] = useState(false)
  const [domain, setDomain] = useState<string>('')
  const [domainList, setDomainList] = useState<string[]>([])
  const [loadingDomains, setLoadingDomains] = useState(false)
  const navigate = useNavigate()
  const { setLoading, setError, setResults, setProgress, setPhase, setStartedAt } = useResultsStore()

  useEffect(() => {
    // Fetch available domains on mount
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
    if (!file) return
    setLoading(true)
    setError(undefined)
    setPhase('Uploading')
    setProgress(0)
    setStartedAt(Date.now())

    let processingTimer: number | null = null
    try {
      const response = await analyzeFile(file, {
        extractClaims,
        xaiEnabled,
        domain: domain || undefined, // Send undefined if empty to trigger auto-detect
        onUploadProgress: (pct) => {
          // Map upload to 0-40%
          setProgress(Math.min(40, Math.round((pct / 100) * 40)))
          if (pct >= 100) {
            setPhase('Processing')
            // Start a gentle fake progress up to 90%
            if (!processingTimer) {
              processingTimer = window.setInterval(() => {
                const cur = (useResultsStore.getState().progress || 0)
                setProgress(Math.min(90, cur + 1))
              }, 300) as unknown as number
            }
          }
        }
      })
      if (!response.ok || !response.results) throw new Error(response.error || 'Analysis failed')
      setResults(response.results)
      navigate('/results')
    } catch (err: any) {
      setError(err.message)
    } finally {
      if (processingTimer) window.clearInterval(processingTimer)
      setPhase('Finalizing')
      setProgress(100)
      setLoading(false)
      setStartedAt(undefined)
    }
  }

  return (
    <div className="max-w-screen-2xl mx-auto">
      {/* Hero banner */}
      <div className="gradient-banner px-8 py-6 mb-6">
        <div className="flex items-center gap-3">
          <IconScale />
          <div>
            <h2 className="text-4xl md:text-5xl font-bold">Analyze File</h2>
            <p className="text-textMuted">Upload → Emotions → Bias → Trust Scoring → Fact Check → DAPACE → XAI.</p>
          </div>
        </div>
      </div>

      {/* Split layout for file analysis: large dropzone + steps column */}
      <div className="grid md:grid-cols-2 gap-8">
        {/* Left: Dropzone/form */}
        <form onSubmit={onSubmit} className="glass p-8 min-h-[480px] flex flex-col">
          <div className="border-2 border-dashed border-[hsl(0,84%,60%)]/40 rounded-2xl p-10 text-center flex-1 flex items-center justify-center">
            <div className="w-full">
              <input
                id="file-input"
                type="file"
                accept=".wav,.mp3,.m4a,.flac,.mp4,.avi,.mov,.mkv"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="hidden"
              />
              <label htmlFor="file-input" className="inline-flex items-center justify-center gap-3 glow-ring px-6 py-4 rounded-2xl bg-[hsl(0,84%,60%)]/90 hover:bg-[hsl(0,84%,60%)] text-white font-medium cursor-pointer">
                <svg width="36" height="36" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M12 3v12M7 8l5-5 5 5" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M4 15v3a3 3 0 003 3h10a3 3 0 003-3v-3" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
                </svg>
                <span>{file ? 'Change File' : 'Choose a File'}</span>
              </label>
              {file && (
                <div className="mt-3 text-sm text-textMuted">
                  Selected: <span className="text-white">{file.name}</span>
                </div>
              )}
              <p className="mt-3 text-sm text-textMuted">Supported: WAV, MP3, M4A, FLAC, MP4, AVI, MOV, MKV</p>
            </div>
          </div>
          <label className="mt-6 flex items-center gap-3">
            <input type="checkbox" checked={extractClaims} onChange={(e) => setExtractClaims(e.target.checked)} />
            <span className="text-textMuted">Enable Fact Verification</span>
          </label>
          <label className="mt-2 flex items-center gap-3">
            <input type="checkbox" checked={xaiEnabled} onChange={(e) => setXaiEnabled(e.target.checked)} />
            <span className="text-textMuted">Enable Explainable AI (XAI) {xaiEnabled ? '(Auto Mode)' : '(On-Demand)'}</span>
          </label>

          <div className="mt-4 relative">
            <label className="block text-sm font-medium text-textMuted mb-2">Analysis Domain (DAPACE)</label>
            <CustomDomainDropdown
              value={domain}
              onChange={setDomain}
              options={domainList}
              loading={loadingDomains}
            />
          </div>
          <div className="mt-6 flex justify-end">
            <button type="submit" disabled={!file} className="glow-ring px-8 py-3 rounded-2xl bg-[hsl(0,84%,60%)] text-white font-medium disabled:opacity-50">Start Analysis</button>
          </div>
        </form>

        {/* Right: Vertical steps with icons */}
        <div className="space-y-3">
          <div className="glass p-4 flex items-start gap-3">
            <IconEmotion size={32} />
            <div>
              <h4 className="font-semibold text-sm">Emotion detection</h4>
              <p className="text-textMuted text-xs">Measure tone across segments to understand sentiment.</p>
            </div>
          </div>
          <div className="glass p-4 flex items-start gap-3">
            <IconScale size={32} />
            <div>
              <h4 className="font-semibold text-sm">Bias classification</h4>
              <p className="text-textMuted text-xs">Surface potentially toxic or biased phrasing for safety.</p>
            </div>
          </div>
          <div className="glass p-4 flex items-start gap-3">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M12 2L4 5v6c0 5.5 3.5 10 8 11.5 4.5-1.5 8-6 8-11.5V5l-8-3z" stroke="#FF0033" strokeWidth="2" />
              <path d="M9 12l2 2 4-4" stroke="#FF0033" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <div>
              <h4 className="font-semibold text-sm">Trust Scoring</h4>
              <p className="text-textMuted text-xs">Calculate overall credibility and trust levels instantly.</p>
            </div>
          </div>
          <div className="glass p-4 flex items-start gap-3">
            <IconSearch size={32} />
            <div>
              <h4 className="font-semibold text-sm">Fact verification</h4>
              <p className="text-textMuted text-xs">Extract and validate claims against trusted live sources.</p>
            </div>
          </div>
          <div className="glass p-4 flex items-start gap-3">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z" stroke="#FF0033" strokeWidth="2" strokeOpacity="0.5" />
              <path d="M12 8v4l3 3" stroke="#FF0033" strokeWidth="2" strokeLinecap="round" />
              <path d="M3.6 9h16.8M3.6 15h16.8" stroke="#FF0033" strokeWidth="2" strokeOpacity="0.3" />
            </svg>
            <div>
              <h4 className="font-semibold text-sm">Domain-adaptive analysis</h4>
              <p className="text-textMuted text-xs">Tuned sensitivity based on content type (DAPACE).</p>
            </div>
          </div>
          <div className="glass p-4 flex items-start gap-3">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M9.5 2A2.5 2.5 0 0 1 12 4.5v15a2.5 2.5 0 0 1-5 0v-15A2.5 2.5 0 0 1 9.5 2z" stroke="#FF0033" strokeWidth="2" />
              <path d="M14.5 2A2.5 2.5 0 0 0 12 4.5v15a2.5 2.5 0 0 0 5 0v-15A2.5 2.5 0 0 0 14.5 2z" stroke="#FF0033" strokeWidth="2" />
              <path d="M12 7h.01M12 12h.01M12 17h.01" stroke="#FF0033" strokeWidth="2" strokeLinecap="round" />
            </svg>
            <div>
              <h4 className="font-semibold text-sm">Explainable AI (XAI)</h4>
              <p className="text-textMuted text-xs">Human-readable insights into every detection logic.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function CustomDomainDropdown({ value, onChange, options, loading }: { value: string, onChange: (v: string) => void, options: string[], loading: boolean }) {
  const [isOpen, setIsOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)

  // Close when clicking outside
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
