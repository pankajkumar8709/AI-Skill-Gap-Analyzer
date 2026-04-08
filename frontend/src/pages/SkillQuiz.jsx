import { useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { RadarChart, PolarGrid, PolarAngleAxis, Radar, ResponsiveContainer, Tooltip } from 'recharts'
import toast from 'react-hot-toast'
import { generateQuiz, submitQuiz } from '../api'

const DIFF_COLOR = {
  beginner: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  intermediate: 'bg-amber-50 text-amber-700 border-amber-200',
  advanced: 'bg-red-50 text-red-700 border-red-200',
}

function StatCard({ label, value, tone = 'sky' }) {
  const tones = {
    sky: 'from-sky-50 to-blue-50 border-sky-100 text-sky-700',
    amber: 'from-amber-50 to-yellow-50 border-amber-100 text-amber-700',
    emerald: 'from-emerald-50 to-teal-50 border-emerald-100 text-emerald-700',
  }

  return (
    <div className={`rounded-[1.5rem] border bg-gradient-to-br p-4 ${tones[tone]}`}>
      <div className="text-[11px] font-bold uppercase tracking-[0.22em] text-slate-400">{label}</div>
      <div className="mt-2 text-3xl font-black tracking-[-0.05em] text-slate-950">{value}</div>
    </div>
  )
}

export default function SkillQuiz() {
  const [jd, setJd] = useState('')
  const [questionCount, setQuestionCount] = useState(20)
  const [loading, setLoading] = useState(false)
  const [sessionId, setSessionId] = useState(null)
  const [questions, setQuestions] = useState([])
  const [current, setCurrent] = useState(0)
  const [answers, setAnswers] = useState({})
  const [selected, setSelected] = useState(null)
  const [submitted, setSubmitted] = useState(false)
  const [result, setResult] = useState(null)
  const [showExplanation, setShowExplanation] = useState(false)

  const handleGenerate = async () => {
    if (!jd.trim()) return toast.error('Enter a job description first')
    setLoading(true)
    try {
      const data = await generateQuiz(jd, questionCount)
      setSessionId(data.session_id)
      setQuestions(data.questions)
      setCurrent(0)
      setAnswers({})
      setSelected(null)
      setResult(null)
      setSubmitted(false)
      setShowExplanation(false)
    } catch (error) {
      toast.error(error.message)
    } finally {
      setLoading(false)
    }
  }

  const handleSelect = option => {
    if (selected) return
    setSelected(option)
    setShowExplanation(true)
    setAnswers(prev => ({ ...prev, [String(questions[current].id)]: option }))
  }

  const handleNext = () => {
    setSelected(null)
    setShowExplanation(false)
    setCurrent(index => index + 1)
  }

  const handleSubmit = async () => {
    setLoading(true)
    try {
      const data = await submitQuiz(sessionId, answers)
      setResult(data)
      setSubmitted(true)
    } catch (error) {
      toast.error(error.message)
    } finally {
      setLoading(false)
    }
  }

  const radarData = useMemo(() => {
    if (!result) return []
    const grouped = {}
    result.details.forEach(detail => {
      const question = questions.find(item => item.id === detail.id)
      const area = question?.skill_area || 'General'
      if (!grouped[area]) grouped[area] = { area, correct: 0, total: 0 }
      grouped[area].total += 1
      if (detail.is_correct) grouped[area].correct += 1
    })
    return Object.values(grouped).map(item => ({
      area: item.area,
      score: Math.round((item.correct / item.total) * 100),
    }))
  }, [questions, result])

  const question = questions[current]
  const progress = questions.length ? (current / questions.length) * 100 : 0
  const answeredCount = Object.keys(answers).length

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(14,165,233,0.14),_transparent_28%),radial-gradient(circle_at_82%_14%,_rgba(59,130,246,0.16),_transparent_24%),linear-gradient(180deg,_#f8fafc_0%,_#eff6ff_55%,_#eef2ff_100%)] pt-28 pb-16">
      <div className="mx-auto max-w-7xl px-6">
        <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
          <div className="text-[11px] font-bold uppercase tracking-[0.28em] text-sky-600">Skill Pressure Test</div>
          <h1 className="mt-3 text-4xl font-black tracking-[-0.04em] text-slate-950 md:text-5xl">Check whether your knowledge holds up under the role.</h1>
          <p className="mt-4 max-w-3xl text-sm leading-7 text-slate-600 md:text-base">
            Generate a job-specific quiz that feels closer to an actual screening loop than a generic practice set.
          </p>
        </motion.div>

        {!questions.length && (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="grid gap-8 xl:grid-cols-[0.95fr_1.05fr]">
            <div className="rounded-[2rem] border border-white/70 bg-white/78 p-6 shadow-[0_24px_68px_-36px_rgba(15,23,42,0.34)] backdrop-blur">
              <div className="text-[11px] font-bold uppercase tracking-[0.22em] text-slate-400">Quiz Setup</div>
              <h2 className="mt-2 text-2xl font-bold text-slate-900">Generate a tailored assessment</h2>
              <textarea
                value={jd}
                onChange={event => setJd(event.target.value)}
                rows={11}
                placeholder="Paste the job description to generate a targeted quiz..."
                className="mt-5 w-full rounded-[1.7rem] border border-slate-200 bg-slate-50/90 p-4 text-sm text-slate-700 resize-none focus:outline-none focus:ring-2 focus:ring-sky-300"
              />
              <div className="mt-5">
                <label className="mb-2 block text-sm font-semibold text-slate-700">Number of Questions</label>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                  {[5, 10, 15, 20, 25, 30].map(count => (
                    <button
                      key={count}
                      type="button"
                      onClick={() => setQuestionCount(count)}
                      className={`rounded-2xl border px-3 py-2 text-sm font-semibold transition ${
                        questionCount === count
                          ? 'border-sky-300 bg-sky-50 text-sky-700'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-sky-200 hover:text-sky-700'
                      }`}
                    >
                      {count}
                    </button>
                  ))}
                </div>
              </div>
              <button
                onClick={handleGenerate}
                disabled={loading}
                className="mt-5 w-full rounded-[1.4rem] bg-gradient-to-r from-sky-500 via-blue-500 to-indigo-500 px-5 py-4 text-sm font-semibold text-white shadow-[0_18px_44px_-24px_rgba(59,130,246,0.7)] disabled:opacity-60"
              >
                {loading ? 'Generating Quiz...' : 'Generate Quiz'}
              </button>
            </div>

            <div className="grid gap-4 md:grid-cols-3 xl:grid-cols-1">
              <StatCard label="Question Count" value={String(questionCount)} tone="sky" />
              <StatCard label="Coverage" value="Role-aware" tone="amber" />
              <StatCard label="Feedback" value="Instant" tone="emerald" />
            </div>
          </motion.div>
        )}

        {questions.length > 0 && !submitted && (
          <div className="grid gap-8 xl:grid-cols-[0.88fr_1.12fr]">
            <motion.div initial={{ opacity: 0, x: -18 }} animate={{ opacity: 1, x: 0 }} className="space-y-6">
              <div className="rounded-[2rem] border border-white/70 bg-white/80 p-6 shadow-sm backdrop-blur">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-[0.22em] text-slate-400">Live Progress</div>
                    <h2 className="mt-2 text-2xl font-bold text-slate-900">Question {Math.min(current + 1, questions.length)} of {questions.length}</h2>
                  </div>
                  <div className="rounded-full bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-700">
                    {answeredCount} answered
                  </div>
                </div>

                <div className="mt-6 h-3 overflow-hidden rounded-full bg-slate-100">
                  <motion.div
                    className="h-full rounded-full bg-gradient-to-r from-sky-500 to-indigo-500"
                    animate={{ width: `${progress}%` }}
                    transition={{ duration: 0.45 }}
                  />
                </div>

                <div className="mt-6 grid grid-cols-2 gap-4">
                  <StatCard label="Current Skill" value={question?.skill_area || 'General'} tone="sky" />
                  <StatCard label="Difficulty" value={question?.difficulty || 'intermediate'} tone="amber" />
                </div>
              </div>

              <div className="rounded-[2rem] bg-slate-950 p-6 text-white shadow-[0_22px_60px_-34px_rgba(15,23,42,0.72)]">
                <div className="text-[11px] font-bold uppercase tracking-[0.24em] text-sky-300">Tip</div>
                <p className="mt-3 text-sm leading-7 text-slate-300">
                  Treat each answer like a real screening checkpoint. Pick the option you would trust in an actual interview, not the one that just sounds familiar.
                </p>
              </div>
            </motion.div>

            <AnimatePresence mode="wait">
              {current < questions.length ? (
                <motion.div
                  key={current}
                  initial={{ opacity: 0, x: 26, rotateY: -8 }}
                  animate={{ opacity: 1, x: 0, rotateY: 0 }}
                  exit={{ opacity: 0, x: -26, rotateY: 8 }}
                  transition={{ duration: 0.35 }}
                  className="rounded-[2rem] border border-white/70 bg-white/80 p-6 shadow-[0_24px_68px_-36px_rgba(15,23,42,0.34)] backdrop-blur"
                >
                  <div className="flex flex-wrap items-center gap-3">
                    <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${DIFF_COLOR[question?.difficulty] || 'border-slate-200 bg-slate-50 text-slate-700'}`}>
                      {question?.difficulty}
                    </span>
                    <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-600">
                      {question?.skill_area}
                    </span>
                  </div>

                  <h3 className="mt-6 text-2xl font-bold leading-tight text-slate-950">{question?.question}</h3>

                  <div className="mt-8 space-y-3">
                    {question?.options.map((option, index) => {
                      const isSelected = selected === option
                      const baseClass = selected
                        ? isSelected
                          ? 'border-sky-400 bg-sky-50'
                          : 'border-slate-100 bg-slate-50 opacity-60'
                        : 'border-slate-200 bg-white hover:border-sky-300 hover:bg-sky-50/70'

                      return (
                        <motion.button
                          key={option}
                          whileHover={!selected ? { x: 4 } : {}}
                          whileTap={!selected ? { scale: 0.99 } : {}}
                          onClick={() => handleSelect(option)}
                          className={`w-full rounded-[1.4rem] border px-4 py-4 text-left text-sm font-medium text-slate-700 transition-all ${baseClass}`}
                        >
                          <span className="mr-3 text-slate-400">{String.fromCharCode(65 + index)}.</span>
                          {option}
                        </motion.button>
                      )
                    })}
                  </div>

                  <AnimatePresence>
                    {showExplanation && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="mt-5 overflow-hidden rounded-[1.5rem] border border-sky-100 bg-sky-50 p-4 text-sm text-sky-900"
                      >
                        <span className="font-semibold">Why this matters:</span> {questions[current]?.explanation || 'See the detailed explanation after submission.'}
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {selected && (
                    <button
                      onClick={current < questions.length - 1 ? handleNext : handleSubmit}
                      className="mt-6 w-full rounded-[1.4rem] bg-gradient-to-r from-sky-500 to-indigo-500 px-5 py-4 text-sm font-semibold text-white shadow-[0_18px_44px_-24px_rgba(59,130,246,0.7)]"
                    >
                      {current < questions.length - 1 ? 'Next Question' : loading ? 'Submitting...' : 'Submit Quiz'}
                    </button>
                  )}
                </motion.div>
              ) : (
                <motion.div
                  key="submit"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="rounded-[2rem] border border-white/70 bg-white/80 p-10 text-center shadow-[0_24px_68px_-36px_rgba(15,23,42,0.34)] backdrop-blur"
                >
                  <h3 className="text-3xl font-black tracking-[-0.04em] text-slate-950">All questions answered.</h3>
                  <p className="mt-4 text-sm leading-7 text-slate-500">
                    Submit now to see your score, skill-area distribution, and detailed question review.
                  </p>
                  <button
                    onClick={handleSubmit}
                    disabled={loading}
                    className="mt-6 rounded-[1.4rem] bg-gradient-to-r from-sky-500 to-indigo-500 px-8 py-4 text-sm font-semibold text-white shadow-[0_18px_44px_-24px_rgba(59,130,246,0.7)] disabled:opacity-60"
                  >
                    {loading ? 'Submitting...' : 'Get Results'}
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}

        {submitted && result && (
          <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} className="space-y-8">
            <div className="grid gap-6 lg:grid-cols-[0.8fr_1.2fr]">
              <div className="rounded-[2rem] border border-white/70 bg-white/82 p-6 text-center shadow-sm backdrop-blur">
                <div className="text-[11px] font-bold uppercase tracking-[0.24em] text-slate-400">Final Score</div>
                <div className="mt-3 bg-gradient-to-r from-sky-500 to-indigo-600 bg-clip-text text-7xl font-black tracking-[-0.06em] text-transparent">
                  {result.score}/{result.total}
                </div>
                <div className="mt-2 text-sm font-semibold text-slate-500">{result.percentage.toFixed(0)}% correct</div>
              </div>

              <div className="rounded-[2rem] border border-white/70 bg-white/82 p-6 shadow-sm backdrop-blur">
                <div className="text-[11px] font-bold uppercase tracking-[0.24em] text-sky-500">Performance By Skill Area</div>
                <div className="mt-4 h-[290px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart data={radarData}>
                      <PolarGrid stroke="#dbeafe" />
                      <PolarAngleAxis dataKey="area" tick={{ fontSize: 11, fill: '#64748b' }} />
                      <Radar dataKey="score" stroke="#0ea5e9" fill="#38bdf8" fillOpacity={0.28} />
                      <Tooltip formatter={value => `${value}%`} />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            <div className="rounded-[2rem] border border-white/70 bg-white/82 p-6 shadow-sm backdrop-blur">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-[0.24em] text-slate-400">Question Review</div>
                  <h2 className="mt-2 text-2xl font-bold text-slate-950">See where you were sharp and where you slipped.</h2>
                </div>
              </div>

              <div className="mt-6 space-y-3">
                {result.details.map((detail, index) => (
                  <div
                    key={index}
                    className={`rounded-[1.5rem] border p-4 text-sm ${
                      detail.is_correct
                        ? 'border-emerald-100 bg-emerald-50/80'
                        : 'border-red-100 bg-red-50/80'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className="mt-0.5 text-base">{detail.is_correct ? '✅' : '❌'}</div>
                      <div>
                        <p className="font-semibold text-slate-900">{detail.question}</p>
                        {!detail.is_correct && (
                          <p className="mt-2 text-xs text-slate-500">
                            Your answer: <span className="font-semibold text-red-600">{detail.user_answer || 'Not answered'}</span> · Correct answer: <span className="font-semibold text-emerald-600">{detail.correct_answer}</span>
                          </p>
                        )}
                        {detail.explanation && <p className="mt-2 text-xs leading-6 text-slate-500">{detail.explanation}</p>}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  )
}
