import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import gsap from 'gsap'
import { IconEmotion, IconScale, IconSearch } from '@/components/InfoPanel'

export default function Home() {
  const rootRef = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo('.hero-headline', { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 1.1, ease: 'power3.out' })
      gsap.fromTo('.hero-sub', { y: 20, opacity: 0 }, { y: 0, opacity: 0.9, duration: 1.2, delay: 0.2 })
      gsap.fromTo('.hero-cta', { scale: 0.95, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.8, delay: 0.35, stagger: 0.05 })
      gsap.fromTo('.feature-card', { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, delay: 0.3, stagger: 0.05 })
    }, rootRef)
    return () => ctx.revert()
  }, [])

  return (
    <div ref={rootRef} className="space-y-16">
      {/* Hero like Warp: gradient banner, bold headline, dual CTAs */}
      <section className="gradient-banner px-8 py-12 rounded-xl">
        <div className="max-w-screen-2xl mx-auto grid md:grid-cols-2 gap-10 items-center">
          <div>
            <h1 className="hero-headline text-5xl md:text-6xl font-bold tracking-tight">FactSnap‑V</h1>
            <p className="hero-sub mt-4 text-textMuted text-lg">Cinematic AI for speech and text: analyze emotions, detect bias, and verify facts — fast.</p>
            <div className="mt-8 flex flex-wrap gap-4">
              <button className="hero-cta px-7 py-3 rounded-lg bg-primary text-white shadow-glow" onClick={() => navigate('/file')}>Analyze a File</button>
              <button className="hero-cta px-7 py-3 rounded-lg border border-primary/50 text-white hover:shadow-glow" onClick={() => navigate('/text')}>Analyze Text</button>
              <button className="hero-cta px-7 py-3 rounded-lg border border-primary/50 text-white hover:shadow-glow" onClick={() => navigate('/live')}>Go Live</button>
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <span className="inline-flex items-center gap-2 text-sm text-textMuted bg-black/30 border border-primary/40 px-3 py-1.5 rounded-full"><IconEmotion size={18}/> Emotions</span>
              <span className="inline-flex items-center gap-2 text-sm text-textMuted bg-black/30 border border-primary/40 px-3 py-1.5 rounded-full"><IconScale size={18}/> Bias</span>
              <span className="inline-flex items-center gap-2 text-sm text-textMuted bg-black/30 border border-primary/40 px-3 py-1.5 rounded-full"><IconSearch size={18}/> Facts</span>
            </div>
          </div>
          {/* Terminal-style preview */}
          <div className="glass p-6 rounded-xl">
            <div className="text-xs text-textMuted mb-2">Terminal preview</div>
            <div className="bg-black/50 rounded-lg p-4 font-mono text-sm leading-7">
              <div className="text-primary">$ python Backend/flask_backend.py --port 8000</div>
              <div className="text-textMuted">✓ models loaded — whisper small | emotion | bias | fact</div>
              <div className="mt-3 text-primary">$ npm run dev</div>
              <div className="text-textMuted">→ Vite dev server ready on http://localhost:5173</div>
              <div className="mt-3 text-primary">$ curl -F file=@speech.mp3 http://127.0.0.1:8000/analyze-file</div>
              <div className="text-textMuted">→ results: emotions, bias scores, fact claims</div>
            </div>
          </div>
        </div>
      </section>

      {/* Feature grid like Warp: compact, punchy cards */}
      <section className="max-w-screen-2xl mx-auto">
        <div className="grid md:grid-cols-3 gap-6">
          <div className="feature-card glass p-6 rounded-xl">
            <div className="flex items-center gap-3 mb-3"><IconEmotion /><h3 className="font-semibold">Emotion Intelligence</h3></div>
            <p className="text-textMuted text-sm">Identify tone across joy, anger, fear, sadness, and more — with confidence scores.</p>
          </div>
          <div className="feature-card glass p-6 rounded-xl">
            <div className="flex items-center gap-3 mb-3"><IconScale /><h3 className="font-semibold">Bias & Safety</h3></div>
            <p className="text-textMuted text-sm">Spot potentially toxic or biased phrasing. Keep your content safe and inclusive.</p>
          </div>
          <div className="feature-card glass p-6 rounded-xl">
            <div className="flex items-center gap-3 mb-3"><IconSearch /><h3 className="font-semibold">Fact Assurance</h3></div>
            <p className="text-textMuted text-sm">Extract verifiable claims and check against trusted sources using LangGraph + Gemini.</p>
          </div>
        </div>
      </section>

      {/* Steps section */}
      <section className="max-w-screen-2xl mx-auto">
        <div className="grid md:grid-cols-4 gap-6">
          {[
            ['Upload', 'Audio/Video or Text'],
            ['Transcribe', 'OpenAI Whisper'],
            ['Analyze', 'Emotions + Bias'],
            ['Verify', 'Optional Facts'],
          ].map(([title, sub], i) => (
            <div key={i} className="feature-card glass p-5 rounded-xl text-center">
              <div className="text-2xl font-bold">{i+1}</div>
              <div className="mt-2 font-semibold">{title}</div>
              <div className="text-textMuted text-sm">{sub}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Final CTA strip */}
      <section className="gradient-banner px-8 py-8 rounded-xl">
        <div className="max-w-screen-2xl mx-auto flex flex-col md:flex-row items-center gap-4 justify-between">
          <div>
            <h3 className="text-2xl md:text-3xl font-semibold">Ready to analyze?</h3>
            <p className="text-textMuted">Start with a file, paste text, or go live — your call.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button className="px-6 py-3 rounded-lg bg-primary text-white" onClick={() => navigate('/file')}>Analyze a File</button>
            <button className="px-6 py-3 rounded-lg border border-primary/50 text-white" onClick={() => navigate('/text')}>Analyze Text</button>
            <button className="px-6 py-3 rounded-lg border border-primary/50 text-white" onClick={() => navigate('/live')}>Go Live</button>
          </div>
        </div>
      </section>
    </div>
  )
}
