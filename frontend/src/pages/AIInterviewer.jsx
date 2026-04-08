import { useEffect, useMemo, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import toast from 'react-hot-toast'
import { startInterview, interviewChat, endInterview } from '../api'

function ScoreGauge({ label, score }) {
  const r = 36
  const circ = 2 * Math.PI * r
  const offset = circ - (score / 10) * circ
  const color = score >= 7 ? '#10b981' : score >= 5 ? '#f59e0b' : '#ef4444'

  return (
    <div className="flex flex-col items-center gap-1">
      <svg width="90" height="90" className="-rotate-90">
        <circle cx="45" cy="45" r={r} fill="none" stroke="#e5e7eb" strokeWidth="7" />
        <motion.circle
          cx="45"
          cy="45"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={circ}
          initial={{ strokeDashoffset: circ }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 1, ease: 'easeOut' }}
        />
      </svg>
      <div className="-mt-14 text-center">
        <div className="text-2xl font-bold" style={{ color }}>{score}/10</div>
      </div>
      <div className="text-xs text-gray-500 text-center mt-8">{label}</div>
    </div>
  )
}

function buildFeedbackSummary(feedback) {
  if (!feedback) return ''
  const topImprovement = feedback.improvement_areas?.[0]
  return [
    `Interview complete. Overall score ${feedback.overall_score || 0} out of 10.`,
    feedback.verdict || '',
    topImprovement ? `Main improvement area: ${topImprovement}` : '',
  ].filter(Boolean).join(' ')
}

export default function AIInterviewer() {
  const [jd, setJd] = useState('')
  const [sessionId, setSessionId] = useState(null)
  const [messages, setMessages] = useState([])
  const [loading, setLoading] = useState(false)
  const [feedback, setFeedback] = useState(null)
  const [starting, setStarting] = useState(false)
  const [isListening, setIsListening] = useState(false)
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [transcript, setTranscript] = useState('')
  const [interimTranscript, setInterimTranscript] = useState('')
  const [voiceEnabled, setVoiceEnabled] = useState(true)
  const [micReady, setMicReady] = useState(false)

  const bottomRef = useRef(null)
  const recognitionRef = useRef(null)
  const sendAnswerRef = useRef(null)
  const finalTranscriptRef = useRef('')
  const autoListenRef = useRef(false)
  const mountedRef = useRef(true)

  const SpeechRecognitionApi = useMemo(
    () => window.SpeechRecognition || window.webkitSpeechRecognition || null,
    []
  )
  const speechSynthesisSupported = typeof window !== 'undefined' && 'speechSynthesis' in window
  const voiceSupported = Boolean(SpeechRecognitionApi && speechSynthesisSupported)

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      autoListenRef.current = false
      recognitionRef.current?.abort()
      if (speechSynthesisSupported) {
        window.speechSynthesis.cancel()
      }
    }
  }, [speechSynthesisSupported])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, transcript, interimTranscript, loading])

  useEffect(() => {
    if (!SpeechRecognitionApi) return

    const recognition = new SpeechRecognitionApi()
    recognition.lang = 'en-US'
    recognition.interimResults = true
    recognition.maxAlternatives = 1
    recognition.continuous = false

    recognition.onstart = () => {
      if (!mountedRef.current) return
      setIsListening(true)
      setMicReady(true)
      setTranscript('')
      setInterimTranscript('')
      finalTranscriptRef.current = ''
    }

    recognition.onresult = (event) => {
      let nextFinal = ''
      let nextInterim = ''

      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const chunk = event.results[i][0]?.transcript?.trim() || ''
        if (!chunk) continue
        if (event.results[i].isFinal) nextFinal += `${chunk} `
        else nextInterim += `${chunk} `
      }

      if (nextFinal) {
        finalTranscriptRef.current = `${finalTranscriptRef.current} ${nextFinal}`.trim()
        setTranscript(finalTranscriptRef.current)
      }
      setInterimTranscript(nextInterim.trim())
    }

    recognition.onerror = (event) => {
      if (!mountedRef.current) return
      setIsListening(false)
      if (event.error === 'not-allowed') {
        toast.error('Microphone permission is required for voice interviews')
      } else if (event.error !== 'aborted' && event.error !== 'no-speech') {
        toast.error('Voice capture had a problem. Please try again.')
      }
    }

    recognition.onend = async () => {
      if (!mountedRef.current) return
      setIsListening(false)
      setInterimTranscript('')
      const spokenText = finalTranscriptRef.current.trim()
      finalTranscriptRef.current = ''

      if (spokenText && autoListenRef.current && !feedback) {
        await sendAnswerRef.current?.(spokenText)
      }
    }

    recognitionRef.current = recognition

    return () => {
      recognition.abort()
      recognitionRef.current = null
    }
  }, [SpeechRecognitionApi, feedback])

  const resetVoiceDraft = () => {
    finalTranscriptRef.current = ''
    setTranscript('')
    setInterimTranscript('')
  }

  const stopListening = () => {
    autoListenRef.current = false
    recognitionRef.current?.abort()
    setIsListening(false)
  }

  const startListening = () => {
    if (!recognitionRef.current) {
      toast.error('Speech recognition is not available in this browser')
      return
    }
    if (isSpeaking || loading || feedback) return
    resetVoiceDraft()
    autoListenRef.current = true
    try {
      recognitionRef.current.start()
    } catch {
      // Ignore duplicate-start browser errors.
    }
  }

  const stopSpeaking = () => {
    if (!speechSynthesisSupported) return
    window.speechSynthesis.cancel()
    setIsSpeaking(false)
  }

  const speakAssistant = (text, { onDone } = {}) => {
    if (!text || !speechSynthesisSupported || !voiceEnabled) {
      onDone?.()
      return
    }

    stopListening()
    stopSpeaking()

    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = 'en-US'
    utterance.rate = 1
    utterance.pitch = 1

    const voice = window.speechSynthesis.getVoices().find(v => v.lang?.startsWith('en'))
    if (voice) utterance.voice = voice

    utterance.onstart = () => {
      if (!mountedRef.current) return
      setIsSpeaking(true)
    }

    utterance.onend = () => {
      if (!mountedRef.current) return
      setIsSpeaking(false)
      onDone?.()
    }

    utterance.onerror = () => {
      if (!mountedRef.current) return
      setIsSpeaking(false)
      onDone?.()
    }

    window.speechSynthesis.speak(utterance)
  }

  const appendAssistantMessage = (content, { speak = true, resumeListening = false } = {}) => {
    setMessages(prev => [...prev, { role: 'assistant', content }])
    if (speak) {
      speakAssistant(content, {
        onDone: () => {
          if (resumeListening) startListening()
        }
      })
    }
  }

  const finishInterview = (nextFeedback, spokenSummary) => {
    stopListening()
    setFeedback(nextFeedback)
    setTranscript('')
    setInterimTranscript('')
    appendAssistantMessage('Interview complete. Your performance summary is ready below.', {
      speak: false,
      resumeListening: false,
    })
    speakAssistant(spokenSummary || buildFeedbackSummary(nextFeedback))
  }

  const sendAnswer = async (answerText) => {
    if (!answerText.trim() || loading || !sessionId) return

    setMessages(prev => [...prev, { role: 'user', content: answerText.trim() }])
    setTranscript('')
    setInterimTranscript('')
    setLoading(true)

    try {
      const data = await interviewChat(sessionId, answerText.trim())
      const content = data.message

      try {
        const parsed = JSON.parse(content)
        if (parsed.interview_complete) {
          finishInterview(parsed.feedback, buildFeedbackSummary(parsed.feedback))
          return
        }
      } catch {
        // Normal conversational response.
      }

      appendAssistantMessage(content, { speak: true, resumeListening: true })
    } catch (error) {
      toast.error(error.message)
    } finally {
      if (mountedRef.current) setLoading(false)
    }
  }

  sendAnswerRef.current = sendAnswer

  const handleStart = async () => {
    if (!jd.trim()) return toast.error('Enter a job description first')
    if (!voiceSupported) {
      toast.error('This feature needs a browser with microphone and speech playback support')
      return
    }

    setStarting(true)
    setFeedback(null)
    setMessages([])
    setTranscript('')
    setInterimTranscript('')

    try {
      const data = await startInterview(jd)
      setSessionId(data.session_id)
      appendAssistantMessage(data.message, { speak: true, resumeListening: true })
    } catch (error) {
      toast.error(error.message)
    } finally {
      setStarting(false)
    }
  }

  const handleEnd = async () => {
    if (!sessionId || loading) return
    stopListening()
    setLoading(true)
    try {
      const data = await endInterview(sessionId)
      finishInterview(data)
    } catch (error) {
      toast.error(error.message)
    } finally {
      if (mountedRef.current) setLoading(false)
    }
  }

  const resetInterview = () => {
    stopListening()
    stopSpeaking()
    setSessionId(null)
    setMessages([])
    setFeedback(null)
    setJd('')
    setTranscript('')
    setInterimTranscript('')
    setMicReady(false)
  }

  const liveTranscript = interimTranscript ? `${transcript} ${interimTranscript}`.trim() : transcript

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(16,185,129,0.14),_transparent_26%),radial-gradient(circle_at_84%_16%,_rgba(20,184,166,0.14),_transparent_24%),linear-gradient(180deg,_#f8fafc_0%,_#ecfdf5_50%,_#f0fdfa_100%)] pt-28 pb-16">
      <div className="max-w-5xl mx-auto px-6">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-6">
          <div className="text-[11px] font-bold uppercase tracking-[0.28em] text-emerald-600">Voice Interview Studio</div>
          <h1 className="mt-3 text-4xl font-black tracking-[-0.04em] text-slate-950 md:text-5xl">Practice with a spoken interviewer that actually keeps the conversation moving.</h1>
          <p className="mt-4 max-w-3xl text-sm leading-7 text-slate-600 md:text-base">The AI asks, listens, and responds in a more natural rhythm, then closes with a concise performance report you can use immediately.</p>
        </motion.div>

        {!voiceSupported && (
          <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
            This browser does not expose the speech APIs this experience needs. Chrome and Edge usually work best for this voice interview flow.
          </div>
        )}

        {!sessionId && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="bg-white/82 rounded-[2rem] shadow-[0_24px_68px_-36px_rgba(15,23,42,0.34)] border border-white/70 p-6 space-y-5 backdrop-blur">
            <div className="grid grid-cols-1 lg:grid-cols-[1.4fr,0.8fr] gap-6">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Job Description</label>
                <textarea
                  value={jd}
                  onChange={e => setJd(e.target.value)}
                  rows={10}
                  placeholder="Paste the job description to generate a realistic spoken interview..."
                  className="w-full rounded-2xl border border-gray-200 p-4 text-sm text-gray-700 resize-none focus:outline-none focus:ring-2 focus:ring-emerald-300"
                />
              </div>

              <div className="rounded-[1.8rem] bg-gradient-to-br from-emerald-500 via-teal-500 to-cyan-500 text-white p-5 flex flex-col justify-between shadow-[0_18px_48px_-28px_rgba(16,185,129,0.75)]">
                <div>
                  <div className="text-xs uppercase tracking-[0.2em] text-emerald-100">Voice Flow</div>
                  <h2 className="text-2xl font-bold mt-2">Hands-free mock interview</h2>
                  <p className="mt-3 text-sm text-emerald-50 leading-relaxed">
                    The interviewer speaks first, then your mic opens for each answer. At the end, you get a brief performance report with strengths and improvement areas.
                  </p>
                </div>

                <div className="mt-6 space-y-2 text-sm text-emerald-50">
                  <div>1. Allow microphone access</div>
                  <div>2. Listen to the interviewer</div>
                  <div>3. Answer naturally by voice</div>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleStart}
                disabled={starting || !voiceSupported}
                className="px-6 py-3 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 text-white font-semibold shadow-md disabled:opacity-60"
              >
                {starting ? 'Starting Voice Interview...' : 'Start Voice Interview'}
              </motion.button>

              <label className="inline-flex items-center gap-2 text-sm text-gray-600">
                <input
                  type="checkbox"
                  checked={voiceEnabled}
                  onChange={e => setVoiceEnabled(e.target.checked)}
                  className="accent-emerald-500"
                />
                Speak AI responses aloud
              </label>
            </div>
          </motion.div>
        )}

        {sessionId && !feedback && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="grid grid-cols-1 lg:grid-cols-[1.2fr,0.8fr] gap-6">
            <div className="bg-white/84 rounded-[2rem] shadow-[0_24px_68px_-36px_rgba(15,23,42,0.34)] border border-white/70 flex flex-col min-h-[70vh] backdrop-blur">
              <div className="border-b border-slate-100 px-6 py-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-xs uppercase tracking-[0.2em] text-emerald-500">Live Interview</div>
                  <h2 className="text-xl font-bold text-gray-900 mt-1">Natural voice conversation</h2>
                </div>
                <div className="flex items-center gap-2 text-xs font-medium">
                  <span className={`px-3 py-1 rounded-full ${isSpeaking ? 'bg-teal-100 text-teal-700' : 'bg-gray-100 text-gray-500'}`}>
                    {isSpeaking ? 'AI speaking' : 'AI quiet'}
                  </span>
                  <span className={`px-3 py-1 rounded-full ${isListening ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-100 text-gray-500'}`}>
                    {isListening ? 'Listening' : 'Mic idle'}
                  </span>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-5 space-y-4">
                <AnimatePresence initial={false}>
                  {messages.map((message, index) => (
                    <motion.div
                      key={`${message.role}-${index}`}
                      initial={{ opacity: 0, x: message.role === 'user' ? 20 : -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.3 }}
                      className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                      {message.role === 'assistant' && (
                        <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center text-white text-xs font-bold mr-3 shrink-0 mt-1">
                          AI
                        </div>
                      )}
                      <div className={`max-w-[78%] px-4 py-3 rounded-3xl text-sm leading-relaxed shadow-sm ${
                        message.role === 'user'
                          ? 'bg-gradient-to-br from-emerald-500 to-teal-500 text-white rounded-br-md'
                          : 'bg-gray-50 text-gray-800 border border-gray-100 rounded-bl-md'
                      }`}>
                        {message.content}
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>

                {loading && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center text-white text-xs font-bold">
                      AI
                    </div>
                    <div className="flex gap-1 px-4 py-3 bg-gray-50 rounded-3xl border border-gray-100">
                      {[0, 1, 2].map(dot => (
                        <motion.div
                          key={dot}
                          className="w-2 h-2 rounded-full bg-emerald-400"
                          animate={{ scale: [1, 1.4, 1] }}
                          transition={{ duration: 0.8, repeat: Infinity, delay: dot * 0.2 }}
                        />
                      ))}
                    </div>
                  </motion.div>
                )}

                <div ref={bottomRef} />
              </div>
            </div>

            <div className="space-y-6">
              <div className="bg-white/84 rounded-[2rem] shadow-[0_24px_68px_-36px_rgba(15,23,42,0.34)] border border-white/70 p-5 space-y-5 backdrop-blur">
                <div>
                  <div className="text-xs uppercase tracking-[0.2em] text-gray-400">Your Turn</div>
                  <h3 className="text-lg font-bold text-gray-900 mt-1">Live response capture</h3>
                </div>

                <div className={`rounded-3xl border p-5 min-h-40 transition-colors ${
                  isListening ? 'border-emerald-200 bg-emerald-50' : 'border-gray-200 bg-gray-50'
                }`}>
                  <div className="text-xs font-semibold uppercase tracking-[0.18em] text-gray-400 mb-3">
                    {isListening ? 'Listening now' : micReady ? 'Waiting for your answer' : 'Microphone not started yet'}
                  </div>
                  <p className="text-sm text-gray-700 leading-relaxed">
                    {liveTranscript || (isListening ? 'Speak naturally. Your answer will be sent when you pause.' : 'The transcript of your current answer will appear here.')}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={startListening}
                    disabled={isListening || isSpeaking || loading}
                    className="px-4 py-3 rounded-2xl bg-emerald-500 text-white font-semibold text-sm disabled:opacity-50"
                  >
                    Start Listening
                  </button>
                  <button
                    onClick={stopListening}
                    disabled={!isListening}
                    className="px-4 py-3 rounded-2xl bg-gray-100 text-gray-700 font-semibold text-sm disabled:opacity-50"
                  >
                    Stop Mic
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => setVoiceEnabled(v => !v)}
                    className="px-4 py-3 rounded-2xl border border-gray-200 text-gray-700 font-semibold text-sm"
                  >
                    {voiceEnabled ? 'Mute AI Voice' : 'Unmute AI Voice'}
                  </button>
                  <button
                    onClick={handleEnd}
                    disabled={loading}
                    className="px-4 py-3 rounded-2xl bg-red-50 text-red-600 font-semibold text-sm border border-red-100 disabled:opacity-50"
                  >
                    End Interview
                  </button>
                </div>
              </div>

              <div className="rounded-[2rem] bg-gradient-to-br from-slate-900 via-emerald-950 to-teal-950 text-white p-5 shadow-[0_22px_60px_-34px_rgba(15,23,42,0.75)]">
                <div className="text-xs uppercase tracking-[0.2em] text-teal-200">How It Feels</div>
                <p className="mt-3 text-sm text-slate-200 leading-relaxed">
                  The interviewer keeps the conversation flowing based on the job description and your previous answers. You only need to listen and speak, like a real interview room.
                </p>
              </div>
            </div>
          </motion.div>
        )}

        <AnimatePresence>
          {feedback && (
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="bg-white/86 rounded-[2rem] shadow-[0_24px_68px_-36px_rgba(15,23,42,0.34)] border border-white/70 p-6 mt-6 space-y-6 backdrop-blur"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900">Brief Performance Report</h2>
                  <p className="text-sm text-gray-500 mt-1">A concise summary of how you sounded, what you handled well, and what to improve next.</p>
                </div>
                <button
                  onClick={() => speakAssistant(buildFeedbackSummary(feedback))}
                  className="px-4 py-2 rounded-2xl bg-emerald-50 text-emerald-700 text-sm font-semibold border border-emerald-100"
                >
                  Replay Spoken Summary
                </button>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <ScoreGauge label="Communication" score={feedback.communication_score} />
                <ScoreGauge label="Technical Depth" score={feedback.technical_depth_score} />
                <ScoreGauge label="Confidence" score={feedback.confidence_score} />
                <ScoreGauge label="Overall" score={feedback.overall_score} />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-emerald-50 rounded-2xl p-4 border border-emerald-100">
                  <h4 className="font-semibold text-emerald-800 mb-2">Strengths</h4>
                  <ul className="space-y-2">
                    {feedback.strengths?.map((item, index) => (
                      <li key={index} className="text-sm text-emerald-700">• {item}</li>
                    ))}
                  </ul>
                </div>
                <div className="bg-amber-50 rounded-2xl p-4 border border-amber-100">
                  <h4 className="font-semibold text-amber-800 mb-2">What To Improve</h4>
                  <ul className="space-y-2">
                    {feedback.improvement_areas?.map((item, index) => (
                      <li key={index} className="text-sm text-amber-700">• {item}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="bg-gray-50 rounded-2xl p-4 border border-gray-100">
                <h4 className="font-semibold text-gray-800 mb-2">Interviewer Verdict</h4>
                <p className="text-sm text-gray-600 leading-relaxed">{feedback.verdict}</p>
              </div>

              <button
                onClick={resetInterview}
                className="w-full py-3 rounded-2xl border border-gray-200 text-gray-700 text-sm font-semibold hover:bg-gray-50 transition"
              >
                Start New Voice Interview
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
