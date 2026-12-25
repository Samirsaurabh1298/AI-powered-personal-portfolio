import { useState } from 'react'
import { motion } from 'framer-motion'

type Status = 'met' | 'partial' | 'gap'

interface FitResult {
  role: string
  summary: string
  score: number
  counts: Record<Status, number>
  requirements: { requirement: string; status: Status; evidence: string }[]
}

const STATUS_STYLE: Record<Status, { label: string; color: string }> = {
  met: { label: 'MET', color: '#4ade80' },
  partial: { label: 'PARTIAL', color: '#fbbf24' },
  gap: { label: 'GAP', color: '#f87171' },
}

const SAMPLE_JD =
  'Senior Software Engineer — Full Stack. 5+ years of experience with React and TypeScript on the frontend. Strong backend skills in Node.js or Go. Experience designing and owning REST and GraphQL APIs. Comfortable with PostgreSQL and Redis. Build and maintain CI/CD pipelines. Lead cross-functional projects from design to production. Core Web Vitals and performance optimization experience is a strong plus. Prior experience at a product company with 1M+ users preferred.'

export default function FitAnalyzer() {
  const [jd, setJd] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<FitResult | null>(null)

  async function analyze() {
    setLoading(true)
    setError('')
    setResult(null)
    try {
      const res = await fetch('/api/fit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jd }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || 'Something went wrong. Please try again.')
      setResult(data as FitResult)
    } catch (e: any) {
      setError(e?.message || 'Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <section id="fit" className="px-5 py-16 md:px-12 md:py-28" style={{ background: 'var(--bg2)' }}>
      <div className="section-label">For recruiters</div>
      <motion.h2
        className="section-title"
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-80px' }}
        transition={{ duration: 0.5 }}
      >
        Is Samir a fit for your role?
      </motion.h2>
      <p className="text-[15px] leading-relaxed mb-8" style={{ color: 'var(--muted)', maxWidth: 680 }}>
        Got a role in mind? Paste the job description and see how it lines up with what I've actually built, gaps included.
        The text goes to an AI model to write the answer. I don't keep a copy.
      </p>

      <div style={{ border: '1px solid var(--border)', background: 'var(--bg)', padding: 24 }}>
        <label htmlFor="jd-input" className="block text-[13px] font-semibold mb-2" style={{ color: 'var(--text)' }}>
          Job description
        </label>
        <textarea
          id="jd-input"
          value={jd}
          onChange={e => setJd(e.target.value)}
          maxLength={6000}
          rows={7}
          placeholder="Paste the job description here..."
          style={{
            width: '100%', boxSizing: 'border-box', background: 'var(--bg2)', color: 'var(--text)',
            border: '1px solid var(--border)', padding: 14, fontSize: 14, lineHeight: 1.6, resize: 'vertical',
            fontFamily: 'inherit',
          }}
        />
        <div className="flex flex-wrap items-center gap-3 mt-4">
          <button className="btn-primary" onClick={analyze} disabled={loading || jd.trim().length < 40}
            style={{ opacity: loading || jd.trim().length < 40 ? 0.6 : 1, cursor: loading ? 'wait' : 'pointer' }}>
            {loading ? 'Analyzing…' : 'Analyze fit'}
          </button>
          <button className="btn-secondary" type="button" onClick={() => setJd(SAMPLE_JD)} disabled={loading}>
            Try a sample
          </button>
          <span className="text-[12px]" style={{ color: 'var(--muted)' }}>{jd.length}/6000</span>
        </div>
        <div aria-live="polite">
          {error && <p role="alert" className="mt-4 text-[14px]" style={{ color: 'var(--accent3)' }}>{error}</p>}
        </div>
      </div>

      {result && (
        <motion.div
          className="mt-8 flex flex-col gap-6"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >
          <div className="flex flex-wrap gap-5">
            <div style={{ flex: '1 1 240px', border: '1px solid var(--border)', background: 'var(--bg)', padding: 24 }}>
              <div className="text-[12px] mb-2" style={{ color: 'var(--muted)' }}>
                Match{result.role ? ` for ${result.role}` : ''}
              </div>
              <div className="font-display font-bold" style={{ fontSize: 52, lineHeight: 1, color: 'var(--accent)' }}>
                {result.score}%
              </div>
              <div style={{ height: 6, background: 'var(--border)', marginTop: 12 }}>
                <div style={{ width: `${result.score}%`, height: 6, background: 'var(--accent)' }} />
              </div>
              <div className="text-[13px] mt-3" style={{ color: 'var(--text)' }}>
                {result.counts.met} met · {result.counts.partial} partial · {result.counts.gap} gap
              </div>
            </div>
            <div style={{ flex: '2 1 360px', border: '1px solid var(--border)', background: 'var(--bg)', padding: 24 }}>
              <div className="text-[12px] mb-2" style={{ color: 'var(--muted)' }}>Summary</div>
              <p className="text-[15px] leading-relaxed" style={{ color: 'var(--text)' }}>{result.summary}</p>
            </div>
          </div>

          <ul style={{ border: '1px solid var(--border)', background: 'var(--bg)', listStyle: 'none', margin: 0, padding: '4px 24px' }}>
            {result.requirements.map((r, i) => {
              const s = STATUS_STYLE[r.status]
              return (
                <li key={i} className="flex flex-wrap gap-x-6 gap-y-2 py-4"
                  style={{ borderBottom: i < result.requirements.length - 1 ? '1px solid var(--border)' : 'none' }}>
                  <div style={{ flex: '1 1 220px' }}>
                    <div className="text-[14px] font-semibold mb-2" style={{ color: 'var(--text)' }}>{r.requirement}</div>
                    <span className="text-[11px] font-bold px-2 py-1" style={{ border: `1px solid ${s.color}`, color: s.color, letterSpacing: '0.05em' }}>
                      {s.label}
                    </span>
                  </div>
                  <p className="text-[14px] leading-relaxed" style={{ flex: '2 1 340px', color: 'var(--muted)' }}>{r.evidence}</p>
                </li>
              )
            })}
          </ul>

          <div className="flex flex-wrap gap-3">
            <a href="#ai-chat" className="btn-secondary">Ask me about this role</a>
            <a href="#contact" className="btn-primary">Get in touch</a>
          </div>
          <p className="text-[12px]" style={{ color: 'var(--muted)' }}>
            AI-generated from my profile. Verify details in a conversation.
          </p>
        </motion.div>
      )}
    </section>
  )
}
