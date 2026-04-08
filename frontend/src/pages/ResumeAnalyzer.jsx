import { useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import toast from 'react-hot-toast'
import { analyzeResume } from '../api'

function MatchDial({ pct }) {
  const r = 58
  const circ = 2 * Math.PI * r
  const offset = circ - (pct / 100) * circ
  const color = pct >= 70 ? '#10b981' : pct >= 40 ? '#f59e0b' : '#ef4444'

  return (
    <div className="relative flex h-40 w-40 items-center justify-center">
      <svg width="160" height="160" className="-rotate-90">
        <circle cx="80" cy="80" r={r} fill="none" stroke="#e5e7eb" strokeWidth="12" />
        <motion.circle
          cx="80"
          cy="80"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={circ}
          initial={{ strokeDashoffset: circ }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 1.1, ease: 'easeOut' }}
        />
      </svg>
      <div className="absolute text-center">
        <div className="text-4xl font-black tracking-[-0.05em]" style={{ color }}>{pct}%</div>
        <div className="mt-1 text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-400">Match Score</div>
      </div>
    </div>
  )
}

function Tag({ label, tone = 'neutral' }) {
  const styles = {
    positive: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    danger: 'border-red-200 bg-red-50 text-red-700',
    warning: 'border-amber-200 bg-amber-50 text-amber-700',
    neutral: 'border-slate-200 bg-slate-50 text-slate-700',
  }

  return (
    <span className={`inline-flex rounded-full border px-3 py-1.5 text-xs font-medium ${styles[tone]}`}>
      {label}
    </span>
  )
}

function LoadingSkeleton() {
  return (
    <div className="space-y-4 p-6">
      <div className="h-9 w-48 animate-pulse rounded-2xl bg-slate-200" />
      <div className="h-4 w-full animate-pulse rounded-full bg-slate-200" />
      <div className="h-4 w-5/6 animate-pulse rounded-full bg-slate-200" />
      <div className="grid grid-cols-2 gap-4 pt-4">
        {[0, 1, 2, 3].map(item => (
          <div key={item} className="h-24 animate-pulse rounded-3xl bg-slate-100" />
        ))}
      </div>
    </div>
  )
}

function Section({ title, eyebrow, children }) {
  return (
    <div className="rounded-[1.8rem] border border-white/70 bg-white/80 p-5 shadow-sm backdrop-blur">
      <div className="text-[11px] font-bold uppercase tracking-[0.24em] text-slate-400">{eyebrow}</div>
      <h3 className="mt-2 text-lg font-bold text-slate-900">{title}</h3>
      <div className="mt-4 flex flex-wrap gap-2">{children}</div>
    </div>
  )
}

export default function ResumeAnalyzer() {
  const [jd, setJd] = useState('')
  const [file, setFile] = useState(null)
  const [dragging, setDragging] = useState(false)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const fileRef = useRef(null)

  const handleDrop = event => {
    event.preventDefault()
    setDragging(false)
    const dropped = event.dataTransfer.files[0]
    if (dropped?.type === 'application/pdf') setFile(dropped)
    else toast.error('Only PDF files are allowed')
  }

  const handleSubmit = async () => {
    if (!jd.trim()) return toast.error('Please enter a job description')
    if (!file) return toast.error('Please upload your resume PDF')

    setLoading(true)
    setResult(null)
    try {
      const data = await analyzeResume(jd, file)
      setResult(data)
    } catch (error) {
      toast.error(error.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(139,92,246,0.12),_transparent_28%),radial-gradient(circle_at_85%_15%,_rgba(56,189,248,0.14),_transparent_24%),linear-gradient(180deg,_#f8fafc_0%,_#f5f3ff_48%,_#eff6ff_100%)] pt-28 pb-16">
      <div className="mx-auto max-w-7xl px-6">
        <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
          <div className="text-[11px] font-bold uppercase tracking-[0.28em] text-violet-600">Resume Diagnostics</div>
          <h1 className="mt-3 text-4xl font-black tracking-[-0.04em] text-slate-950 md:text-5xl">See your resume the way a hiring manager does.</h1>
          <p className="mt-4 max-w-3xl text-sm leading-7 text-slate-600 md:text-base">
            Paste the target role, upload your resume, and get a clearer picture of your fit, your blind spots, and how to present your experience more strongly.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 gap-8 xl:grid-cols-[0.92fr_1.08fr]">
          <motion.div
            initial={{ opacity: 0, x: -18 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.08 }}
            className="space-y-6"
          >
            <div className="rounded-[2rem] border border-white/70 bg-white/78 p-6 shadow-[0_22px_60px_-34px_rgba(15,23,42,0.35)] backdrop-blur">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-[0.22em] text-slate-400">Input</div>
                  <h2 className="mt-2 text-2xl font-bold text-slate-900">Role + Resume</h2>
                </div>
                <div className="rounded-full bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-700">
                  PDF only
                </div>
              </div>

              <div className="mt-6 space-y-5">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">Job Description</label>
                  <textarea
                    value={jd}
                    onChange={event => setJd(event.target.value)}
                    rows={11}
                    placeholder="Paste the full job description here..."
                    className="w-full rounded-[1.6rem] border border-slate-200 bg-slate-50/90 p-4 text-sm text-slate-700 resize-none focus:outline-none focus:ring-2 focus:ring-violet-300"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">Resume Upload</label>
                  <motion.div
                    animate={{
                      borderColor: dragging ? '#8b5cf6' : '#e2e8f0',
                      backgroundColor: dragging ? '#f5f3ff' : '#f8fafc',
                    }}
                    onDragOver={event => {
                      event.preventDefault()
                      setDragging(true)
                    }}
                    onDragLeave={() => setDragging(false)}
                    onDrop={handleDrop}
                    onClick={() => fileRef.current?.click()}
                    className="cursor-pointer rounded-[1.8rem] border-2 border-dashed p-8 text-center transition-colors"
                  >
                    <input
                      ref={fileRef}
                      type="file"
                      accept=".pdf"
                      className="hidden"
                      onChange={event => setFile(event.target.files[0])}
                    />
                    {file ? (
                      <div>
                        <div className="text-3xl">📄</div>
                        <div className="mt-3 text-sm font-semibold text-violet-700">{file.name}</div>
                        <div className="mt-1 text-xs text-slate-500">Tap to replace this file</div>
                      </div>
                    ) : (
                      <div>
                        <div className="text-4xl">⬆</div>
                        <div className="mt-3 text-sm font-semibold text-slate-700">Drop your PDF here or click to browse</div>
                        <div className="mt-1 text-xs text-slate-500">The analyzer extracts text and compares it against the role.</div>
                      </div>
                    )}
                  </motion.div>
                </div>

                <button
                  onClick={handleSubmit}
                  disabled={loading}
                  className="w-full rounded-[1.4rem] bg-gradient-to-r from-violet-600 via-sky-500 to-teal-500 px-5 py-4 text-sm font-semibold text-white shadow-[0_18px_44px_-24px_rgba(59,130,246,0.7)] disabled:opacity-60"
                >
                  {loading ? 'Analyzing Resume...' : 'Analyze Resume'}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {[
                ['Hiring-style fit', 'See overall match and biggest concern'],
                ['Missing skills', 'Surface what the JD expects but your resume misses'],
                ['Rewrite guidance', 'Refine weak bullets into sharper story points'],
              ].map(([title, copy]) => (
                <div key={title} className="rounded-[1.6rem] border border-white/70 bg-white/70 p-4 shadow-sm backdrop-blur">
                  <div className="text-sm font-bold text-slate-900">{title}</div>
                  <div className="mt-2 text-xs leading-6 text-slate-500">{copy}</div>
                </div>
              ))}
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 18 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.16 }}
            className="min-h-[720px] rounded-[2.2rem] border border-white/70 bg-white/68 shadow-[0_28px_70px_-36px_rgba(15,23,42,0.35)] backdrop-blur"
          >
            <AnimatePresence mode="wait">
              {loading && (
                <motion.div key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <LoadingSkeleton />
                </motion.div>
              )}

              {result && !loading && (
                <motion.div key="result" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6 p-6">
                  <div className="grid grid-cols-1 gap-6 md:grid-cols-[220px_1fr]">
                    <div className="rounded-[1.8rem] bg-[linear-gradient(180deg,_#ffffff,_#f8fafc)] p-5 shadow-sm">
                      <div className="text-[11px] font-bold uppercase tracking-[0.24em] text-slate-400">Overall</div>
                      <div className="mt-3 flex justify-center">
                        <MatchDial pct={result.match_percentage} />
                      </div>
                    </div>

                    <div className="rounded-[1.8rem] border border-violet-100 bg-gradient-to-br from-violet-50 via-white to-sky-50 p-6">
                      <div className="text-[11px] font-bold uppercase tracking-[0.24em] text-violet-500">Verdict</div>
                      <h3 className="mt-2 text-2xl font-bold text-slate-950">Hiring manager summary</h3>
                      <p className="mt-4 text-sm leading-7 text-slate-600">{result.summary}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
                    <Section title="Strengths" eyebrow="What already aligns">
                      {result.strengths?.map((item, index) => <Tag key={`${item}-${index}`} label={item} tone="positive" />)}
                    </Section>
                    <Section title="Critical Gaps" eyebrow="What hurts fit most">
                      {result.critical_gaps?.map((item, index) => <Tag key={`${item}-${index}`} label={item} tone="danger" />)}
                    </Section>
                    <Section title="Partial Gaps" eyebrow="What needs more depth">
                      {result.partial_gaps?.map((item, index) => <Tag key={`${item}-${index}`} label={item} tone="warning" />)}
                    </Section>
                  </div>

                  {result.learning_roadmap?.length > 0 && (
                    <div className="rounded-[1.9rem] border border-sky-100 bg-white/85 p-6 shadow-sm">
                      <div className="text-[11px] font-bold uppercase tracking-[0.24em] text-sky-500">Priority Learning Roadmap</div>
                      <div className="mt-4 grid gap-4">
                        {result.learning_roadmap.map((item, index) => (
                          <motion.div
                            key={`${item.skill}-${index}`}
                            initial={{ opacity: 0, x: -8 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: index * 0.08 }}
                            className="rounded-[1.5rem] border border-sky-100 bg-gradient-to-r from-sky-50 to-white p-4"
                          >
                            <div className="flex items-start gap-4">
                              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-sky-500 text-sm font-black text-white">
                                {item.priority}
                              </div>
                              <div>
                                <div className="text-sm font-bold text-slate-900">{item.skill}</div>
                                <p className="mt-1 text-xs leading-6 text-slate-500">{item.reason}</p>
                                <div className="mt-2 text-xs font-medium text-sky-700">⏱ {item.estimated_time} · {item.resources}</div>
                              </div>
                            </div>
                          </motion.div>
                        ))}
                      </div>
                    </div>
                  )}

                  {result.rewrite_suggestions?.length > 0 && (
                    <div className="rounded-[1.9rem] border border-emerald-100 bg-white/85 p-6 shadow-sm">
                      <div className="text-[11px] font-bold uppercase tracking-[0.24em] text-emerald-500">Resume Rewrite Suggestions</div>
                      <div className="mt-4 space-y-4">
                        {result.rewrite_suggestions.map((item, index) => (
                          <motion.div
                            key={index}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: index * 0.08 }}
                            className="overflow-hidden rounded-[1.5rem] border border-slate-100"
                          >
                            <div className="bg-red-50 px-4 py-3 text-xs text-red-700">
                              <span className="font-semibold">Before:</span> {item.original}
                            </div>
                            <div className="border-t border-emerald-100 bg-emerald-50 px-4 py-3 text-xs text-emerald-700">
                              <span className="font-semibold">After:</span> {item.improved}
                            </div>
                            <div className="border-t border-slate-100 bg-slate-50 px-4 py-3 text-xs italic text-slate-500">
                              {item.reason}
                            </div>
                          </motion.div>
                        ))}
                      </div>
                    </div>
                  )}
                </motion.div>
              )}

              {!loading && !result && (
                <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex h-full min-h-[720px] items-center justify-center p-8">
                  <div className="max-w-md rounded-[2rem] border border-dashed border-slate-200 bg-white/70 px-8 py-12 text-center shadow-sm">
                    <div className="text-5xl">🧾</div>
                    <h3 className="mt-4 text-2xl font-bold text-slate-900">Your report will appear here</h3>
                    <p className="mt-3 text-sm leading-7 text-slate-500">
                      Once you upload a resume and provide a target role, this panel will turn into a hiring-style diagnostic view.
                    </p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </div>
      </div>
    </div>
  )
}
