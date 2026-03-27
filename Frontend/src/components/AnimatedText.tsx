import React, { useLayoutEffect, useMemo, useRef } from 'react'
import gsap from 'gsap'

type Props = {
  text?: string
  tagline?: string
  compact?: boolean // if true, render without section min-height and background
}

export default function AnimatedText({
  text = 'FactSnap-V',
  tagline = 'AI-Powered Audio & Video Intelligence',
  compact = false,
}: Props) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const wordRef = useRef<HTMLDivElement | null>(null)
  const bgRef = useRef<HTMLDivElement | null>(null)
  const taglineRef = useRef<HTMLDivElement | null>(null)

  const chars = useMemo(() => text.split(''), [text])

  useLayoutEffect(() => {
    const ctx = gsap.context((self) => {
      const el = wordRef.current
      if (!el) return

      // background pulse
      if (!compact && bgRef.current) {
        gsap.fromTo(
          bgRef.current,
          { scale: 0.92, opacity: 0.12 },
          { scale: 1.08, opacity: 0.18, duration: 3.2, ease: 'sine.inOut', yoyo: true, repeat: -1 }
        )
      }

      const originalHTML = el.innerHTML
      let splitInst: any = null
      const cleanupFns: Array<() => void> = []

      const runAnimations = (letters: HTMLElement[]) => {
        if (!letters || !letters.length) return
        const tl = gsap.timeline({ defaults: { ease: 'back.out(1.7)' } })
        tl.fromTo(
          letters,
          {
            opacity: 0,
            y: 60,
            scale: 0.92,
            rotate: () => gsap.utils.random(-2, 2),
            filter: 'drop-shadow(0 0 0px rgba(255,0,51,0))',
          },
          {
            opacity: 1,
            y: 0,
            scale: 1,
            duration: 1,
            stagger: 0.06,
            filter: 'drop-shadow(0 0 16px rgba(255,0,51,0.65))',
          }
        )

        if (taglineRef.current) {
          tl.from(taglineRef.current, { opacity: 0, y: 18, duration: 0.8 }, '-=0.35')
        }

        gsap.to(letters, {
          duration: 1.6,
          filter: 'drop-shadow(0 0 22px rgba(255,0,51,0.9))',
          yoyo: true,
          repeat: -1,
          ease: 'sine.inOut',
          stagger: { each: 0.05, from: 'edges', yoyo: true },
        })

        gsap.to(letters, {
          y: 4,
          duration: 1.6,
          yoyo: true,
          repeat: -1,
          ease: 'sine.inOut',
          stagger: { each: 0.06, from: 'center' },
        })
        gsap.to(letters, {
          rotate: (i: number) => (i % 2 ? 0.6 : -0.6),
          duration: 2.4,
          yoyo: true,
          repeat: -1,
          ease: 'sine.inOut',
          transformOrigin: '50% 80%'
        })

        const enter = () => gsap.to(el, { y: -4, rotate: 0.4, duration: 0.18, ease: 'power2.out' })
        const leave = () => gsap.to(el, { y: 0, rotate: 0, duration: 0.4, ease: 'power3.out' })
        el.addEventListener('mouseenter', enter)
        el.addEventListener('mouseleave', leave)
        cleanupFns.push(() => {
          el.removeEventListener('mouseenter', enter)
          el.removeEventListener('mouseleave', leave)
        })
      }

      const trySplit = async () => {
        try {
          // wait for fonts to settle (prevents SplitText warning)
          // @ts-ignore
          if (document?.fonts?.ready) await (document as any).fonts.ready
          const mod: any = await import('gsap/SplitText')
          const SplitText = mod.SplitText || mod.default
          if (SplitText) {
            gsap.registerPlugin(SplitText)
            el.textContent = text
            const inst = new SplitText(el, {
              type: 'words,chars',
              charsClass: 'char',
              wordsClass: 'word',
            })
            splitInst = inst
            const letters = Array.from(inst.chars || []) as HTMLElement[]
            runAnimations(letters)
            return
          }
        } catch (e) {
          // fall back
        }
        // Fallback manual split
        el.innerHTML = text
          .split('')
          .map((ch) => `<span class=\"char inline-block will-change-transform\">${ch === ' ' ? '&nbsp;' : ch}</span>`)
          .join('')
        const letters = Array.from(el.querySelectorAll('.char')) as HTMLElement[]
        runAnimations(letters)
      }

      trySplit()

      // cleanup
      self.add(() => {
        cleanupFns.forEach((fn) => fn())
        if (splitInst && (splitInst as any).revert) {
          (splitInst as any).revert()
        } else {
          el.innerHTML = originalHTML
        }
      })
    }, containerRef)

    return () => ctx.revert()
  }, [text, compact])

  const Wrapper: React.ElementType = compact ? 'div' : 'section'

  return (
    <Wrapper
      ref={containerRef as any}
      className={`${compact ? '' : 'relative w-full min-h-[50vh] overflow-hidden'} flex items-center justify-center`}
      style={compact ? undefined : { background: '#0A0A0A' }}
    >
      {!compact && (
        <div
          ref={bgRef}
          aria-hidden
          className="absolute inset-0 -z-10"
          style={{
            background:
              'radial-gradient(circle at center, rgba(255,0,51,0.15), transparent 60%)',
          }}
        />
      )}

      <div className="relative text-center select-none px-6">
        <div
          ref={wordRef}
          className="font-poppins font-extrabold uppercase tracking-[0.08em] text-white whitespace-nowrap"
          style={{
            fontSize: 'clamp(40px, 8.2vw, 120px)',
            lineHeight: 1.05,
            textShadow: '0 0 20px rgba(255,0,51,0.8), 0 0 40px rgba(255,0,51,0.35)',
          }}
>
          <span className="inline-block" style={{ color: '#FFFFFF' }}>{text}</span>
        </div>
        <div ref={taglineRef} className="mt-3 md:mt-4 text-base md:text-lg text-[#B3B3B3]">
          {tagline}
        </div>
      </div>
    </Wrapper>
  )
}
