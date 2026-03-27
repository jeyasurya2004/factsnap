import { useEffect, useRef, useLayoutEffect, useState } from 'react'
import { Routes, Route, NavLink, useLocation, useNavigate } from 'react-router-dom'
import gsap from 'gsap'
import Home from './pages/Home'
import AnalyzeFile from './routes/AnalyzeFile'
import AnalyzeText from './routes/AnalyzeText'
import LiveStream from './routes/LiveStream'
import Results from './routes/Results'
import DashboardHome from './routes/Home'
import { useResultsStore } from './store/useResultsStore'

function Header() {
  const barRef = useRef<HTMLDivElement>(null)
  const { results } = useResultsStore()
  useEffect(() => {
    if (barRef.current) {
      gsap.fromTo(barRef.current, { width: 0 }, { width: '100%', duration: 1.2, ease: 'power3.out' })
    }
  }, [])

  const active = 'text-primary'
  const base = 'text-textMuted hover:text-white transition-colors'

  return (
    <header className="sticky top-0 z-40 bg-black/60 backdrop-blur border-b border-primary/30">
      <div ref={barRef} className="h-0.5 bg-primary" />
      <div className="max-w-screen-2xl mx-auto px-8 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="relative w-8 h-8">
            <div className="absolute inset-0 rounded-full bg-primary shadow-glow" aria-hidden />
            <img
              src="/logo.svg"
              alt="FactSnap‑V logo"
              className="relative w-8 h-8 object-contain"
              onError={(e) => {
                const img = e.currentTarget as HTMLImageElement
                if (!img.dataset.fallback) {
                  img.dataset.fallback = 'png'
                  img.src = '/logo.png'
                } else if (img.dataset.fallback === 'png') {
                  img.dataset.fallback = 'ico'
                  img.src = '/favicon.ico'
                } else {
                  img.style.display = 'none'
                }
              }}
            />
          </div>
          <span className="font-poppins font-semibold text-white text-lg">FactSnap-V</span>
        </div>
        <nav className="flex items-center gap-6 font-poppins">
          <NavLink to="/" className={({ isActive }) => `${base} ${isActive ? active : ''}`}>Home</NavLink>
          <NavLink to="/file" className={({ isActive }) => `${base} ${isActive ? active : ''}`}>Analyze File</NavLink>
          <NavLink to="/text" className={({ isActive }) => `${base} ${isActive ? active : ''}`}>Analyze Text</NavLink>
          <NavLink to="/live" className={({ isActive }) => `${base} ${isActive ? active : ''}`}>Live</NavLink>
          {results && (
            <NavLink to="/results" className={({ isActive }) => `${base} ${isActive ? active : ''} font-medium relative`}>
              Results
              <span className="absolute -top-1 -right-2 w-2 h-2 bg-[hsl(0,84%,60%)] rounded-full shadow-[0_0_8px_hsl(0,84%,60%)] animate-pulse"></span>
            </NavLink>
          )}
        </nav>
      </div>
    </header>
  )
}

function Footer() {
  return (
    <footer className="border-t border-primary/30 mt-16">
      <div className="max-w-screen-2xl mx-auto px-8 py-8 text-center text-textMuted">
        <p>All Rights Reserved . Since 2026 🎗️</p>
      </div>
    </footer>
  )
}

import SplashIntro from './components/SplashIntro'
import GlitterCursor from './components/GlitterCursor'

export default function App() {
  const bgParticlesRef = useRef<HTMLDivElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const { loading, progress, phase, startedAt } = useResultsStore()
  const location = useLocation()
  const navigate = useNavigate()
  const [introShown, setIntroShown] = useState<boolean>(false)
  useLayoutEffect(() => {
    try {
      setIntroShown(sessionStorage.getItem('fs_intro_done') === '1')
    } catch {
      setIntroShown(true)
    }
  }, [])

  useLayoutEffect(() => {
    const nodes = Array.from(bgParticlesRef.current?.querySelectorAll('.bgp') || []) as HTMLElement[]
    nodes.forEach((n, i) => {
      const x = gsap.utils.random(-80, 80)
      const y = gsap.utils.random(-60, 60)
      const d = gsap.utils.random(50, 70)
      gsap.to(n, {
        x, y,
        opacity: gsap.utils.random(0.1, 0.25),
        duration: d,
        yoyo: true,
        repeat: -1,
        ease: 'sine.inOut',
        delay: i * 0.3
      })
    })
  }, [])

  return (
    <div className="relative min-h-screen">
      {/* Global animated gradient + glow + particles (sits above body background) */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-animated" aria-hidden>
        <div className="absolute -top-44 -left-40 w-[72vw] h-[72vw] rounded-full bg-primary opacity-[0.08] blur-[180px]" />
        <div className="absolute -bottom-56 -right-40 w-[60vw] h-[60vw] rounded-full bg-primary opacity-[0.06] blur-[180px]" />
        <div ref={bgParticlesRef} className="absolute inset-0">
          {Array.from({ length: 36 }).map((_, i) => (
            <span key={i} className="bgp absolute w-1.5 h-1.5 rounded-full" style={{
              left: `${(i * 59) % 100}%`,
              top: `${(i * 31) % 100}%`,
              background: '#FF0033', opacity: 0.15,
              willChange: 'transform',
              filter: 'blur(1.5px)'
            }} />
          ))}
        </div>
      </div>

      {/* App content above the animated backdrop */}
      {/* Cinematic splash intro (shows once per tab session) */}
      <SplashIntro contentRef={contentRef} onDone={() => setIntroShown(true)} />
      <GlitterCursor />

      <div ref={contentRef as any} className={`relative z-10 ${introShown ? '' : 'opacity-0'}`}>
        {/* Loading overlay */}
        {loading && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
            <div className="flex flex-col items-center gap-4 w-full max-w-md px-6">
              <div className="w-14 h-14 rounded-full border-4 border-[#FF0033] border-t-transparent animate-spin" />
              <div className="w-full h-2 rounded bg-white/10 overflow-hidden">
                <div className="h-full bg-[#FF0033]" style={{ width: `${Math.max(0, Math.min(100, progress || 0))}%` }} />
              </div>
              <div className="text-sm text-white/90 text-center w-full">
                <span className="font-medium">{phase || 'Processing'}</span>
                {typeof progress === 'number' && (
                  <span>{` · ${Math.round(progress)}%`}</span>
                )}
                {startedAt && (
                  <span>
                    {(() => {
                      const p = Math.max(0.05, Math.min(0.99, (progress || 0) / 100))
                      const elapsed = Date.now() - (startedAt || Date.now())
                      const estTotal = elapsed / p
                      const remaining = Math.max(0, estTotal - elapsed)
                      const mm = Math.floor(remaining / 60000)
                      const ss = Math.floor((remaining % 60000) / 1000)
                      return ` · ~${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')} remaining`
                    })()}
                  </span>
                )}
              </div>
            </div>
          </div>
        )}
        <Header />
        <main className="w-full px-0 py-0">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/file" element={<AnalyzeFile />} />
            <Route path="/upload" element={<AnalyzeFile />} />
            <Route path="/text" element={<AnalyzeText />} />
            <Route path="/live" element={<LiveStream />} />
            <Route path="/home" element={<DashboardHome />} />
            <Route path="/results" element={<Results />} />
          </Routes>
        </main>
        <Footer />
      </div>
    </div>
  )
}
