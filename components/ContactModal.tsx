import React, { useState, useEffect } from 'react';
import { X, Loader2, CheckCircle2, AlertCircle, Send, Sparkles, Mail, Phone } from 'lucide-react';
import * as api from '../lib/api';
import { CONTACT_INFO } from '../constants';

interface ContactModalProps {
  isOpen: boolean;
  initialSource?: string;
  onClose: () => void;
  onOpenAuth?: () => void;
}

const SERVICE_OPTIONS = [
  'AI Integration',
  'Data Science & ML',
  'Creative Web Development',
  'Workflow Automation',
  'Technical Consulting',
];

const BUDGET_OPTIONS = [
  '$1,500 - $3,000',
  '$3,000 - $7,500',
  '$7,500 - $15,000',
  '$15,000+',
];

export const ContactModal: React.FC<ContactModalProps> = ({
  isOpen,
  initialSource = 'Start Project',
  onClose,
  onOpenAuth,
}) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [serviceType, setServiceType] = useState(SERVICE_OPTIONS[0]);
  const [budget, setBudget] = useState(BUDGET_OPTIONS[1]);
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim() || !email.trim() || !message.trim()) {
      setError('Please complete your name, email, and project summary.');
      return;
    }

    setIsSubmitting(true);
    try {
      await api.submitContactForm({
        name: name.trim(),
        email: email.trim(),
        company: company.trim() || undefined,
        serviceType,
        budget,
        message: message.trim(),
        source: initialSource,
      });
      setSubmitted(true);
    } catch (err: any) {
      setError(err?.message || 'Unable to submit your inquiry. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetAndClose = () => {
    setSubmitted(false);
    setError(null);
    setName('');
    setEmail('');
    setCompany('');
    setMessage('');
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="contact-modal-title"
      className="fixed inset-0 z-[100] flex items-center justify-center bg-navy-950/80 backdrop-blur-sm p-4"
    >
      <div className="bg-navy-900 border border-white/10 w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden relative max-h-[92vh] flex flex-col">
        <button
          type="button"
          onClick={resetAndClose}
          aria-label="Close project inquiry modal"
          className="absolute top-4 right-4 p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
        >
          <X size={20} />
        </button>

        <div className="p-6 md:p-8 overflow-y-auto">
          {submitted ? (
            <div className="text-center py-8 space-y-5">
              <div className="w-16 h-16 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto">
                <CheckCircle2 size={36} />
              </div>
              <h3 id="contact-modal-title" className="text-2xl font-bold text-white">
                Inquiry Received
              </h3>
              <p className="text-slate-300 text-sm leading-relaxed max-w-sm mx-auto">
                Thanks, {name}. Your {serviceType} brief has been saved and Bonniface will respond to {email} within one business day.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
                {onOpenAuth && (
                  <button
                    type="button"
                    onClick={() => {
                      resetAndClose();
                      onOpenAuth();
                    }}
                    className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold transition-colors"
                  >
                    Sign In to Client Portal
                  </button>
                )}
                <button
                  type="button"
                  onClick={resetAndClose}
                  className="px-5 py-2.5 bg-white/10 hover:bg-white/20 text-white rounded-xl text-sm font-semibold transition-colors"
                >
                  Back to Page
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="mb-6">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-blue-400 mb-2">
                  <Sparkles size={14} />
                  <span>{initialSource}</span>
                </div>
                <h3 id="contact-modal-title" className="text-2xl font-bold text-white">
                  Tell Us About Your Project
                </h3>
                <p className="text-sm text-slate-400 mt-1">
                  Share your goals and timeline, or reach Bonniface directly:
                </p>
                <div className="flex flex-wrap gap-2 mt-3">
                  <a
                    href={CONTACT_INFO.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 hover:bg-emerald-500/20 text-xs font-medium transition-colors"
                  >
                    <Phone size={12} />
                    <span>WhatsApp {CONTACT_INFO.phoneDisplay}</span>
                  </a>
                  <a
                    href={CONTACT_INFO.mailtoUrl}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-400 hover:bg-blue-500/20 text-xs font-medium transition-colors"
                  >
                    <Mail size={12} />
                    <span>{CONTACT_INFO.email}</span>
                  </a>
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm flex items-start gap-2"
                >
                  <AlertCircle size={16} className="shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="contact-name" className="block text-xs font-medium text-slate-400 mb-1">
                      Full Name *
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Alex Rivera"
                      className="w-full bg-navy-950 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label htmlFor="contact-email" className="block text-xs font-medium text-slate-400 mb-1">
                      Work Email *
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="alex@company.com"
                      className="w-full bg-navy-950 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="contact-service" className="block text-xs font-medium text-slate-400 mb-1">
                      Service Area
                    </label>
                    <select
                      id="contact-service"
                      value={serviceType}
                      onChange={(e) => setServiceType(e.target.value)}
                      className="w-full bg-navy-950 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      {SERVICE_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="contact-budget" className="block text-xs font-medium text-slate-400 mb-1">
                      Estimated Budget
                    </label>
                    <select
                      id="contact-budget"
                      value={budget}
                      onChange={(e) => setBudget(e.target.value)}
                      className="w-full bg-navy-950 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      {BUDGET_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="contact-company" className="block text-xs font-medium text-slate-400 mb-1">
                    Company / Organization (optional)
                  </label>
                  <input
                    id="contact-company"
                    type="text"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="Acme Labs"
                    className="w-full bg-navy-950 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label htmlFor="contact-message" className="block text-xs font-medium text-slate-400 mb-1">
                    Project Scope & Timeline *
                  </label>
                  <textarea
                    id="contact-message"
                    required
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Describe your product goals, data sources, or AI integration needs..."
                    className="w-full bg-navy-950 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                  />
                </div>

                <div className="flex flex-col sm:flex-row gap-3 pt-2">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-semibold py-3 px-5 rounded-xl flex items-center justify-center gap-2 transition-colors shadow-lg shadow-blue-600/20"
                  >
                    {isSubmitting ? (
                      <Loader2 className="animate-spin" size={18} />
                    ) : (
                      <>
                        <Send size={16} />
                        <span>Submit Project Inquiry</span>
                      </>
                    )}
                  </button>
                  {onOpenAuth && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenAuth();
                      }}
                      className="px-4 py-3 bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 rounded-xl text-sm font-medium transition-colors"
                    >
                      Client Sign In
                    </button>
                  )}
                </div>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
