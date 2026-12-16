import { Link } from 'react-router-dom';
import { ArrowRight, LogIn, UserPlus } from 'lucide-react';

export interface DocumentAccessNoticeProps {
  loginHref: string;
  registerHref: string;
  title?: string;
  message?: string;
}

/**
 * Registration-forward notice shown to anonymous visitors on document library
 * pages. Both auth links preserve the selected document through login/sign-up.
 */
export default function DocumentAccessNotice({
  loginHref,
  registerHref,
  title = 'Unlock every catalogue and planning guide',
  message = 'Create a free SchoolMart account to download full PDFs. Your selected document is kept ready when you sign in or register.',
}: DocumentAccessNoticeProps) {
  return (
    <aside className="flex flex-col gap-5 rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50/80 to-slate-50 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
      <div className="flex items-start gap-4">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-cm-blue text-white shadow-sm">
          <UserPlus className="h-5 w-5" aria-hidden="true" />
        </div>
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-cm-blue">Free account access</p>
          <h2 className="mt-1 text-lg font-bold tracking-tight text-cm-blue-dark">{title}</h2>
          <p className="mt-1 max-w-2xl text-sm leading-relaxed text-slate-600">{message}</p>
        </div>
      </div>
      <div className="flex shrink-0 flex-col gap-2.5 sm:flex-row">
        <Link
          to={registerHref}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-cm-blue px-5 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-cm-blue-dark"
        >
          Create free account
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
        <Link
          to={loginHref}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-cm-blue bg-white px-5 py-2.5 text-sm font-semibold text-cm-blue transition-colors hover:bg-blue-50"
        >
          <LogIn className="h-4 w-4" aria-hidden="true" />
          Log in
        </Link>
      </div>
    </aside>
  );
}
