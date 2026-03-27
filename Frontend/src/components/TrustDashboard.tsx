import React, { useEffect, useRef } from 'react';
import {
    PieChart, Pie, Cell, Tooltip, ResponsiveContainer, BarChart, CartesianGrid, XAxis, YAxis, Bar,
    RadialBarChart, RadialBar, Legend, PolarAngleAxis
} from 'recharts';
import gsap from 'gsap';

const DARK_BG = '#111';
const DARK_BORDER = '#333';
const TICK = { fill: '#B3B3B3', fontSize: 12 };

interface TrustDashboardProps {
    trustData: {
        trust_score: number;
        trust_label: string;
        components: {
            fact_evidence: {
                score: number;
                weight: number;
                contribution: number;
                details: any;
            };
            bias_neutrality: {
                score: number;
                weight: number;
                contribution: number;
                details: any;
            };
            emotion_stability: {
                score: number;
                weight: number;
                contribution: number;
                details: any;
            };
        };
        formula: string;
    };
}

// Reusing ChartCard pattern from Results.tsx for consistency
function ChartCard({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
    const ref = useRef<HTMLDivElement>(null);
    useEffect(() => {
        if (ref.current) {
            gsap.fromTo(ref.current, { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, ease: 'power2.out' });
        }
    }, []);
    return (
        <div ref={ref} className="glass p-4 glow-card">
            <div className="flex items-baseline justify-between mb-2">
                <h3 className="font-semibold">{title}</h3>
                {subtitle && <span className="text-xs text-textMuted">{subtitle}</span>}
            </div>
            <div className="h-64">{children}</div>
        </div>
    );
}

function IconShield() {
    return (
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    );
}

const TrustDashboard: React.FC<TrustDashboardProps> = ({ trustData }) => {
    if (!trustData) return null;

    const { trust_score, trust_label, components, formula } = trustData;

    // Color logic
    const getColor = (score: number) => {
        if (score >= 80) return '#22c55e'; // Green
        if (score >= 60) return '#eab308'; // Yellow
        return '#ef4444'; // Red
    };

    const trustColor = getColor(trust_score);

    // Prepare data for Gauge (RadialBar)
    const gaugeData = [
        { name: 'Trust', value: trust_score, fill: trustColor }
    ];

    // Prepare data for Breakdown (Bar Chart)
    const breakdownData = [
        {
            name: 'Fact Evidence',
            value: components.fact_evidence.contribution,
            fill: '#22c55e', // Green
            fullMark: 50
        },
        {
            name: 'Bias Neutrality',
            value: components.bias_neutrality.contribution,
            fill: '#3b82f6', // Blue
            fullMark: 30
        },
        {
            name: 'Emotion Stability',
            value: components.emotion_stability.contribution,
            fill: '#a855f7', // Purple
            fullMark: 20
        }
    ];

    // Evidence Quality Level
    const evidenceLevel = components.fact_evidence.score >= 0.7 ? 'High' : components.fact_evidence.score >= 0.4 ? 'Medium' : 'Low';

    return (
        <div className="mt-10">
            {/* Header - Matching Gradient Banner Style */}
            <div className="gradient-banner px-6 py-4" style={{ background: 'linear-gradient(90deg, #10b981 0%, #3b82f6 100%)' }}>
                <div className="flex items-center gap-2">
                    <IconShield />
                    <div>
                        <h3 className="text-lg md:text-xl font-semibold">Trust & Credibility Dashboard</h3>
                        <p className="text-xs text-white/80 hidden md:block">
                            Overall reliability derived from factual evidence, bias neutrality, and emotional stability
                        </p>
                    </div>
                </div>
            </div>

            {/* KPI Cards Grid */}
            <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="kpi-card p-4 text-center">
                    <div className="text-xs text-textMuted">Trust Score</div>
                    <div className="text-2xl font-semibold" style={{ color: trustColor }}>
                        {trust_score.toFixed(1)}%
                    </div>
                </div>
                <div className="kpi-card p-4 text-center">
                    <div className="text-xs text-textMuted">Reliability Status</div>
                    <div className="text-2xl font-semibold">{trust_label}</div>
                </div>
                <div className="kpi-card p-4 text-center">
                    <div className="text-xs text-textMuted">Evidence Quality</div>
                    <div className="text-2xl font-semibold">{evidenceLevel}</div>
                </div>
                <div className="kpi-card p-4 text-center">
                    <div className="text-xs text-textMuted">Bias Impact</div>
                    <div className="text-2xl font-semibold">
                        {(100 - components.bias_neutrality.score * 100).toFixed(1)}%
                    </div>
                </div>
            </div>

            {/* Charts Grid */}
            <div className="grid md:grid-cols-3 gap-6 mt-6">

                {/* 1. Trust Gauge */}
                <ChartCard title="Overall Trust Score (Gauge)">
                    <div className="relative h-full">
                        <ResponsiveContainer>
                            <RadialBarChart
                                innerRadius="70%"
                                outerRadius="100%"
                                barSize={20}
                                data={gaugeData}
                                startAngle={180}
                                endAngle={0}
                            >
                                <PolarAngleAxis type="number" domain={[0, 100]} angleAxisId={0} tick={false} />
                                <RadialBar background dataKey="value" cornerRadius={10} />
                                <Tooltip
                                    contentStyle={{ background: DARK_BG, border: `1px solid ${DARK_BORDER}`, color: '#fff' }}
                                    cursor={false}
                                />
                            </RadialBarChart>
                        </ResponsiveContainer>
                        <div className="absolute inset-0 flex flex-col items-center justify-center pt-8">
                            <div className="text-3xl font-bold" style={{ color: trustColor }}>
                                {trust_score.toFixed(0)}%
                            </div>
                            <div className="text-xs text-textMuted">{trust_label}</div>
                        </div>
                    </div>
                </ChartCard>

                {/* 2. Component Breakdown Bar Chart */}
                <ChartCard title="Score Breakdown" subtitle="Weighted Contributions">
                    <ResponsiveContainer>
                        <BarChart data={breakdownData} layout="vertical" margin={{ left: 20 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke={DARK_BORDER} horizontal={true} vertical={false} />
                            <XAxis type="number" domain={[0, 50]} hide />
                            <YAxis
                                type="category"
                                dataKey="name"
                                tick={{ fill: '#B3B3B3', fontSize: 11 }}
                                width={100}
                                stroke="#B3B3B3"
                            />
                            <Tooltip
                                contentStyle={{ background: DARK_BG, border: `1px solid ${DARK_BORDER}`, color: '#fff' }}
                                cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                            />
                            <Bar dataKey="value" layout="vertical" radius={[0, 4, 4, 0]}>
                                {breakdownData.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={entry.fill} />
                                ))}
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                </ChartCard>

                {/* 3. Formula / Explainability Card */}
                <div className="glass p-4 glow-card flex flex-col justify-center">
                    <h3 className="font-semibold mb-4 flex items-center gap-2">
                        ℹ️ How It's Calculated
                    </h3>
                    <div className="space-y-4">
                        <div className="bg-black/30 p-3 rounded-lg border border-white/10">
                            <div className="text-xs text-textMuted mb-1">Formula</div>
                            <code className="text-sm text-green-400 font-mono block">
                                {formula}
                            </code>
                        </div>

                        <div className="space-y-2 text-sm text-gray-400">
                            <div className="flex justify-between">
                                <span>Fact Evidence</span>
                                <span className="text-white">50% weight</span>
                            </div>
                            <div className="flex justify-between">
                                <span>Bias Neutrality</span>
                                <span className="text-white">30% weight</span>
                            </div>
                            <div className="flex justify-between">
                                <span>Emotion Stability</span>
                                <span className="text-white">20% weight</span>
                            </div>
                        </div>
                    </div>
                </div>

            </div>
        </div>
    );
};

export default TrustDashboard;
