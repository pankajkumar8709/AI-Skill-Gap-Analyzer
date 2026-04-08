import { useState } from 'react'
import { useLocation, useNavigate, Navigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import AuthShell from '../components/AuthShell'
import { useAuth } from '../hooks/useAuth'

export default function Login() {
  const { login, isAuthenticated, bootstrapping } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [form, setForm] = useState({ email: '', password: '' })
  const [loading, setLoading] = useState(false)

  if (!bootstrapping && isAuthenticated) {
    return <Navigate to={location.state?.from?.pathname || '/analyzer'} replace />
  }

  const handleSubmit = async event => {
    event.preventDefault()
    if (!form.email.trim() || !form.password) {
      toast.error('Enter your email and password')
      return
    }

    setLoading(true)
    try {
      await login(form.email, form.password)
      toast.success('Welcome back')
      navigate(location.state?.from?.pathname || '/analyzer', { replace: true })
    } catch (error) {
      toast.error(error.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell
      eyebrow="Welcome Back"
      title="Log in to continue your prep flow."
      description="Pick up your resume reviews, quizzes, mock interviews, and learning plans from the same account."
      footerText="Need an account?"
      footerLinkText="Create one"
      footerTo="/signup"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-2 block text-sm font-semibold text-slate-700">Email</label>
          <input
            type="email"
            value={form.email}
            onChange={event => setForm(prev => ({ ...prev, email: event.target.value }))}
            className="w-full rounded-[1.4rem] border border-slate-200 bg-slate-50/90 px-4 py-3 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-300"
            placeholder="you@example.com"
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-semibold text-slate-700">Password</label>
          <input
            type="password"
            value={form.password}
            onChange={event => setForm(prev => ({ ...prev, password: event.target.value }))}
            className="w-full rounded-[1.4rem] border border-slate-200 bg-slate-50/90 px-4 py-3 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-300"
            placeholder="Enter your password"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-[1.4rem] bg-gradient-to-r from-sky-500 via-blue-500 to-indigo-500 px-5 py-4 text-sm font-semibold text-white shadow-[0_18px_44px_-24px_rgba(59,130,246,0.7)] disabled:opacity-60"
        >
          {loading ? 'Logging In...' : 'Log In'}
        </button>
      </form>
    </AuthShell>
  )
}
