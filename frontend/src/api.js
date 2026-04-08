const BASE = '/api'
const TOKEN_KEY = 'skillgap_auth_token'
const TOKEN_EVENT = 'skillgap-auth-token-changed'

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY)
}

export function setStoredToken(token) {
  localStorage.setItem(TOKEN_KEY, token)
  window.dispatchEvent(new Event(TOKEN_EVENT))
}

export function clearStoredToken() {
  localStorage.removeItem(TOKEN_KEY)
  window.dispatchEvent(new Event(TOKEN_EVENT))
}

export function onTokenChange(handler) {
  window.addEventListener(TOKEN_EVENT, handler)
  window.addEventListener('storage', handler)
  return () => {
    window.removeEventListener(TOKEN_EVENT, handler)
    window.removeEventListener('storage', handler)
  }
}

function buildAuthHeaders(headers = {}, token = getStoredToken()) {
  const nextHeaders = { ...headers }
  if (token) {
    nextHeaders.Authorization = `Bearer ${token}`
  }
  return nextHeaders
}

async function readError(res, fallbackMessage) {
  try {
    const data = await res.json()
    return data.detail || fallbackMessage
  } catch {
    return fallbackMessage
  }
}

async function apiFetch(path, options = {}) {
  const token = getStoredToken()
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers: buildAuthHeaders(options.headers, token),
  })

  if (res.status === 401) {
    clearStoredToken()
  }

  if (!res.ok) {
    throw new Error(await readError(res, 'Request failed'))
  }

  return res.json()
}

export async function signup(name, email, password) {
  return apiFetch('/auth/signup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, email, password }),
  })
}

export async function login(email, password) {
  return apiFetch('/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })
}

export async function getCurrentUser() {
  return apiFetch('/auth/me')
}

export async function analyzeResume(jobDescription, file) {
  const form = new FormData()
  form.append('job_description', jobDescription)
  form.append('resume_file', file)
  return apiFetch('/analyze-resume', { method: 'POST', body: form })
}

export async function generateQuiz(jobDescription, questionCount = 20) {
  return apiFetch('/generate-quiz', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ job_description: jobDescription, question_count: questionCount })
  })
}

export async function submitQuiz(sessionId, answers) {
  return apiFetch('/submit-quiz', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ session_id: sessionId, answers })
  })
}

export async function startInterview(jobDescription) {
  return apiFetch('/start-interview', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ job_description: jobDescription })
  })
}

export async function interviewChat(sessionId, userMessage) {
  return apiFetch('/interview-chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ session_id: sessionId, user_message: userMessage })
  })
}

export async function endInterview(sessionId) {
  return apiFetch('/end-interview', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ session_id: sessionId })
  })
}

export async function generateLearningPath(payload) {
  return apiFetch('/learning-path', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  })
}

export async function updateProgress(sessionId, completedTopics) {
  return apiFetch('/learning-path/progress', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ session_id: sessionId, completed_topics: completedTopics })
  })
}
