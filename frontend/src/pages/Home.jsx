import { Suspense } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import GlobeCanvas from '../components/GlobeCanvas'

const metrics = [
  { value: '4', label: 'AI copilots for prep', note: 'Analyze, test, practice, improve' },
  { value: '20', label: 'JD-specific quiz questions', note: 'Generated around the actual role' },
  { value: '1', label: 'continuous journey', note: 'From resume gap to learning roadmap' },
]

const insightPills = [
  'Resume misses role-critical signals',
  'Interview answers sound generic',
  'Skill gaps are hard to prioritize',
]

const features = [
  {
    kicker: '01',
    title: 'Resume Analyzer',
    desc: 'Turn a resume and job description into a hiring-style gap review with strengths, missing skills, and targeted rewrite suggestions.',
    path: '/analyzer',
    palette: 'from-[#fff1e6] via-[#fff7ed] to-[#fde68a]',
  },
  {
    kicker: '02',
    title: 'Skill Quiz',
    desc: 'Generate role-aware questions that test practical judgment, technical depth, and weak spots instead of generic trivia.',
    path: '/quiz',
    palette: 'from-[#e0f2fe] via-[#eff6ff] to-[#dbeafe]',
  },
  {
    kicker: '03',
    title: 'Voice Interview',
    desc: 'Practice a natural spoken interview flow where the interviewer responds to what you actually say, not just a fixed script.',
    path: '/interview',
    palette: 'from-[#dcfce7] via-[#ecfdf5] to-[#a7f3d0]',
  },
  {
    kicker: '04',
    title: 'Learning Path',
    desc: 'Translate all that signal into a realistic week-by-week roadmap that tells you what to learn next and why it matters.',
    path: '/learning-path',
    palette: 'from-[#fef3c7] via-[#fffbeb] to-[#fde68a]',
  },
]

const journey = [
  {
    step: 'Decode the role',
    body: 'Paste the job description and let the app extract what the role is really asking for.',
  },
  {
    step: 'Pressure-test your readiness',
    body: 'See where your resume, technical depth, and interview communication fall short.',
  },
  {
    step: 'Close the gap with intent',
    body: 'Walk away with a concise report and a roadmap that is easier to act on immediately.',
  },
]

export default function Home() {
  const navigate = useNavigate()

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(14,165,233,0.16),_transparent_30%),radial-gradient(circle_at_80%_10%,_rgba(251,191,36,0.18),_transparent_24%),linear-gradient(180deg,_#f8fafc_0%,_#fefce8_45%,_#eff6ff_100%)] text-slate-900">
      <section className="relative overflow-hidden px-6 pt-24 pb-20">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute -top-16 left-[8%] h-56 w-56 rounded-full bg-sky-300/20 blur-3xl" />
          <div className="absolute top-40 right-[8%] h-72 w-72 rounded-full bg-amber-300/20 blur-3xl" />
          <div className="absolute bottom-0 left-1/2 h-64 w-64 -translate-x-1/2 rounded-full bg-emerald-300/20 blur-3xl" />
        </div>

        <div className="relative mx-auto grid max-w-7xl items-center gap-10 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55 }}
              className="inline-flex items-center gap-2 rounded-full border border-white/70 bg-white/75 px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.28em] text-slate-600 shadow-sm backdrop-blur"
            >
              Career Intelligence Layer
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1, duration: 0.7 }}
              className="mt-6 max-w-4xl text-5xl font-black leading-[0.95] tracking-[-0.04em] text-slate-950 md:text-7xl"
            >
              Stop guessing why you are
              <span className="block bg-gradient-to-r from-sky-600 via-teal-600 to-amber-500 bg-clip-text text-transparent">
                not getting shortlisted.
              </span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.22, duration: 0.6 }}
              className="mt-6 max-w-2xl text-lg leading-8 text-slate-600 md:text-xl"
            >
              SkillGap AI turns a job description into a complete prep loop: resume diagnostics, targeted skill checks, voice interviews, and a roadmap to fix what matters most.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.32, duration: 0.55 }}
              className="mt-8 flex flex-wrap items-center gap-4"
            >
              <button
                onClick={() => navigate('/analyzer')}
                className="rounded-2xl bg-slate-950 px-7 py-4 text-sm font-semibold text-white shadow-[0_18px_50px_-22px_rgba(15,23,42,0.8)] transition-transform hover:-translate-y-0.5"
              >
                Start With My Resume
              </button>
              <button
                onClick={() => navigate('/interview')}
                className="rounded-2xl border border-slate-200 bg-white/80 px-7 py-4 text-sm font-semibold text-slate-700 shadow-sm backdrop-blur transition-transform hover:-translate-y-0.5"
              >
                Try Voice Interview
              </button>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4, duration: 0.6 }}
              className="mt-10 flex flex-wrap gap-3"
            >
              {insightPills.map((pill, index) => (
                <div
                  key={pill}
                  className={`rounded-full border px-4 py-2 text-sm font-medium shadow-sm backdrop-blur ${
                    index === 0
                      ? 'border-sky-100 bg-sky-50/90 text-sky-700'
                      : index === 1
                        ? 'border-emerald-100 bg-emerald-50/90 text-emerald-700'
                        : 'border-amber-100 bg-amber-50/90 text-amber-700'
                  }`}
                >
                  {pill}
                </div>
              ))}
            </motion.div>
          </div>

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.7 }}
            className="relative"
          >
            <div className="relative overflow-hidden rounded-[2rem] border border-white/70 bg-white/60 p-5 shadow-[0_30px_80px_-35px_rgba(15,23,42,0.45)] backdrop-blur-xl">
              <div className="grid gap-5 md:grid-cols-[1.05fr_0.95fr]">
                <div className="rounded-[1.75rem] bg-[linear-gradient(135deg,_rgba(14,165,233,0.12),_rgba(255,255,255,0.3),_rgba(16,185,129,0.12))] p-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-[11px] font-bold uppercase tracking-[0.24em] text-slate-500">Live Readiness Signal</div>
                      <div className="mt-2 text-4xl font-black tracking-[-0.04em] text-slate-950">78%</div>
                    </div>
                    <div className="rounded-2xl bg-emerald-500 px-3 py-2 text-xs font-semibold text-white">
                      Improving
                    </div>
                  </div>

                  <div className="mt-5 h-3 overflow-hidden rounded-full bg-white/80">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: '78%' }}
                      transition={{ delay: 0.8, duration: 1.1, ease: 'easeOut' }}
                      className="h-full rounded-full bg-gradient-to-r from-sky-500 via-teal-500 to-emerald-500"
                    />
                  </div>

                  <div className="mt-6 grid grid-cols-3 gap-3">
                    {metrics.map(metric => (
                      <div key={metric.label} className="rounded-2xl bg-white/85 p-3 shadow-sm">
                        <div className="text-2xl font-black tracking-[-0.04em] text-slate-950">{metric.value}</div>
                        <div className="mt-1 text-xs font-semibold text-slate-700">{metric.label}</div>
                        <div className="mt-1 text-[11px] leading-4 text-slate-500">{metric.note}</div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="relative min-h-[350px] rounded-[1.75rem] bg-slate-950 p-4 text-white">
                  <div className="absolute inset-0 opacity-90">
                    <Suspense fallback={null}>
                      <GlobeCanvas />
                    </Suspense>
                  </div>
                  <div className="relative z-10 flex h-full flex-col justify-between">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-[11px] uppercase tracking-[0.28em] text-sky-200">Voice Interview</div>
                        <div className="mt-2 max-w-[12rem] text-2xl font-bold leading-tight">Practice like you are already in the room.</div>
                      </div>
                      <div className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs text-white/80">
                        Natural flow
                      </div>
                    </div>

                    <div className="space-y-3">
                      <div className="ml-auto max-w-[82%] rounded-3xl rounded-br-md bg-white/12 px-4 py-3 text-sm text-white/90 backdrop-blur">
                        Tell me about a production problem you solved and how you approached it.
                      </div>
                      <div className="max-w-[78%] rounded-3xl rounded-bl-md bg-sky-400/20 px-4 py-3 text-sm text-sky-50 backdrop-blur">
                        The app listens, transcribes, and keeps the interview moving based on your answer.
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      <section className="px-6 pb-8">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 rounded-[2rem] border border-white/70 bg-white/70 px-6 py-5 shadow-sm backdrop-blur">
          <div className="text-xs font-bold uppercase tracking-[0.3em] text-slate-400">Built To Answer</div>
          <div className="flex flex-wrap gap-3 text-sm font-medium text-slate-600">
            <span className="rounded-full bg-slate-100 px-4 py-2">Why didn&apos;t my resume land?</span>
            <span className="rounded-full bg-slate-100 px-4 py-2">What skills should I improve first?</span>
            <span className="rounded-full bg-slate-100 px-4 py-2">How do I sound in an interview?</span>
          </div>
        </div>
      </section>

      <section className="px-6 py-16">
        <div className="mx-auto max-w-7xl">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="max-w-3xl"
          >
            <div className="text-[11px] font-bold uppercase tracking-[0.28em] text-sky-600">Core Products</div>
            <h2 className="mt-4 text-4xl font-black tracking-[-0.04em] text-slate-950 md:text-5xl">
              Four tools, one narrative: understand the gap, then close it.
            </h2>
          </motion.div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
            {features.map((feature, index) => (
              <motion.button
                key={feature.title}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.08 }}
                whileHover={{ y: -6 }}
                onClick={() => navigate(feature.path)}
                className={`group overflow-hidden rounded-[2rem] border border-white/70 bg-gradient-to-br ${feature.palette} p-7 text-left shadow-[0_18px_50px_-30px_rgba(15,23,42,0.35)]`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="text-xs font-bold uppercase tracking-[0.25em] text-slate-500">{feature.kicker}</div>
                    <h3 className="mt-4 text-2xl font-bold text-slate-900">{feature.title}</h3>
                  </div>
                  <div className="rounded-2xl bg-white/70 px-3 py-2 text-sm font-semibold text-slate-700 shadow-sm">
                    Open
                  </div>
                </div>
                <p className="mt-5 max-w-xl text-sm leading-7 text-slate-700">
                  {feature.desc}
                </p>
                <div className="mt-8 inline-flex items-center gap-2 text-sm font-semibold text-slate-900 transition-transform group-hover:translate-x-1">
                  Explore feature <span>→</span>
                </div>
              </motion.button>
            ))}
          </div>
        </div>
      </section>

      <section className="px-6 py-16">
        <div className="mx-auto grid max-w-7xl gap-8 rounded-[2.25rem] bg-slate-950 px-8 py-10 text-white shadow-[0_35px_90px_-35px_rgba(15,23,42,0.75)] lg:grid-cols-[0.9fr_1.1fr]">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-[0.28em] text-sky-300">How It Works</div>
            <h2 className="mt-4 text-4xl font-black tracking-[-0.04em]">From confusion to clarity in one workflow.</h2>
            <p className="mt-5 max-w-md text-sm leading-7 text-slate-300">
              The homepage should sell momentum, so this section makes the product feel structured and actionable instead of like four disconnected tools.
            </p>
          </div>

          <div className="grid gap-4">
            {journey.map((item, index) => (
              <motion.div
                key={item.step}
                initial={{ opacity: 0, x: 20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className="rounded-[1.5rem] border border-white/10 bg-white/5 p-5 backdrop-blur"
              >
                <div className="flex items-start gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-400 to-teal-400 text-sm font-black text-slate-950">
                    {index + 1}
                  </div>
                  <div>
                    <h3 className="text-xl font-bold">{item.step}</h3>
                    <p className="mt-2 text-sm leading-7 text-slate-300">{item.body}</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section className="px-6 pt-6 pb-20">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mx-auto max-w-5xl rounded-[2.5rem] border border-white/70 bg-white/75 px-8 py-10 text-center shadow-[0_24px_70px_-38px_rgba(15,23,42,0.4)] backdrop-blur"
        >
          <div className="text-[11px] font-bold uppercase tracking-[0.28em] text-amber-600">Make It Count</div>
          <h2 className="mt-4 text-4xl font-black tracking-[-0.04em] text-slate-950 md:text-5xl">
            Let the next application be sharper than the last one.
          </h2>
          <p className="mx-auto mt-5 max-w-2xl text-sm leading-7 text-slate-600 md:text-base">
            Start with the resume analyzer if you want the quickest signal, or jump straight into the voice interview if you want to stress-test how you actually sound.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <button
              onClick={() => navigate('/analyzer')}
              className="rounded-2xl bg-gradient-to-r from-sky-500 via-teal-500 to-emerald-500 px-7 py-4 text-sm font-semibold text-white shadow-[0_16px_40px_-18px_rgba(14,165,233,0.7)]"
            >
              Analyze Resume
            </button>
            <button
              onClick={() => navigate('/quiz')}
              className="rounded-2xl border border-slate-200 bg-white px-7 py-4 text-sm font-semibold text-slate-700 shadow-sm"
            >
              Generate Skill Quiz
            </button>
          </div>
        </motion.div>
      </section>
    </div>
  )
}
