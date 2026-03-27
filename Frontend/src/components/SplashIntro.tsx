import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'

// SplashIntro — Cinematic FS logo intro with subtle 3D background
// Notes:
// - Tries to use three.js dynamically for floating shapes; falls back to CSS glows if not available.
// - Automatically hides after `durationMs` and calls onDone() to reveal main content.
// - Uses sessionStorage key to only show once per tab session.

export default function SplashIntro({ onDone, durationMs = 3600, contentRef }: { onDone?: () => void; durationMs?: number; contentRef?: React.RefObject<HTMLElement> }) {
  const [show, setShow] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem('fs_intro_done') !== '1'
    } catch {
      return true
    }
  })

  const rootRef = useRef<HTMLDivElement | null>(null)
  const logoRef = useRef<HTMLDivElement | null>(null)
  const reflectRef = useRef<HTMLDivElement | null>(null)
  const threeMountRef = useRef<HTMLDivElement | null>(null)

  useLayoutEffect(() => {
    if (!show) return

    const tl = gsap.timeline({ defaults: { ease: 'power4.out' } })

    // Initial state
    tl.set(logoRef.current, { opacity: 0, scale: 0.9, y: 12 })

    // Fade in
    tl.to(logoRef.current, { opacity: 1, scale: 1, y: 0, duration: 0.9 })

    // Glow pulse loop for ~2s
    tl.to(logoRef.current, { duration: 0.8, filter: 'drop-shadow(0 0 28px rgba(255,0,51,0.9))', yoyo: true, repeat: 2, ease: 'sine.inOut' }, '>-0.1')

    // Subtle reflection pulse
    tl.to(reflectRef.current, { opacity: 0.32, duration: 0.6, yoyo: true, repeat: 1, ease: 'sine.inOut' }, '<')

    // Exit
    tl.to(logoRef.current, { opacity: 0, y: -30, duration: 0.6, ease: 'power3.in' }, `+=${Math.max(0, (durationMs - 2200) / 1000)}`)

    // Reveal app content
    tl.add(() => {
      try { sessionStorage.setItem('fs_intro_done', '1') } catch {}
      setShow(false)
      if (contentRef?.current) {
        gsap.fromTo(contentRef.current, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.8, ease: 'power3.out' })
      }
      onDone?.()
    })

    return () => { tl.kill() }
  }, [show, durationMs, onDone, contentRef])

  useEffect(() => {
    if (!show) return
    let dispose: (() => void) | undefined
    ;(async () => {
      try {
        // Avoid Vite import-analysis for optional dep
        const modName = 'three'
        // @ts-ignore
        const THREE = await import(/* @vite-ignore */ modName)
        const { Scene, PerspectiveCamera, WebGLRenderer, Mesh, MeshStandardMaterial, IcosahedronGeometry, SphereGeometry, BoxGeometry, AmbientLight, DirectionalLight, Group, Color, Fog } = THREE as any
        const mount = threeMountRef.current
        if (!mount) return

        const scene = new Scene()
        scene.background = new Color('#0A0A0A')
        scene.fog = new Fog('#0A0A0A', 10, 55)

        const camera = new PerspectiveCamera(60, mount.clientWidth / mount.clientHeight, 0.1, 100)
        camera.position.set(0, 0, 16)

        const renderer = new WebGLRenderer({ antialias: true, alpha: false })
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
        renderer.setSize(mount.clientWidth, mount.clientHeight)
        mount.appendChild(renderer.domElement)

        const group = new Group()
        scene.add(group)

        const accent = new Color('#7a001b')
        const metal = new MeshStandardMaterial({ color: accent, roughness: 0.35, metalness: 0.85, emissive: '#200005', emissiveIntensity: 0.2 })

        const geos = [
          new IcosahedronGeometry(1.2, 1),
          new SphereGeometry(0.9, 28, 28),
          new BoxGeometry(1, 1, 1),
        ]
        const count = 10
        for (let i = 0; i < count; i++) {
          const mesh = new Mesh(geos[i % geos.length], metal.clone())
          mesh.position.set((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8)
          mesh.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, 0)
          const s = 0.6 + Math.random() * 0.8
          mesh.scale.setScalar(s)
          group.add(mesh)
        }

        const amb = new AmbientLight('#ff0033', 0.2)
        const dir = new DirectionalLight('#ff335c', 0.8)
        dir.position.set(3, 5, 6)
        scene.add(amb, dir)

        let raf = 0
        const animate = () => {
          group.children.forEach((m: any, idx: number) => {
            m.rotation.y += 0.002 + idx * 0.0003
            m.rotation.x += 0.0015 + idx * 0.0002
            m.position.y -= 0.004 + (idx % 3) * 0.0008
            if (m.position.y < -6) m.position.y = 6
          })
          renderer.render(scene, camera)
          raf = requestAnimationFrame(animate)
        }
        animate()

        const onResize = () => {
          if (!mount) return
          camera.aspect = mount.clientWidth / mount.clientHeight
          camera.updateProjectionMatrix()
          renderer.setSize(mount.clientWidth, mount.clientHeight)
        }
        window.addEventListener('resize', onResize)

        dispose = () => {
          cancelAnimationFrame(raf)
          window.removeEventListener('resize', onResize)
          renderer.dispose()
          mount.removeChild(renderer.domElement)
        }
      } catch {
        // three.js unavailable — ignore, CSS background still shows
      }
    })()

    return () => { dispose?.() }
  }, [show])

  if (!show) return null

  return (
    <div ref={rootRef} className="fixed inset-0 z-40 flex items-center justify-center overflow-hidden" style={{ background: '#0A0A0A' }}>
      {/* Deep crimson gradients */}
      <div className="pointer-events-none absolute inset-0" aria-hidden>
        <div className="absolute -top-32 -left-28 w-[70vw] h-[70vw] rounded-full" style={{ background: 'radial-gradient(circle, rgba(255,0,51,0.14), transparent 60%)', filter: 'blur(120px)' }} />
        <div className="absolute -bottom-40 -right-24 w-[60vw] h-[60vw] rounded-full" style={{ background: 'radial-gradient(circle, rgba(255,0,51,0.12), transparent 60%)', filter: 'blur(130px)' }} />
      </div>

      {/* Optional WebGL 3D shapes */}
      <div ref={threeMountRef} className="absolute inset-0" aria-hidden />

      {/* FS metallic logo */}
      <div className="relative flex flex-col items-center">
        <div ref={logoRef} className="relative select-none" style={{
          fontFamily: 'Poppins, Montserrat, sans-serif',
          fontWeight: 800,
          letterSpacing: '0.12em',
          fontSize: 'clamp(48px, 10vw, 160px)',
          color: 'transparent',
          backgroundImage: 'linear-gradient(180deg, #33000b 0%, #5a0014 30%, #8e001f 55%, #b80028 75%, #ff0033 100%)',
          WebkitBackgroundClip: 'text',
          backgroundClip: 'text',
          textShadow: '0 6px 14px rgba(0,0,0,0.45), 0 0 24px rgba(255,0,51,0.45)',
          filter: 'drop-shadow(0 0 14px rgba(255,0,51,0.35))',
        }}>
          FS
        </div>
        {/* reflection */}
        <div ref={reflectRef} className="mt-[-6px]" style={{ transform: 'scaleY(-1)', opacity: 0.18 }}>
          <div style={{
            fontFamily: 'Poppins, Montserrat, sans-serif',
            fontWeight: 800,
            letterSpacing: '0.12em',
            fontSize: 'clamp(48px, 10vw, 160px)',
            color: 'transparent',
            WebkitBackgroundClip: 'text',
            backgroundClip: 'text',
            backgroundImage: 'linear-gradient(180deg, rgba(255,0,51,0.35), rgba(0,0,0,0.0))',
            WebkitMaskImage: 'linear-gradient(180deg, rgba(255,255,255,0.6), rgba(255,255,255,0))',
            maskImage: 'linear-gradient(180deg, rgba(255,255,255,0.6), rgba(255,255,255,0))',
          }}>FS</div>
        </div>
      </div>
    </div>
  )
}
