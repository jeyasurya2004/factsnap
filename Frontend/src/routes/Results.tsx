import { useEffect, useMemo, useRef, useState } from 'react'
import { useResultsStore } from '@/store/useResultsStore'
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer, BarChart, CartesianGrid, XAxis, YAxis, Bar,
  LineChart, Line, RadialBarChart, RadialBar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar,
  Legend
} from 'recharts'
import gsap from 'gsap'
import { exportCSV, exportJSON } from '@/utils/export'
import TrustDashboard from '@/components/TrustDashboard'
import { fetchSentenceXAI } from '@/api/endpoints'

const DARK_BG = '#0a0a0a'
const DARK_BORDER = '#333'
const TICK = { fill: '#ffffff', fontSize: 12, fontWeight: 500 }
const GRID_STYLE = { stroke: '#444', strokeDasharray: '3 3', strokeOpacity: 0.5 }
const TOOLTIP_STYLE = {
  contentStyle: { backgroundColor: 'rgba(10, 10, 10, 0.95)', borderColor: '#333', borderRadius: '8px', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)' },
  itemStyle: { color: '#e5e7eb' },
  labelStyle: { color: '#ffffff', fontWeight: 600, marginBottom: '0.25rem' }
}

// Color maps for consistent, multi-color donuts and radial charts
const EMOTION_COLOR_MAP: Record<string, string> = {
  joy: '#22c55e',
  love: '#e91e63',
  optimism: '#0ea5e9',
  trust: '#06b6d4',
  anger: '#ef4444',
  fear: '#8b5cf6',
  sadness: '#64748b',
  disgust: '#795548',
  surprise: '#f59e0b',
  anticipation: '#eab308',
  pessimism: '#9ca3af',
  neutral: '#9e9e9e',
}
const BIAS_COLOR_MAP: Record<string, string> = {
  Low: '#22c55e',
  Medium: '#f59e0b',
  High: '#ef4444',
}
const FACT_COLOR_MAP: Record<string, string> = {
  // human-friendly keys
  True: '#22c55e',
  False: '#ef4444',
  Mixed: '#f59e0b',
  'Mixed Partial': '#fbbf24',
  'Mixed False': '#fb923c',
  'Partially True': '#84cc16',
  Unverifiable: '#9ca3af',
  'No Claims': '#e5e7eb',
  'Not Checked': '#eeeeee',
  Error: '#795548',
  'Needs Context': '#a78bfa',
  // uppercase keys used by backend summaries
  TRUE: '#22c55e',
  FALSE: '#ef4444',
  MIXED: '#f59e0b',
  MIXED_PARTIAL: '#fbbf24',
  MIXED_FALSE: '#fb923c',
  PARTIALLY_TRUE: '#84cc16',
  UNVERIFIABLE: '#9ca3af',
  NO_CLAIMS: '#e5e7eb',
  NOT_CHECKED: '#eeeeee',
  ERROR: '#795548',
  NEEDS_CONTEXT: '#a78bfa',
}
const COLOR_FALLBACK = ['#FF0033', '#ff335c', '#ff667f', '#ff99a6', '#ffccd3']

function ChartCard({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (ref.current) {
      gsap.fromTo(ref.current, { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, ease: 'power2.out' })
    }
  }, [])
  return (
    <div ref={ref} className="glass p-4 glow-card">
      <div className="flex items-baseline justify-between mb-2">
        <h3 className="font-semibold">{title}</h3>
        {subtitle && <span className="text-xs text-textMuted">{subtitle}</span>}
      </div>
      <div className="h-64">{children}</div>
    </div>
  )
}

// Simple inline icons (no external deps)
function IconEmotion() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="12" cy="12" r="9" stroke="#FF0033" strokeWidth="2" />
      <circle cx="9" cy="10" r="1.5" fill="#FF0033" />
      <circle cx="15" cy="10" r="1.5" fill="#FF0033" />
      <path d="M8 14c1.2 1.3 2.8 2 4 2s2.8-.7 4-2" stroke="#FF0033" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}
function IconScale() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M12 4v16M4 8l4 6 4-6H4zm12 0l4 6 4-6h-8z" stroke="#FF0033" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  )
}
function IconSearch() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="11" cy="11" r="7" stroke="#FF0033" strokeWidth="2" />
      <path d="M20 20l-3-3" stroke="#FF0033" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

function SentenceItem({ index, text, emo, bia, fac, xai, xaiEnabled }: any) {
  const [explanation, setExplanation] = useState(xai)
  const [loading, setLoading] = useState(false)

  const handleFetchXAI = async () => {
    setLoading(true)
    try {
      const result = await fetchSentenceXAI({ text, emotion: emo, bias: bia, fact: fac })
      setExplanation(result)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const fmt = (n: number, d = 3) => (isFinite(n) ? Number(n).toFixed(d) : '0')
  const claims = fac?.claims_count ?? 0
  const preview = text.length > 80 ? text.slice(0, 80) + '...' : text

  return (
    <details className="rounded-lg border border-primary/30 bg-black/30">
      <summary className="cursor-pointer px-3 py-2 text-sm">
        <span className="text-primary">Sentence {index + 1}:</span> {preview} <span className="text-textMuted">({claims} claims)</span>
      </summary>
      <div className="px-4 pb-3 text-sm text-textMuted space-y-1">
        <div>Emotion: <span className="text-white">{emo?.emotion ?? 'unknown'}</span> ({fmt(emo?.confidence ?? 0, 3)})</div>
        <div>Bias: <span className="text-white">{bia?.bias_level ?? 'Low'}</span> (score {fmt(bia?.bias_score ?? 0, 3)})</div>
        <div>Fact: <span className="text-white">{fac?.overall_status ?? 'Not Checked'}</span> — {fac?.summary ?? 'N/A'}</div>

        {/* XAI Section */}
        <div className="mt-2 pt-2 border-t border-white/10">
          {explanation ? (
            <div className="space-y-1 animate-fadeIn">
              <div className="flex gap-2">
                <span className="font-semibold text-purple-400 min-w-[60px]">XAI:</span>
                <div className="text-gray-300">
                  <span className="text-green-400 font-medium tracking-wide text-xs uppercase mr-2">[Emotion]</span>
                  {explanation.emotion_why}
                </div>
              </div>
              <div className="flex gap-2">
                <span className="min-w-[60px]"></span>
                <div className="text-gray-300">
                  <span className="text-blue-400 font-medium tracking-wide text-xs uppercase mr-2">[Bias]</span>
                  {explanation.bias_why}
                </div>
              </div>
              <div className="flex gap-2">
                <span className="min-w-[60px]"></span>
                <div className="text-gray-300">
                  <span className="text-orange-400 font-medium tracking-wide text-xs uppercase mr-2">[Fact]</span>
                  {explanation.fact_why}
                </div>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <span className="text-gray-500 min-w-[60px]">XAI:</span>
              <button
                onClick={handleFetchXAI}
                disabled={loading}
                className="group relative px-3 py-1.5 text-xs font-medium bg-purple-500/20 text-purple-300 border border-purple-500/50 rounded-md overflow-hidden transition-all duration-300 ease-out hover:bg-purple-500/30 hover:border-purple-400/70 hover:shadow-[0_0_20px_rgba(168,85,247,0.4)] active:shadow-[0_0_10px_rgba(168,85,247,0.3)] disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <span className="relative z-10 tracking-wide">
                  {loading ? 'Generating...' : 'Generate Explanation'}
                </span>
                {/* Animated glow effect on hover */}
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-purple-400/10 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000 ease-out" />
              </button>
              {!loading && <span className="text-xs text-gray-600 italic transition-opacity duration-300 hover:text-gray-500">- Click to see why</span>}
            </div>
          )}
        </div>
      </div>
    </details>
  )
}

export default function Results() {
  const { results } = useResultsStore()

  // helpers
  const fmt = (n: number, d = 3) => (isFinite(n) ? Number(n).toFixed(d) : '0')
  const pct = (n: number) => `${Math.round((n || 0) * 100)}%`

  const emotionDist = useMemo(() => {
    const dist = results?.emotion_analysis?.summary?.emotion_distribution || {}
    const entries = Object.entries(dist) as any[]
    const arr = entries.map(([name, v]: any, i) => {
      const key = String(name).toLowerCase()
      return {
        name,
        count: v.count,
        percentage: v.percentage,
        fill: EMOTION_COLOR_MAP[key] || COLOR_FALLBACK[i % COLOR_FALLBACK.length],
      }
    })
    return arr.sort((a, b) => b.count - a.count)
  }, [results])

  const emotionAvgConfidence = useMemo(() => {
    const rows: Record<string, { sum: number; count: number }> = {}
    const list: any[] = results?.emotion_analysis?.results || []
    for (const r of list) {
      const key = (r.emotion || 'unknown') as string
      if (!rows[key]) rows[key] = { sum: 0, count: 0 }
      rows[key].sum += r.confidence || 0
      rows[key].count += 1
    }
    return Object.entries(rows)
      .map(([name, v], i) => ({ name, value: v.count ? v.sum / v.count : 0, fill: EMOTION_COLOR_MAP[String(name).toLowerCase()] || COLOR_FALLBACK[i % COLOR_FALLBACK.length] }))
      .sort((a, b) => b.value - a.value)
  }, [results])

  const biasDist = useMemo(() => {
    const dist = results?.bias_analysis?.summary?.bias_distribution || {}
    return Object.entries(dist).map(([name, v]: any, i) => ({ name, count: v.count, fill: BIAS_COLOR_MAP[name] || COLOR_FALLBACK[i % COLOR_FALLBACK.length] }))
  }, [results])

  const biasScoresSeries = useMemo(() => {
    const list: any[] = results?.bias_analysis?.results || []
    return list.map((r, idx) => ({ idx: idx + 1, score: r.bias_score ?? 0 }))
  }, [results])

  const biasScoreBuckets = useMemo(() => {
    const list: any[] = results?.bias_analysis?.results || []
    const buckets = [0, 0, 0]
    for (const r of list) {
      const s = r.bias_score || 0
      if (s < 0.33) buckets[0]++
      else if (s < 0.66) buckets[1]++
      else buckets[2]++
    }
    return [
      { name: 'Low (<0.33)', value: buckets[0], fill: BIAS_COLOR_MAP['Low'] },
      { name: 'Med (0.33-0.66)', value: buckets[1], fill: BIAS_COLOR_MAP['Medium'] },
      { name: 'High (>=0.66)', value: buckets[2], fill: BIAS_COLOR_MAP['High'] },
    ]
  }, [results])

  const factSentenceDist = useMemo(() => {
    const summary: any = results?.fact_verification?.summary || {}
    const dist = summary?.verification_distribution || summary?.sentence_status_distribution || {}
    return Object.entries(dist).map(([name, v]: any, i) => ({ name, count: v.count, fill: FACT_COLOR_MAP[name] || COLOR_FALLBACK[i % COLOR_FALLBACK.length] }))
  }, [results])

  const factClaimDist = useMemo(() => {
    const summary: any = results?.fact_verification?.summary || {}
    const dist = summary?.claim_status_distribution || {}
    return Object.entries(dist).map(([name, v]: any, i) => ({ name, count: v.count, fill: FACT_COLOR_MAP[name] || COLOR_FALLBACK[i % COLOR_FALLBACK.length] }))
  }, [results])

  const factKPIs = useMemo(() => {
    const summary: any = results?.fact_verification?.summary || {}
    const total = summary?.total_claims ?? 0
    const coverage = summary?.source_coverage ?? (
      summary?.total_sentences ? (100 * (summary?.sentences_with_claims || 0) / summary.total_sentences) : 0
    )
    return { total, coverage }
  }, [results])

  // KPI calculations similar to the screenshots
  const totalSentences = results?.transcript?.sentence_count ?? 0
  const avgEmotionConf = useMemo(() => {
    const list: any[] = results?.emotion_analysis?.results || []
    if (!list.length) return 0
    return list.reduce((s, r) => s + (r.confidence || 0), 0) / list.length
  }, [results])
  const dominantEmotion = emotionDist[0]?.name || 'N/A'
  const emotionDiversity = new Set((results?.emotion_analysis?.results || []).map((r: any) => r.emotion)).size

  const avgBiasScore = useMemo(() => {
    const list: any[] = results?.bias_analysis?.results || []
    if (!list.length) return 0
    return list.reduce((s, r) => s + (r.bias_score || 0), 0) / list.length
  }, [results])
  const highBiasCount = (results?.bias_analysis?.results || []).filter((r: any) => (r.bias_score || 0) >= 0.66 || (r.bias_level || '').toLowerCase() === 'high').length
  const safetyScore = totalSentences ? Math.max(0, 100 * (1 - highBiasCount / totalSentences)) : 100

  if (!results) {
    return <div className="text-textMuted">No results yet. Run an analysis from Analyze File or Analyze Text.</div>
  }

  return (
    <div className="px-6 md:px-20 py-10 space-y-10">
      <div className="flex items-center justify-between">
        <h2 className="text-4xl md:text-5xl font-bold">Results</h2>
        <div className="flex gap-3">
          <button onClick={() => exportCSV(results)} className="px-4 py-2 rounded-md border border-primary/50 text-white hover:shadow-glow">Export CSV</button>
          <button onClick={() => exportJSON(results)} className="px-4 py-2 rounded-md bg-primary text-white hover:shadow-glow">Export JSON</button>
        </div>
      </div>

      {/* DAPACE Domain Banner */}
      {results?.domain_analysis && (
        <div className="gradient-banner px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-white/10 p-2 rounded-lg">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
              </svg>
            </div>
            <div>
              <h3 className="text-lg font-semibold">Active Domain: <span className="text-white uppercase tracking-wider">{results.domain_analysis.domain.replace('_', ' ')}</span></h3>
              <p className="text-sm text-white/70">
                {results.domain_analysis.is_auto_detected ? '✨ Auto-detected via Cerebras' : '👤 Manually selected'}
                {' • '}
                <span className="italic">Analysis tuned for {results.domain_analysis.domain.replace('_', ' ')} context</span>
              </p>
            </div>
          </div>
          <div className="hidden md:block text-right text-xs text-white/50">
            DAPACE Module Active<br />Policy v1.0
          </div>
        </div>
      )}

      {/* Emotions header */}
      <div className="gradient-banner px-6 py-4">
        <div className="flex items-center gap-2">
          <IconEmotion />
          <h3 className="text-lg md:text-xl font-semibold">Emotion Analysis Dashboard</h3>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="kpi-card p-4 text-center">
          <div className="text-xs text-textMuted">Total Sentences</div>
          <div className="text-2xl font-semibold">{totalSentences}</div>
        </div>
        <div className="kpi-card p-4 text-center">
          <div className="text-xs text-textMuted">Avg Confidence</div>
          <div className="text-2xl font-semibold">{fmt(avgEmotionConf, 3)}</div>
        </div>
        <div className="kpi-card p-4 text-center">
          <div className="text-xs text-textMuted">Dominant Emotion</div>
          <div className="text-2xl font-semibold">{dominantEmotion}</div>
        </div>
        <div className="kpi-card p-4 text-center">
          <div className="text-xs text-textMuted">Emotion Diversity</div>
          <div className="text-2xl font-semibold">{emotionDiversity} types</div>
        </div>
      </div>

      {/* Emotions section */}
      <h3 className="sr-only">Emotions</h3>
      <div className="grid md:grid-cols-3 gap-6">
        <ChartCard title="Distribution (Donut)">
          <ResponsiveContainer>
            <PieChart>
              <Pie data={emotionDist} dataKey="count" nameKey="name" innerRadius={60} outerRadius={90} stroke="#111" strokeWidth={2}>
                {emotionDist.map((e, i) => <Cell key={i} fill={e.fill} />)}
              </Pie>
              <Tooltip {...TOOLTIP_STYLE} />
              <Legend verticalAlign="bottom" height={24} wrapperStyle={{ color: '#ffffff', fontWeight: 500 }} />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Top Emotions (Bar)">
          <ResponsiveContainer>
            <BarChart data={emotionDist}>
              <CartesianGrid {...GRID_STYLE} />
              <XAxis dataKey="name" tick={TICK} stroke="#666" />
              <YAxis tick={TICK} stroke="#666" />
              <Tooltip {...TOOLTIP_STYLE} cursor={{ fill: 'rgba(255,255,255,0.05)' }} />
              <Bar dataKey="count">
                {emotionDist.map((e, i) => <Cell key={i} fill={e.fill} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Avg Confidence by Emotion (Radar)">
          <ResponsiveContainer>
            <RadarChart data={emotionAvgConfidence} outerRadius={80}>
              <PolarGrid stroke="#444" />
              <PolarAngleAxis dataKey="name" tick={TICK} />
              <PolarRadiusAxis tick={TICK} angle={30} domain={[0, 1]} />
              <Radar dataKey="value" stroke="#FF0033" fill="#FF0033" fillOpacity={0.5} />
              <Tooltip {...TOOLTIP_STYLE} />
            </RadarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {/* Bias header */}
      <div className="gradient-banner px-6 py-4 mt-10" style={{ background: 'linear-gradient(90deg,#ff7a18 0%, #ff0033 100%)' }}>
        <div className="flex items-center gap-2">
          <IconScale />
          <h3 className="text-lg md:text-xl font-semibold">Bias Analysis Dashboard</h3>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="kpi-card p-4 text-center">
          <div className="text-xs text-textMuted">Total Sentences</div>
          <div className="text-2xl font-semibold">{totalSentences}</div>
        </div>
        <div className="kpi-card p-4 text-center">
          <div className="text-xs text-textMuted">Avg Bias Score</div>
          <div className="text-2xl font-semibold">{fmt(avgBiasScore, 3)}</div>
        </div>
        <div className="kpi-card p-4 text-center">
          <div className="text-xs text-textMuted">High Bias Sentences</div>
          <div className="text-2xl font-semibold">{highBiasCount}</div>
        </div>
        <div className="kpi-card p-4 text-center">
          <div className="text-xs text-textMuted">Safety Score</div>
          <div className="text-2xl font-semibold">{Math.round(safetyScore)}%</div>
        </div>
      </div>

      <h3 className="sr-only">Bias</h3>
      <div className="grid md:grid-cols-3 gap-6">
        <ChartCard title="Bias Levels (Radial)">
          <ResponsiveContainer>
            <RadialBarChart innerRadius="20%" outerRadius="90%" data={biasDist}>
              <RadialBar background dataKey="count" label={{ position: 'insideStart', fill: '#fff' }}>
                {biasDist.map((e, i) => <Cell key={i} fill={e.fill} />)}
              </RadialBar>
              <Tooltip {...TOOLTIP_STYLE} />
              <Legend verticalAlign="bottom" height={24} wrapperStyle={{ color: '#ffffff', fontWeight: 500 }} />
            </RadialBarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Bias Score by Sentence (Line)">
          <ResponsiveContainer>
            <LineChart data={biasScoresSeries}>
              <CartesianGrid {...GRID_STYLE} />
              <XAxis dataKey="idx" tick={TICK} stroke="#666" />
              <YAxis domain={[0, 1]} tick={TICK} stroke="#666" />
              <Tooltip {...TOOLTIP_STYLE} />
              <Line type="monotone" dataKey="score" stroke="#FF0033" strokeWidth={2} dot={{ r: 3, fill: '#FF0033', strokeWidth: 0 }} activeDot={{ r: 6 }} />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Bias Score Buckets (Bar)">
          <ResponsiveContainer>
            <BarChart data={biasScoreBuckets}>
              <CartesianGrid {...GRID_STYLE} />
              <XAxis dataKey="name" tick={TICK} stroke="#666" />
              <YAxis tick={TICK} stroke="#666" />
              <Tooltip {...TOOLTIP_STYLE} cursor={{ fill: 'rgba(255,255,255,0.05)' }} />
              <Bar dataKey="value">
                {biasScoreBuckets.map((e, i) => (
                  <Cell key={i} fill={e.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {/* Facts header */}
      <div className="gradient-banner px-6 py-4 mt-10" style={{ background: 'linear-gradient(90deg,#9b59b6 0%, #e74c3c 100%)' }}>
        <div className="flex items-center gap-2">
          <IconSearch />
          <h3 className="text-lg md:text-xl font-semibold">Fact Verification</h3>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="kpi-card p-4 text-center">
          <div className="text-xs text-textMuted">Total Claims</div>
          <div className="text-2xl font-semibold">{factKPIs.total}</div>
        </div>
        <div className="kpi-card p-4 text-center">
          <div className="text-xs text-textMuted">Source Coverage</div>
          <div className="text-2xl font-semibold">{Math.round(factKPIs.coverage)}%</div>
        </div>
      </div>
      <div className="grid md:grid-cols-3 gap-6">
        <ChartCard title="Sentence Verification (Donut)">
          <ResponsiveContainer>
            <PieChart>
              <Pie data={factSentenceDist} dataKey="count" nameKey="name" innerRadius={60} outerRadius={90} stroke="#111" strokeWidth={2}>
                {factSentenceDist.map((e, i) => <Cell key={i} fill={e.fill} />)}
              </Pie>
              <Tooltip {...TOOLTIP_STYLE} />
              <Legend verticalAlign="bottom" height={24} wrapperStyle={{ color: '#ffffff', fontWeight: 500 }} />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Claim Results (Bar)">
          <ResponsiveContainer>
            <BarChart data={factClaimDist.length ? factClaimDist : factSentenceDist}>
              <CartesianGrid {...GRID_STYLE} />
              <XAxis dataKey="name" tick={TICK} stroke="#666" />
              <YAxis tick={TICK} stroke="#666" />
              <Tooltip {...TOOLTIP_STYLE} cursor={{ fill: 'rgba(255,255,255,0.05)' }} />
              <Bar dataKey="count">
                {(factClaimDist.length ? factClaimDist : factSentenceDist).map((e, i) => (
                  <Cell key={i} fill={e.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Claims & Coverage" subtitle="KPIs">
          <div className="h-full grid grid-cols-2 gap-4">
            <div className="glass p-4 text-center">
              <div className="text-sm text-textMuted">Total Claims</div>
              <div className="text-2xl font-semibold">{factKPIs.total}</div>
            </div>
            <div className="glass p-4 text-center">
              <div className="text-sm text-textMuted">Source Coverage</div>
              <div className="text-2xl font-semibold">{Math.round(factKPIs.coverage)}%</div>
            </div>
          </div>
        </ChartCard>
      </div>

      {/* Trust & Credibility Dashboard */}
      {results?.trust_analysis && (
        <TrustDashboard trustData={results.trust_analysis} />
      )}

      {/* Individual Sentence Analysis (accordion) */}
      <div className="glass p-6">
        <h3 className="font-semibold mb-4">🔎 Individual Sentence Analysis</h3>
        <div className="space-y-2">
          {(results?.transcript?.sentences || []).map((s: string, i: number) => (
            <SentenceItem
              key={i}
              index={i}
              text={s}
              emo={(results?.emotion_analysis?.results || [])[i]}
              bia={(results?.bias_analysis?.results || [])[i]}
              fac={(results?.fact_verification?.results || [])[i]}
              xai={(results?.xai_analysis || {})[i] || null}
              xaiEnabled={results?.xai_enabled || false}
            />
          ))}
        </div>
      </div>

      {/* Detailed Analysis Results table */}
      <div className="glass p-6">
        <h3 className="font-semibold mb-4">📋 Detailed Analysis Results</h3>
        <div style={{ maxHeight: 360, overflow: 'auto' }}>
          <table className="table-dark">
            <thead>
              <tr>
                <th>sentence_id</th>
                <th>text</th>
                <th>character_count</th>
                <th>word_count</th>
                <th>emotion</th>
                <th>emotion_confidence</th>
                <th>bias_level</th>
                <th>bias_score</th>
                <th>bias_confidence</th>
                <th>fact_status</th>
                <th>fact_confidence</th>
                <th>fact_claims_count</th>
                <th>fact_summary</th>
              </tr>
            </thead>
            <tbody>
              {(results?.transcript?.sentences || []).map((s: string, i: number) => {
                const emo: any = (results?.emotion_analysis?.results || [])[i]
                const bia: any = (results?.bias_analysis?.results || [])[i]
                const fac: any = (results?.fact_verification?.results || [])[i]
                const text = s || ''
                return (
                  <tr key={i}>
                    <td>{i + 1}</td>
                    <td>{text}</td>
                    <td>{text.length}</td>
                    <td>{text.split(/\s+/).filter(Boolean).length}</td>
                    <td>{emo?.emotion ?? 'unknown'}</td>
                    <td>{fmt(emo?.confidence ?? 0, 3)}</td>
                    <td>{bia?.bias_level ?? 'Low'}</td>
                    <td>{fmt(bia?.bias_score ?? 0, 3)}</td>
                    <td>{fmt(bia?.confidence ?? 0, 3)}</td>
                    <td>{fac?.overall_status ?? 'Not Checked'}</td>
                    <td>{fmt(fac?.confidence ?? 0, 3)}</td>
                    <td>{fac?.claims_count ?? 0}</td>
                    <td>{fac?.summary ?? 'N/A'}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Transcript */}
      <div className="glass p-6">
        <h3 className="font-semibold mb-4">📝 Transcript</h3>
        <pre className="whitespace-pre-wrap text-textMuted text-sm">{results?.transcript?.text}</pre>
      </div>
    </div>
  )
}
