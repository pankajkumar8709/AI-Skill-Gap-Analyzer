import { Link } from 'react-router-dom'

export default function AuthShell({ eyebrow, title, description, footerText, footerLinkText, footerTo, children }) {
  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(14,165,233,0.12),_transparent_26%),radial-gradient(circle_at_86%_12%,_rgba(16,185,129,0.14),_transparent_22%),linear-gradient(180deg,_#f8fafc_0%,_#eef2ff_48%,_#f0fdfa_100%)] pt-28 pb-16">
      <div className="mx-auto grid max-w-6xl gap-8 px-6 lg:grid-cols-[0.92fr_1.08fr]">
        <div className="rounded-[2rem] border border-white/70 bg-white/82 p-6 shadow-[0_24px_68px_-36px_rgba(15,23,42,0.34)] backdrop-blur">
          <div className="text-[11px] font-bold uppercase tracking-[0.28em] text-sky-600">{eyebrow}</div>
          <h1 className="mt-3 text-4xl font-black tracking-[-0.04em] text-slate-950">{title}</h1>
          <p className="mt-4 max-w-xl text-sm leading-7 text-slate-600">{description}</p>

          <div className="mt-8">{children}</div>

          <p className="mt-6 text-sm text-slate-500">
            {footerText}{' '}
            <Link to={footerTo} className="font-semibold text-sky-700 hover:text-sky-900">
              {footerLinkText}
            </Link>
          </p>
        </div>

        <div className="grid gap-4 self-start md:grid-cols-3 lg:grid-cols-1">
          {[
            ['Private workspace', 'Your quiz, interview, and roadmap sessions stay tied to your account.'],
            ['JWT session', 'The frontend keeps you signed in and sends your token automatically.'],
            ['Safe by default', 'Passwords are hashed with bcrypt and protected APIs reject anonymous access.'],
          ].map(([heading, copy], index) => (
            <div
              key={heading}
              className={`rounded-[1.7rem] border p-5 ${
                index === 0
                  ? 'border-sky-100 bg-sky-50'
                  : index === 1
                    ? 'border-emerald-100 bg-emerald-50'
                    : 'border-violet-100 bg-violet-50'
              }`}
            >
              <div className="text-lg font-bold text-slate-900">{heading}</div>
              <p className="mt-2 text-sm leading-7 text-slate-600">{copy}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
