import React from 'react'

export function IconEmotion({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="12" cy="12" r="9" stroke="#FF0033" strokeWidth="2"/>
      <circle cx="9" cy="10" r="1.5" fill="#FF0033"/>
      <circle cx="15" cy="10" r="1.5" fill="#FF0033"/>
      <path d="M8 14c1.2 1.3 2.8 2 4 2s2.8-.7 4-2" stroke="#FF0033" strokeWidth="2" strokeLinecap="round"/>
    </svg>
  )
}

export function IconScale({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M12 4v16M4 8l4 6 4-6H4zm12 0l4 6 4-6h-8z" stroke="#FF0033" strokeWidth="2" strokeLinejoin="round"/>
    </svg>
  )
}

export function IconSearch({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="11" cy="11" r="7" stroke="#FF0033" strokeWidth="2"/>
      <path d="M20 20l-3-3" stroke="#FF0033" strokeWidth="2" strokeLinecap="round"/>
    </svg>
  )
}

export default function InfoPanel({
  title,
  description,
  bullets,
  icon,
}: {
  title: string
  description: string
  bullets: string[]
  icon: React.ReactNode
}) {
  return (
    <div className="glass p-6 min-h-[420px]">
      <div className="flex items-center gap-3 mb-3">
        {icon}
        <h3 className="text-lg font-semibold">{title}</h3>
      </div>
      <p className="text-textMuted text-sm mb-4">{description}</p>
      <ul className="list-disc pl-5 space-y-2 text-sm text-textMuted">
        {bullets.map((b, i) => (
          <li key={i}>{b}</li>
        ))}
      </ul>
    </div>
  )
}