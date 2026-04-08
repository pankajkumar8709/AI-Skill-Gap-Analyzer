import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'

export default function ProtectedRoute() {
  const { bootstrapping, isAuthenticated } = useAuth()
  const location = useLocation()

  if (bootstrapping) {
    return (
      <div className="min-h-screen bg-[linear-gradient(180deg,_#f8fafc_0%,_#eef2ff_100%)] pt-28 pb-16">
        <div className="mx-auto flex max-w-3xl items-center justify-center px-6">
          <div className="rounded-[2rem] border border-white/70 bg-white/82 px-8 py-12 text-center shadow-[0_24px_68px_-36px_rgba(15,23,42,0.34)] backdrop-blur">
            <div className="text-[11px] font-bold uppercase tracking-[0.28em] text-sky-600">Authenticating</div>
            <h1 className="mt-3 text-3xl font-black tracking-[-0.04em] text-slate-950">Checking your session</h1>
            <p className="mt-3 text-sm leading-7 text-slate-500">We’re making sure your login is still valid before loading the app.</p>
          </div>
        </div>
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  return <Outlet />
}
