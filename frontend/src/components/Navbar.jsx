import { NavLink } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'

const links = [
  { to: '/', label: 'Home' },
  { to: '/analyzer', label: 'Resume Analyzer' },
  { to: '/quiz', label: 'Skill Quiz' },
  { to: '/interview', label: 'AI Interviewer' },
  { to: '/learning-path', label: 'Learning Path' },
]

export default function Navbar() {
  const { isAuthenticated, logout, user } = useAuth()

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 px-4 pt-4">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 rounded-[1.6rem] border border-white/70 bg-white/72 px-5 py-3 shadow-[0_22px_55px_-28px_rgba(15,23,42,0.45)] backdrop-blur-xl">
        <NavLink to="/" className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-500 via-teal-500 to-amber-400 text-sm font-black text-white shadow-[0_10px_26px_-14px_rgba(14,165,233,0.8)]">
            SG
          </div>
          <div>
            <div className="text-[10px] font-bold uppercase tracking-[0.26em] text-slate-400">Career OS</div>
            <div className="text-base font-black tracking-[-0.03em] text-slate-900">SkillGap AI</div>
          </div>
        </NavLink>

        <div className="hidden items-center gap-1 rounded-2xl bg-slate-50/90 p-1.5 lg:flex">
          {links.map(({ to, label }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `rounded-xl px-4 py-2 text-sm font-semibold transition-all duration-200 ${
                  isActive
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500 hover:bg-white/70 hover:text-slate-900'
                }`
              }
            >
              {label}
            </NavLink>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {isAuthenticated ? (
            <>
              <div className="hidden rounded-full border border-sky-100 bg-sky-50 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.18em] text-sky-700 md:block">
                {user?.name || 'Signed In'}
              </div>
              <button
                type="button"
                onClick={logout}
                className="rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-bold uppercase tracking-[0.18em] text-slate-700 transition hover:border-slate-300 hover:text-slate-900"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <NavLink
                to="/login"
                className="rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-bold uppercase tracking-[0.18em] text-slate-700 transition hover:border-slate-300 hover:text-slate-900"
              >
                Login
              </NavLink>
              <NavLink
                to="/signup"
                className="rounded-full border border-sky-100 bg-sky-50 px-4 py-2 text-xs font-bold uppercase tracking-[0.18em] text-sky-700 transition hover:bg-sky-100"
              >
                Sign Up
              </NavLink>
            </>
          )}
        </div>
      </div>
    </nav>
  )
}
