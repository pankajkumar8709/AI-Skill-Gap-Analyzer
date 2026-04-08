import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import AuthShell from '../components/AuthShell'
import { useAuth } from '../hooks/useAuth'

export default function Signup() {
  const { signup, isAuthenticated, bootstrapping } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' })
  const [loading, setLoading] = useState(false)

  if (!bootstrapping && isAuthenticated) {
    return <Navigate to="/analyzer" replace />
  }

  const handleSubmit = async event => {
    event.preventDefault()
    if (!form.name.trim() || !form.email.trim() || !form.password || !form.confirmPassword) {
      toast.error('Fill out all fields')
      return
    }
    if (form.password !== form.confirmPassword) {
      toast.error('Passwords do not match')
      return
    }

    setLoading(true)
    try {
      await signup(form.name, form.email, form.password)
      toast.success('Account created successfully')
      navigate('/analyzer', { replace: true })
    } catch (error) {
      toast.error(error.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell
      eyebrow="Create Account"
      title="Start a private AI prep workspace."
      description="Set up your account once and keep every quiz, interview session, and roadmap linked to your profile."
      footerText="Already have an account?"
      footerLinkText="Log in"
      footerTo="/login"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-2 block text-sm font-semibold text-slate-700">Full Name</label>
          <input
            type="text"
            value={form.name}
            onChange={event => setForm(prev => ({ ...prev, name: event.target.value }))}
            className="w-full rounded-[1.4rem] border border-slate-200 bg-slate-50/90 px-4 py-3 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-300"
            placeholder="Your name"
          />
        </div>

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

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-700">Password</label>
            <input
              type="password"
              value={form.password}
              onChange={event => setForm(prev => ({ ...prev, password: event.target.value }))}
              className="w-full rounded-[1.4rem] border border-slate-200 bg-slate-50/90 px-4 py-3 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-300"
              placeholder="Minimum 8 characters"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-700">Confirm Password</label>
            <input
              type="password"
              value={form.confirmPassword}
              onChange={event => setForm(prev => ({ ...prev, confirmPassword: event.target.value }))}
              className="w-full rounded-[1.4rem] border border-slate-200 bg-slate-50/90 px-4 py-3 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-300"
              placeholder="Repeat your password"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-[1.4rem] bg-gradient-to-r from-sky-500 via-blue-500 to-indigo-500 px-5 py-4 text-sm font-semibold text-white shadow-[0_18px_44px_-24px_rgba(59,130,246,0.7)] disabled:opacity-60"
        >
          {loading ? 'Creating Account...' : 'Create Account'}
        </button>
      </form>
    </AuthShell>
  )
}
