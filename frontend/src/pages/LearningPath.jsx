import { useCallback, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import toast from 'react-hot-toast'
import { generateLearningPath, updateProgress } from '../api'

const RESOURCE_ICON = { docs: '📖', youtube: '▶️', article: '📰' }

function WeekCard({ week, completedTopics, onToggle, isExpanded, onExpand }) {
  const topicNames = week.topics?.map(topic => topic.name) || []
  const doneCount = topicNames.filter(name => completedTopics.includes(name)).length

  return (
    <motion.div
      layout
      whileHover={{ y: -4 }}
      onClick={onExpand}
      className={`w-[320px] shrink-0 cursor-pointer overflow-hidden rounded-[1.9rem] border transition-all ${
        week.is_milestone
          ? 'border-amber-200 bg-gradient-to-br from-amber-50 to-yellow-50 shadow-[0_18px_44px_-28px_rgba(245,158,11,0.45)]'
          : 'border-white/70 bg-white/84 shadow-sm'
      } ${isExpanded ? 'ring-2 ring-amber-300' : ''}`}
    >
      <div className="p-5">
        <div className="flex items-center justify-between gap-3">
          <span className={`rounded-full px-3 py-1 text-xs font-bold uppercase tracking-[0.18em] ${
            week.is_milestone ? 'bg-amber-200 text-amber-800' : 'bg-slate-100 text-slate-500'
          }`}>
            {week.is_milestone ? 'Milestone' : `Week ${week.week}`}
          </span>
          <span className="text-xs font-semibold text-slate-400">{doneCount}/{topicNames.length} done</span>
        </div>

        <h3 className="mt-4 text-xl font-bold text-slate-900">{week.theme}</h3>
        <p className="mt-2 text-xs uppercase tracking-[0.2em] text-slate-400">{week.daily_hours}</p>

        <div className="mt-5 h-2 overflow-hidden rounded-full bg-slate-100">
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-amber-400 to-orange-500"
            animate={{ width: topicNames.length ? `${(doneCount / topicNames.length) * 100}%` : '0%' }}
          />
        </div>
      </div>

      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden border-t border-slate-100"
          >
            <div className="space-y-4 p-5">
              {week.topics?.map((topic, index) => (
                <div key={index} className="rounded-[1.3rem] border border-slate-100 bg-slate-50/80 p-4">
                  <label className="flex items-start gap-3" onClick={event => event.stopPropagation()}>
                    <input
                      type="checkbox"
                      checked={completedTopics.includes(topic.name)}
                      onChange={() => onToggle(topic.name)}
                      className="mt-1 h-4 w-4 shrink-0 accent-amber-500"
                    />
                    <div>
                      <div className="text-sm font-bold text-slate-900">{topic.name}</div>
                      <p className="mt-1 text-xs leading-6 text-slate-500">{topic.why}</p>
                    </div>
                  </label>

                  <div className="mt-3 ml-7 space-y-1.5">
                    {topic.resources?.map((resource, resourceIndex) => (
                      <a
                        key={resourceIndex}
                        href={resource.url}
                        target="_blank"
                        rel="noreferrer"
                        onClick={event => event.stopPropagation()}
                        className="flex items-center gap-2 text-xs font-medium text-sky-700 hover:text-sky-900 hover:underline"
                      >
                        <span>{RESOURCE_ICON[resource.type] || '🔗'}</span>
                        {resource.title}
                      </a>
                    ))}
                  </div>
                </div>
              ))}

              {week.mini_project?.title && (
                <div className="rounded-[1.3rem] border border-violet-100 bg-violet-50 p-4">
                  <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-violet-600">Mini Project</div>
                  <div className="mt-2 text-sm font-bold text-slate-900">{week.mini_project.title}</div>
                  <p className="mt-1 text-xs leading-6 text-slate-500">{week.mini_project.description}</p>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

export default function LearningPath() {
  const [form, setForm] = useState({
    target_jd: '',
    resume_gaps: '',
    quiz_weak_areas: '',
    interview_feedback: '',
    available_weeks: 8,
  })
  const [loading, setLoading] = useState(false)
  const [roadmap, setRoadmap] = useState(null)
  const [sessionId, setSessionId] = useState(null)
  const [completedTopics, setCompletedTopics] = useState([])
  const [expandedWeek, setExpandedWeek] = useState(null)
  const [showAdvanced, setShowAdvanced] = useState(false)

  const totalTopics = roadmap?.weeks?.flatMap(week => week.topics || []).length || 0
  const jobReadyPct = totalTopics ? Math.round((completedTopics.length / totalTopics) * 100) : 0

  const handleGenerate = async () => {
    if (!form.target_jd.trim()) return toast.error('Enter a target job description')
    setLoading(true)
    try {
      const data = await generateLearningPath(form)
      setRoadmap(data)
      setSessionId(data.session_id)
      setCompletedTopics([])
      setExpandedWeek(null)
    } catch (error) {
      toast.error(error.message)
    } finally {
      setLoading(false)
    }
  }

  const handleToggle = useCallback(async topicName => {
    const updated = completedTopics.includes(topicName)
      ? completedTopics.filter(item => item !== topicName)
      : [...completedTopics, topicName]

    setCompletedTopics(updated)
    try {
      await updateProgress(sessionId, updated)
    } catch {
      toast.error('Failed to save progress')
    }
  }, [completedTopics, sessionId])

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(251,191,36,0.16),_transparent_28%),radial-gradient(circle_at_82%_14%,_rgba(249,115,22,0.12),_transparent_24%),linear-gradient(180deg,_#fffdf7_0%,_#fffbeb_52%,_#f8fafc_100%)] pt-28 pb-16">
      <div className="mx-auto max-w-7xl px-6">
        <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
          <div className="text-[11px] font-bold uppercase tracking-[0.28em] text-amber-600">Learning Roadmap</div>
          <h1 className="mt-3 text-4xl font-black tracking-[-0.04em] text-slate-950 md:text-5xl">Turn scattered feedback into a plan you can actually follow.</h1>
          <p className="mt-4 max-w-3xl text-sm leading-7 text-slate-600 md:text-base">
            Feed the app your target role and optional assessment context, and it will translate that into a cleaner week-by-week path.
          </p>
        </motion.div>

        {!roadmap && (
          <div className="grid gap-8 xl:grid-cols-[0.92fr_1.08fr]">
            <motion.div initial={{ opacity: 0, x: -18 }} animate={{ opacity: 1, x: 0 }} className="rounded-[2rem] border border-white/70 bg-white/82 p-6 shadow-[0_24px_68px_-36px_rgba(15,23,42,0.34)] backdrop-blur">
              <div className="text-[11px] font-bold uppercase tracking-[0.22em] text-slate-400">Roadmap Setup</div>
              <h2 className="mt-2 text-2xl font-bold text-slate-900">Describe the role you are targeting</h2>

              <div className="mt-5">
                <label className="mb-2 block text-sm font-semibold text-slate-700">Target Job Description</label>
                <textarea
                  value={form.target_jd}
                  onChange={event => setForm(prev => ({ ...prev, target_jd: event.target.value }))}
                  rows={8}
                  placeholder="Paste the target role here..."
                  className="w-full rounded-[1.6rem] border border-slate-200 bg-slate-50/90 p-4 text-sm text-slate-700 resize-none focus:outline-none focus:ring-2 focus:ring-amber-300"
                />
              </div>

              <div className="mt-5 flex items-center gap-3">
                <label className="text-sm font-semibold text-slate-700">Available Weeks</label>
                <input
                  type="number"
                  min={2}
                  max={16}
                  value={form.available_weeks}
                  onChange={event => setForm(prev => ({ ...prev, available_weeks: Number(event.target.value) }))}
                  className="w-24 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
                />
              </div>

              <button
                onClick={() => setShowAdvanced(value => !value)}
                className="mt-5 text-sm font-semibold text-violet-700 hover:text-violet-900"
              >
                {showAdvanced ? 'Hide' : 'Add'} context from analyzer, quiz, and interview
              </button>

              <AnimatePresence>
                {showAdvanced && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="mt-4 space-y-3 overflow-hidden"
                  >
                    {[
                      ['resume_gaps', 'Resume Gaps'],
                      ['quiz_weak_areas', 'Quiz Weak Areas'],
                      ['interview_feedback', 'Interview Feedback'],
                    ].map(([key, label]) => (
                      <div key={key}>
                        <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">{label}</label>
                        <textarea
                          value={form[key]}
                          onChange={event => setForm(prev => ({ ...prev, [key]: event.target.value }))}
                          rows={3}
                          className="w-full rounded-[1.2rem] border border-slate-200 bg-slate-50/90 p-3 text-xs text-slate-700 resize-none focus:outline-none focus:ring-2 focus:ring-amber-200"
                        />
                      </div>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>

              <button
                onClick={handleGenerate}
                disabled={loading}
                className="mt-6 w-full rounded-[1.4rem] bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 px-5 py-4 text-sm font-semibold text-white shadow-[0_18px_44px_-24px_rgba(249,115,22,0.65)] disabled:opacity-60"
              >
                {loading ? 'Generating Roadmap...' : 'Generate Learning Path'}
              </button>
            </motion.div>

            <motion.div initial={{ opacity: 0, x: 18 }} animate={{ opacity: 1, x: 0 }} className="grid gap-4 md:grid-cols-3 xl:grid-cols-1">
              {[
                ['Structured Weeks', 'A path that feels staged instead of random'],
                ['Targeted Topics', 'Only the areas that support the role you want'],
                ['Momentum Cues', 'Milestones and completion tracking built in'],
              ].map(([title, copy], index) => (
                <div
                  key={title}
                  className={`rounded-[1.7rem] border p-5 ${
                    index === 0
                      ? 'border-amber-100 bg-amber-50'
                      : index === 1
                        ? 'border-orange-100 bg-orange-50'
                        : 'border-rose-100 bg-rose-50'
                  }`}
                >
                  <div className="text-lg font-bold text-slate-900">{title}</div>
                  <p className="mt-2 text-sm leading-7 text-slate-600">{copy}</p>
                </div>
              ))}
            </motion.div>
          </div>
        )}

        {roadmap && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
            <div className="sticky top-24 z-40 rounded-[2rem] border border-white/70 bg-white/86 p-5 shadow-[0_24px_68px_-36px_rgba(15,23,42,0.34)] backdrop-blur">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-[0.24em] text-amber-600">Readiness Snapshot</div>
                  <div className="mt-2 text-2xl font-bold text-slate-950">{roadmap.job_ready_estimate}</div>
                  <div className="mt-1 text-sm text-slate-500">{roadmap.daily_commitment}</div>
                </div>
                <div className="rounded-full bg-amber-50 px-4 py-2 text-sm font-semibold text-amber-700">
                  {jobReadyPct}% complete
                </div>
              </div>

              <div className="mt-5 h-3 overflow-hidden rounded-full bg-slate-100">
                <motion.div
                  className="h-full rounded-full bg-gradient-to-r from-amber-400 via-orange-500 to-rose-500"
                  animate={{ width: `${jobReadyPct}%` }}
                  transition={{ duration: 0.5 }}
                />
              </div>

              <button
                onClick={() => {
                  setRoadmap(null)
                  setSessionId(null)
                  setExpandedWeek(null)
                }}
                className="mt-3 text-xs font-semibold uppercase tracking-[0.18em] text-slate-400 hover:text-slate-700"
              >
                Generate new path
              </button>
            </div>

            {roadmap.milestones?.length > 0 && (
              <div className="rounded-[2rem] border border-amber-100 bg-amber-50/90 p-5 shadow-sm">
                <div className="text-[11px] font-bold uppercase tracking-[0.24em] text-amber-700">Milestones</div>
                <div className="mt-4 flex flex-wrap gap-3">
                  {roadmap.milestones.map((milestone, index) => (
                    <div key={index} className="rounded-[1.2rem] border border-amber-200 bg-white px-4 py-3 text-xs">
                      <span className="font-semibold text-amber-700">After Week {milestone.after_week}:</span>{' '}
                      <span className="text-slate-600">{milestone.checkpoint}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="overflow-x-auto pb-4 scrollbar-hide">
              <div className="flex gap-5 pr-6">
                {roadmap.weeks?.map((week, index) => (
                  <WeekCard
                    key={index}
                    week={week}
                    completedTopics={completedTopics}
                    onToggle={handleToggle}
                    isExpanded={expandedWeek === index}
                    onExpand={() => setExpandedWeek(expandedWeek === index ? null : index)}
                  />
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  )
}
