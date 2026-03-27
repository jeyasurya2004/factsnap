import { useEffect, useRef } from 'react'

export default function GlitterCursor() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const particlesRef = useRef<{ x: number; y: number; life: number }[]>([])
  const rafRef = useRef<number>(0)

  useEffect(() => {
    const canvas = canvasRef.current!
    const ctx = canvas.getContext('2d')!

    const resize = () => {
      canvas.width = window.innerWidth
      canvas.height = window.innerHeight
    }
    resize()
    window.addEventListener('resize', resize)

    const add = (x: number, y: number) => {
      for (let i = 0; i < 8; i++) {
        particlesRef.current.push({ x: x + (Math.random() - 0.5) * 20, y: y + (Math.random() - 0.5) * 20, life: 1 })
      }
    }

    const onMove = (e: MouseEvent) => add(e.clientX, e.clientY)
    window.addEventListener('mousemove', onMove)

    const tick = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      const next: typeof particlesRef.current = []
      for (const p of particlesRef.current) {
        p.life -= 0.02
        if (p.life <= 0) continue
        ctx.beginPath()
        ctx.arc(p.x, p.y, 1.8, 0, Math.PI * 2)
        ctx.fillStyle = `rgba(255,0,51,${Math.max(0, p.life)})`
        ctx.shadowColor = 'rgba(255,0,51,0.8)'
        ctx.shadowBlur = 10
        ctx.fill()
        next.push(p)
      }
      particlesRef.current = next
      rafRef.current = requestAnimationFrame(tick)
    }
    tick()

    return () => {
      cancelAnimationFrame(rafRef.current)
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('resize', resize)
    }
  }, [])

  return <canvas ref={canvasRef} className="pointer-events-none fixed inset-0 z-10" />
}
