import { Link } from 'react-router-dom';
import { FileText, Send } from 'lucide-react';
import { protectedFileUrl } from '@/lib/protected-file-url';
import { isValidDocumentUrl } from '@/lib/document-library';

export interface ProtectedDocumentActionsProps {
  downloadLink?: string | null;
  loggedIn: boolean;
  loginHref: string;
  registerHref: string;
  onRequest?: () => void;
  requestHref?: string;
  requestLabel?: string;
}

const PRIMARY_CLASS =
  'inline-flex w-full items-center justify-center gap-2 rounded-lg bg-cm-blue px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-cm-blue-dark shadow-sm';
const REQUEST_CLASS =
  'inline-flex w-full items-center justify-center gap-2 rounded-lg bg-cm-yellow px-4 py-2.5 text-sm font-bold text-cm-blue-dark transition-colors hover:bg-yellow-400 shadow-sm';

/**
 * Renders the download/request action for a public document card.
 * Anonymous visitors never receive a PDF URL in the DOM; they are sent to
 * login or registration with the current selection preserved.
 */
export default function ProtectedDocumentActions({
  downloadLink,
  loggedIn,
  loginHref,
  registerHref,
  onRequest,
  requestHref = '/contact-us',
  requestLabel = 'Request document',
}: ProtectedDocumentActionsProps) {
  const hasDocument = isValidDocumentUrl(downloadLink);

  if (hasDocument && !loggedIn) {
    return (
      <div className="space-y-2">
        <Link to={loginHref} className={PRIMARY_CLASS}>
          <FileText className="h-4 w-4" aria-hidden="true" />
          Log in to download
        </Link>
        <Link
          to={registerHref}
          className="block text-center text-xs font-semibold text-cm-blue transition-colors hover:text-cm-blue-dark hover:underline"
        >
          New to SchoolMart? Create a free account
        </Link>
      </div>
    );
  }

  if (hasDocument) {
    return (
      <a
        href={protectedFileUrl(downloadLink)}
        target="_blank"
        rel="noopener noreferrer"
        className={PRIMARY_CLASS}
      >
        <FileText className="h-4 w-4" aria-hidden="true" />
        Download PDF
      </a>
    );
  }

  if (onRequest) {
    return (
      <button type="button" onClick={onRequest} className={REQUEST_CLASS}>
        <Send className="h-4 w-4" aria-hidden="true" />
        {requestLabel}
      </button>
    );
  }

  return (
    <Link to={requestHref} className={REQUEST_CLASS}>
      <Send className="h-4 w-4" aria-hidden="true" />
      {requestLabel}
    </Link>
  );
}
