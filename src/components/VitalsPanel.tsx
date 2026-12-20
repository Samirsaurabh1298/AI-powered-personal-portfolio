import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'

type Rating = 'good' | 'needs-improvement' | 'poor'
interface Vitals { lcp: number | null; cls: number; inp: number | null }

// Thresholds from web.dev/vitals
const THRESHOLDS = {
  lcp: [2500, 4000],
  cls: [0.1, 0.25],
  inp: [200, 500],
} as const

function rate(metric: keyof typeof THRESHOLDS, v: number | null): Rating | null {
  if (v === null) return null
  const [good, poor] = THRESHOLDS[metric]
  return v <= good ? 'good' : v <= poor ? 'needs-improvement' : 'poor'
}

const RATING_COLOR: Record<Rating, string> = {
  good: '#4ade80',
  'needs-improvement': '#fbbf24',
  poor: '#f87171',
}
const RATING_LABEL: Record<Rating, string> = {
  good: 'Good',
  'needs-improvement': 'Needs improvement',
  poor: 'Poor',
}

export default function VitalsPanel() {
  const [v, setV] = useState<Vitals>({ lcp: null, cls: 0, inp: null })
  const [supported, setSupported] = useState(true)

  useEffect(() => {
    if (typeof PerformanceObserver === 'undefined') { setSupported(false); return }
    const observers: PerformanceObserver[] = []
    const observe = (type: string, cb: (entries: PerformanceEntryList) => void, extra: object = {}) => {
      try {
        const po = new PerformanceObserver(list => cb(list.getEntries()))
        po.observe({ type, buffered: true, ...extra } as PerformanceObserverInit)
        observers.push(po)
      } catch { /* entry type not supported in this browser */ }
    }

    observe('largest-contentful-paint', entries => {
      const last = entries[entries.length - 1]
      if (last) setV(p => ({ ...p, lcp: last.startTime }))
    })

    // CLS: sum of layout shifts without recent input, grouped in session windows (max window wins)
    let sessionValue = 0, sessionEntries: any[] = [], maxSession = 0
    observe('layout-shift', entries => {
      for (const e of entries as any[]) {
        if (e.hadRecentInput) continue
        const first = sessionEntries[0], last = sessionEntries[sessionEntries.length - 1]
        if (sessionEntries.length && e.startTime - last.startTime < 1000 && e.startTime - first.startTime < 5000) {
          sessionValue += e.value; sessionEntries.push(e)
        } else {
          sessionValue = e.value; sessionEntries = [e]
        }
        maxSession = Math.max(maxSession, sessionValue)
      }
      setV(p => ({ ...p, cls: maxSession }))
    })

    // INP approximation: worst interaction latency seen so far (needs a real interaction)
    let worst = 0
    observe('event', entries => {
      for (const e of entries as any[]) {
        if (e.interactionId) worst = Math.max(worst, e.duration)
      }
      if (worst) setV(p => ({ ...p, inp: worst }))
    }, { durationThreshold: 40 })

    return () => observers.forEach(o => o.disconnect())
  }, [])

  const cards = [
    { key: 'lcp' as const, name: 'LCP', desc: 'Largest Contentful Paint', value: v.lcp, text: v.lcp === null ? 'measuring…' : `${(v.lcp / 1000).toFixed(2)}s` },
    { key: 'cls' as const, name: 'CLS', desc: 'Cumulative Layout Shift', value: v.cls, text: v.cls.toFixed(3) },
    { key: 'inp' as const, name: 'INP', desc: 'Interaction latency', value: v.inp, text: v.inp === null ? 'click anywhere to measure' : `${Math.round(v.inp)}ms` },
  ]

  return (
    <section id="vitals" className="px-5 py-16 md:px-12 md:py-24" style={{ background: 'var(--bg)' }}>
      <div className="section-label">Don't take my word for it</div>
      <motion.h2
        className="section-title"
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-80px' }}
        transition={{ duration: 0.5 }}
      >
        This page, measured live
      </motion.h2>
      <p className="text-[15px] leading-relaxed mb-8" style={{ color: 'var(--muted)', maxWidth: 680 }}>
        These are Core Web Vitals measured in <strong>your</strong> browser, on <strong>your</strong> connection, right now.
        Nothing is sent anywhere. Numbers vary with device and network.
      </p>

      {!supported ? (
        <p className="text-[14px]" style={{ color: 'var(--muted)' }}>Your browser does not expose performance metrics.</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5" role="list">
          {cards.map(c => {
            const r = rate(c.key, c.value)
            return (
              <div key={c.key} role="listitem" style={{ border: '1px solid var(--border)', background: 'var(--bg2)', padding: 24 }}>
                <div className="text-[12px]" style={{ color: 'var(--muted)' }}>{c.desc}</div>
                <div className="font-display font-bold mt-1" style={{ fontSize: c.value === null ? 20 : 40, lineHeight: 1.2, color: r ? RATING_COLOR[r] : 'var(--text)' }}>
                  {c.text}
                </div>
                <div className="text-[12px] font-bold mt-2" style={{ color: r ? RATING_COLOR[r] : 'var(--muted)', letterSpacing: '0.05em' }}>
                  {c.name}{r ? ` · ${RATING_LABEL[r]}` : ''}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}
