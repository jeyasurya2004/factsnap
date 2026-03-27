import { useEffect, useRef, useState } from 'react'
import { analyzeFile, fetchDomains } from '@/api/endpoints'
import { useResultsStore } from '@/store/useResultsStore'
import { useNavigate } from 'react-router-dom'
import { IconEmotion, IconScale, IconSearch } from '@/components/InfoPanel'

export default function LiveStream() {
  const [supported, setSupported] = useState<boolean>(true)
  const [recording, setRecording] = useState<boolean>(false)
  const [error, setError] = useState<string>()
  const [durationSec, setDurationSec] = useState<number>(0)
  const [extractClaims, setExtractClaims] = useState<boolean>(true)
  const [xaiEnabled, setXaiEnabled] = useState(false)
  const [domain, setDomain] = useState<string>('')
  const [domainList, setDomainList] = useState<string[]>([])
  const [loadingDomains, setLoadingDomains] = useState(false)

  const mediaRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<BlobPart[]>([])
  const timerRef = useRef<number | null>(null)
  const streamRef = useRef<MediaStream | null>(null)

  const navigate = useNavigate()
  const { setLoading, setError: setGlobalError, setResults, setProgress, setPhase, setStartedAt } = useResultsStore()

  useEffect(() => {
    if (!('MediaRecorder' in window)) {
      setSupported(false)
    }

    setLoadingDomains(true)
    fetchDomains()
      .then(data => {
        if (data.ok && data.domains) {
          setDomainList(data.domains)
        }
      })
      .catch(err => console.error("Failed to load domains", err))
      .finally(() => setLoadingDomains(false))

    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current)
      mediaRef.current?.stop()
      streamRef.current?.getTracks().forEach(t => t.stop())
    }
  }, [])

  const start = async () => {
    setError(undefined)
    setDurationSec(0)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      streamRef.current = stream
      const options: MediaRecorderOptions = { mimeType: 'audio/webm;codecs=opus' }
      const recorder = new MediaRecorder(stream, options)
      mediaRef.current = recorder
      chunksRef.current = []
      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunksRef.current.push(e.data)
      }
      recorder.start(1000)
      setRecording(true)
      timerRef.current = window.setInterval(() => setDurationSec((s) => s + 1), 1000)
    } catch (e: any) {
      setError(e?.message || 'Failed to access microphone')
    }
  }

  const stop = async () => {
    try {
      mediaRef.current?.stop()
      streamRef.current?.getTracks().forEach(t => t.stop())
      if (timerRef.current) window.clearInterval(timerRef.current)
      setRecording(false)
      const blob = new Blob(chunksRef.current, { type: 'audio/webm' })
      if (blob.size === 0) {
        setError('No audio captured')
        return
      }
      const file = new File([blob], 'live_capture.webm', { type: 'audio/webm' })
      setLoading(true)
      setGlobalError(undefined)
      setPhase('Uploading')
      setProgress(0)
      setStartedAt(Date.now())
      let processingTimer: number | null = null
      const res = await analyzeFile(file, {
        extractClaims,
        xaiEnabled,
        domain: domain || undefined,
        onUploadProgress: (pct) => {
          setProgress(Math.min(40, Math.round((pct / 100) * 40)))
          if (pct >= 100 && !processingTimer) {
            setPhase('Processing')
            processingTimer = window.setInterval(() => {
              const cur = (useResultsStore.getState().progress || 0)
              setProgress(Math.min(90, cur + 1))
            }, 300) as unknown as number
          }
        },
      })
      if (!res.ok) throw new Error(res.error || 'Analysis failed')
      setResults(res.results)
      navigate('/results')
    } catch (e: any) {
      setGlobalError(e?.message || 'Live analysis failed')
      setError(e?.message || 'Live analysis failed')
    } finally {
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
          <IconEmotion />
          <div>
            <h2 className="text-4xl md:text-5xl font-bold">Live Analysis</h2>
            <p className="text-textMuted">Capture microphone audio, then analyze the full buffer with the same pipeline.</p>
          </div>
        </div>
      </div>

      {!supported && <div className="text-red-400 mb-6">Your browser does not support MediaRecorder.</div>}

      <div className="grid md:grid-cols-3 gap-8">
        <div className="md:col-span-2 space-y-6">
          <div className="glass p-8 min-h-[400px] flex flex-col justify-center items-center text-center">
            <div className={`w-24 h-24 rounded-full flex items-center justify-center mb-6 transition-all duration-500 ${recording ? 'bg-primary/20 scale-110 shadow-glow' : 'bg-white/5'}`}>
              <div className={`w-12 h-12 rounded-full transition-all duration-300 ${recording ? 'bg-primary animate-pulse' : 'bg-white/20'}`} />
            </div>
            <h3 className="text-2xl font-bold mb-2">{recording ? 'Recording Desktop/Mic...' : 'Ready to Analyze Live Audio'}</h3>
            <p className="text-textMuted mb-8 max-w-md">Capture microphone audio, then analyze the full buffer with our multi-module intelligence pipeline.</p>

            <div className="flex flex-wrap justify-center gap-4">
              {!recording ? (
                <button onClick={start} disabled={!supported} className="glow-ring px-10 py-4 rounded-2xl bg-primary text-white font-bold text-lg disabled:opacity-50">Start Recording</button>
              ) : (
                <button onClick={stop} className="glow-ring px-10 py-4 rounded-2xl bg-primary text-white font-bold text-lg">Stop & Analyze</button>
              )}
            </div>
            {recording && <p className="mt-4 text-primary font-medium">Capture Duration: {durationSec}s</p>}
            {error && <p className="mt-4 text-red-400">{error}</p>}
          </div>

          <div className="glass p-6">
            <h4 className="font-semibold mb-4 text-textMuted uppercase tracking-wider text-xs">Analysis Configuration</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="space-y-3">
                <label className="flex items-center gap-3">
                  <input type="checkbox" checked={extractClaims} onChange={(e) => setExtractClaims(e.target.checked)} />
                  <span className="text-textMuted">Enable Fact Verification</span>
                </label>
                <label className="flex items-center gap-3">
                  <input type="checkbox" checked={xaiEnabled} onChange={(e) => setXaiEnabled(e.target.checked)} />
                  <span className="text-textMuted">Enable Explainable AI (XAI)</span>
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
          </div>
        </div>

        {/* Sidebar (1/3) */}
        <div className="space-y-4">
          <div className="glass p-5">
            <h4 className="font-semibold mb-2">Recording Tips</h4>
            <ul className="list-disc pl-5 text-textMuted text-sm space-y-1">
              <li>Speak clearly at a normal volume.</li>
              <li>Minimize background noise.</li>
              <li>Pause between sentences for best segmentation.</li>
            </ul>
          </div>
          <div className="glass p-5">
            <h4 className="font-semibold mb-2">What Gets Analyzed</h4>
            <p className="text-textMuted text-sm">Emotion, Bias, and optional Fact verification are applied to the transcript created from your recorded audio.</p>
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
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setIsOpen(false)
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])
  const selectedLabel = value ? value.charAt(0).toUpperCase() + value.slice(1).replace('_', ' ') : "✨ Auto-detect Domain (Recommended)"
  return (
    <div className="relative" ref={rootRef}>
      <button type="button" onClick={() => !loading && setIsOpen(!isOpen)}
        className={`w-full text-left px-4 py-3 rounded-lg border transition-all duration-300 flex items-center justify-between ${isOpen ? 'bg-white/10 border-primary ring-1 ring-primary text-white' : 'bg-white/5 border-white/10 text-white hover:bg-white/10'} ${loading ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}>
        <span className="truncate">{selectedLabel}</span>
        <svg className={`w-5 h-5 text-textMuted transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      <div className={`absolute z-50 mt-2 w-full rounded-lg border border-white/10 bg-[#1a1a1a]/95 backdrop-blur-xl shadow-xl overflow-hidden transition-all duration-300 origin-top ${isOpen ? 'opacity-100 scale-100 translate-y-0' : 'opacity-0 scale-95 -translate-y-2 pointer-events-none'}`}>
        <div className="max-h-60 overflow-y-auto py-1">
          <button type="button" onClick={() => { onChange(""); setIsOpen(false) }} className={`w-full text-left px-4 py-2.5 text-sm transition-colors flex items-center gap-2 ${value === "" ? 'bg-primary/20 text-primary' : 'text-gray-300 hover:bg-white/10 hover:text-white'}`}>
            <span>✨</span> Auto-detect Domain
          </button>
          <div className="h-px bg-white/10 my-1 mx-2" />
          {options.map(opt => (
            <button key={opt} type="button" onClick={() => { onChange(opt); setIsOpen(false) }} className={`w-full text-left px-4 py-2.5 text-sm transition-colors ${value === opt ? 'bg-primary/20 text-primary' : 'text-gray-300 hover:bg-white/10 hover:text-white'}`}>
              {opt.charAt(0).toUpperCase() + opt.slice(1).replace('_', ' ')}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

