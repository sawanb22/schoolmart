import { useEffect, useState } from 'react';
import { CheckCircle, Send, X } from 'lucide-react';
import api from '@/api/client';
import LoginGate from '@/components/common/LoginGate';
import { getUserSession } from '@/lib/auth-session';

export interface DocumentRequestTarget {
  title: string;
  slug?: string;
}

export interface DocumentRequestModalProps {
  target: DocumentRequestTarget | null;
  onClose: () => void;
  kind?: 'catalogue' | 'guide';
}

export default function DocumentRequestModal({
  target,
  onClose,
  kind = 'catalogue',
}: DocumentRequestModalProps) {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    institution: '',
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (!target) return;
    const user = getUserSession();
    setFormData({
      name: user?.name || '',
      email: user?.email || '',
      phone: user?.phone || '',
      institution: user?.institution || '',
      message: `Please share the ${kind} for "${target.title}".`,
    });
    setSubmitted(false);
    setFormError('');
  }, [target, kind]);

  if (!target) return null;

  const label = kind === 'guide' ? 'Guide' : 'Catalogue';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError('');
    try {
      await api.post('/contact', {
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
        institution: formData.institution,
        subject: `${label} Request: ${target.title}`,
        message: formData.message,
      });
      setSubmitted(true);
    } catch (err: unknown) {
      const responseError = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
      setFormError(responseError || 'Failed to submit your request. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={`Request ${label}`}
    >
      <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl">
        <div className="flex items-start justify-between border-b border-slate-100 p-6">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-cm-blue">Request Custom Solution</span>
            <h2 className="text-lg font-bold text-slate-950">Request {label}</h2>
            <p className="mt-1 text-sm font-medium text-slate-500">{target.title}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6">
          {submitted ? (
            <div className="rounded-xl border border-green-200 bg-green-50 p-5 text-center">
              <CheckCircle className="mx-auto mb-2 h-8 w-8 text-green-600" />
              <h3 className="text-sm font-bold text-green-900">Thank you for your request!</h3>
              <p className="mt-1 text-xs text-green-700">
                Our team has received your enquiry for <strong>{target.title}</strong> and will email the {kind} to you shortly.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-4 inline-flex items-center justify-center rounded-lg bg-green-600 px-4 py-2 text-xs font-semibold text-white hover:bg-green-700"
              >
                Close
              </button>
            </div>
          ) : (
            <LoginGate
              title="Please log in to continue"
              message={`Create a free account or log in to request this ${kind}.`}
            >
              <form onSubmit={handleSubmit} className="space-y-4">
                {formError && (
                  <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600">
                    {formError}
                  </div>
                )}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">Full Name *</label>
                    <input
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-cm-blue focus:outline-none focus:ring-1 focus:ring-cm-blue"
                      required
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="Enter your name"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">Email *</label>
                    <input
                      type="email"
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-cm-blue focus:outline-none focus:ring-1 focus:ring-cm-blue"
                      required
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      placeholder="your.email@example.com"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">Phone *</label>
                    <input
                      type="tel"
                      pattern="(?:\+?91[\s\-]?)?0?[0-9\s\-]{10,14}"
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-cm-blue focus:outline-none focus:ring-1 focus:ring-cm-blue"
                      required
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      placeholder="+91 98765 43210"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">Institution / Organisation</label>
                    <input
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-cm-blue focus:outline-none focus:ring-1 focus:ring-cm-blue"
                      value={formData.institution}
                      onChange={(e) => setFormData({ ...formData, institution: e.target.value })}
                      placeholder="School / College / Organization"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">Requirements / Message *</label>
                  <textarea
                    className="min-h-[90px] w-full resize-none rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-cm-blue focus:outline-none focus:ring-1 focus:ring-cm-blue"
                    required
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-cm-blue px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-cm-blue-dark disabled:opacity-60"
                >
                  <Send className="h-4 w-4" />
                  {submitting ? 'Submitting Request...' : `Send ${label} Request`}
                </button>
              </form>
            </LoginGate>
          )}
        </div>
      </div>
    </div>
  );
}
