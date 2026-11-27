import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Eye,
  Loader2,
  Mail,
  Plus,
  Send,
  Users,
  X,
} from 'lucide-react';
import { Project, User, UserRole } from '../types';
import * as api from '../lib/api';

interface ProjectSummaryDigestCardProps {
  project: Project;
  currentUser: User;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const ProjectSummaryDigestCard: React.FC<ProjectSummaryDigestCardProps> = ({
  project,
  currentUser,
}) => {
  const isAdmin = currentUser.role === UserRole.ADMIN;
  const [digestData, setDigestData] = useState<api.ProjectDigestResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'info' | 'error';
    text: string;
  } | null>(null);

  const loadDigest = async () => {
    setIsLoading(true);
    try {
      const data = await api.fetchProjectDigest(project.id);
      setDigestData(data);
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text: err?.message || 'Unable to load daily digest settings.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadDigest();
  }, [project.id]);

  const handleToggleEnabled = async () => {
    if (!digestData) return;
    setIsSaving(true);
    setFeedback(null);
    try {
      const updated = await api.updateProjectDigestConfig(project.id, {
        enabled: !digestData.config.enabled,
      });
      setDigestData(updated);
      setFeedback({
        type: 'success',
        text: updated.config.enabled
          ? 'Daily Project Summary digest enabled.'
          : 'Daily Project Summary digest paused.',
      });
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text: err?.message || 'Failed to update digest schedule.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleChangeHour = async (hour: number) => {
    if (!digestData) return;
    setIsSaving(true);
    setFeedback(null);
    try {
      const updated = await api.updateProjectDigestConfig(project.id, {
        sendHourUtc: hour,
      });
      setDigestData(updated);
      setFeedback({
        type: 'success',
        text: `Daily digest scheduled for ${String(hour).padStart(2, '0')}:00 UTC.`,
      });
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text: err?.message || 'Failed to update send time.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddStakeholder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!digestData) return;
    const candidate = newEmail.trim().toLowerCase();
    if (!EMAIL_PATTERN.test(candidate)) {
      setFeedback({
        type: 'error',
        text: 'Please enter a valid stakeholder email address.',
      });
      return;
    }
    if (digestData.config.stakeholderEmails.includes(candidate)) {
      setNewEmail('');
      return;
    }

    setIsSaving(true);
    setFeedback(null);
    try {
      const nextList = [...digestData.config.stakeholderEmails, candidate];
      const updated = await api.updateProjectDigestConfig(project.id, {
        stakeholderEmails: nextList,
      });
      setDigestData(updated);
      setNewEmail('');
      setFeedback({
        type: 'success',
        text: `Added ${candidate} to project summary recipients.`,
      });
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text: err?.message || 'Could not add stakeholder email.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleRemoveStakeholder = async (emailToRemove: string) => {
    if (!digestData) return;
    setIsSaving(true);
    setFeedback(null);
    try {
      const nextList = digestData.config.stakeholderEmails.filter(
        (email) => email !== emailToRemove
      );
      const updated = await api.updateProjectDigestConfig(project.id, {
        stakeholderEmails: nextList,
      });
      setDigestData(updated);
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text: err?.message || 'Failed to remove stakeholder.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleSendNow = async () => {
    setIsSending(true);
    setFeedback(null);
    try {
      const res = await api.sendProjectDigestNow(project.id);
      await loadDigest();
      if (res.sentCount > 0) {
        setFeedback({
          type: 'success',
          text: `Sent Project Summary to ${res.sentCount} stakeholder${
            res.sentCount === 1 ? '' : 's'
          } via ${res.provider}.`,
        });
      } else if (!res.configuredProviderAvailable) {
        setFeedback({
          type: 'info',
          text: `Digest compiled for ${res.recipients.join(
            ', '
          )}. Configure RESEND_API_KEY in server secrets to deliver emails live.`,
        });
      } else {
        setFeedback({
          type: 'error',
          text: 'Could not deliver summary email. Check your Resend domain/API key settings.',
        });
      }
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text: err?.message || 'Failed to dispatch summary email.',
      });
    } finally {
      setIsSending(false);
    }
  };

  const customSet = new Set(digestData?.config.stakeholderEmails || []);

  return (
    <>
      <section
        aria-label="Project Summary Email Digest"
        className="bg-white dark:bg-navy-900 rounded-2xl p-6 border border-slate-200 dark:border-navy-800 shadow-sm space-y-4"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-blue-50 dark:bg-cobalt-500/10 text-blue-600 dark:text-cobalt-400">
              <Mail size={18} />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 dark:text-white text-base">
                Daily Project Summary
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                React Email &amp; Resend digest for stakeholders
              </p>
            </div>
          </div>

          {digestData && (
            <button
              type="button"
              disabled={isSaving}
              onClick={handleToggleEnabled}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                digestData.config.enabled
                  ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                  : 'bg-slate-100 dark:bg-navy-800 text-slate-600 dark:text-slate-400'
              }`}
            >
              {digestData.config.enabled ? 'Daily Active' : 'Paused'}
            </button>
          )}
        </div>

        {feedback && (
          <div
            role="status"
            className={`p-3 rounded-xl border text-xs flex items-start gap-2 ${
              feedback.type === 'success'
                ? 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                : feedback.type === 'info'
                ? 'bg-blue-50 dark:bg-blue-500/10 border-blue-200 dark:border-blue-500/30 text-blue-700 dark:text-blue-300'
                : 'bg-rose-50 dark:bg-rose-500/10 border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300'
            }`}
          >
            {feedback.type === 'error' ? (
              <AlertCircle size={14} className="mt-0.5 shrink-0" />
            ) : (
              <CheckCircle2 size={14} className="mt-0.5 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        {isLoading ? (
          <div className="py-6 flex items-center justify-center text-slate-400 text-xs gap-2">
            <Loader2 size={16} className="animate-spin" />
            <span>Loading summary digest...</span>
          </div>
        ) : digestData ? (
          <>
            {/* Quick Digest Metrics */}
            <div className="grid grid-cols-3 gap-2">
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-navy-950/60 border border-slate-200/70 dark:border-navy-800 text-center">
                <div className="text-sm font-bold text-slate-900 dark:text-white">
                  {digestData.summary.recentActivity.length}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  Updates
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-navy-950/60 border border-slate-200/70 dark:border-navy-800 text-center">
                <div className="text-sm font-bold text-slate-900 dark:text-white">
                  {digestData.summary.pendingTasks.length}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  Pending Tasks
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-navy-950/60 border border-slate-200/70 dark:border-navy-800 text-center">
                <div className="text-sm font-bold text-slate-900 dark:text-white">
                  {digestData.resolvedStakeholders.length}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  Stakeholders
                </div>
              </div>
            </div>

            {/* Schedule Selector */}
            <div className="flex items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-navy-950/50 px-3 py-2 rounded-xl border border-slate-200/70 dark:border-navy-800">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <Clock size={14} className="text-slate-400" />
                Daily send time
              </span>
              <select
                value={digestData.config.sendHourUtc}
                disabled={isSaving}
                onChange={(e) => handleChangeHour(Number(e.target.value))}
                className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-700 rounded-lg px-2 py-1 text-xs font-semibold text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500"
              >
                {[6, 7, 8, 9, 12, 15, 18, 20].map((hr) => (
                  <option key={hr} value={hr}>
                    {String(hr).padStart(2, '0')}:00 UTC
                  </option>
                ))}
              </select>
            </div>

            {/* Stakeholder Recipients */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-700 dark:text-slate-300 inline-flex items-center gap-1.5">
                  <Users size={13} className="text-slate-400" />
                  Stakeholder Recipients
                </span>
                {digestData.config.lastSentDate && (
                  <span className="text-[11px] text-slate-400">
                    Last sent {digestData.config.lastSentDate}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {digestData.resolvedStakeholders.map((email) => {
                  const isRemovable = customSet.has(email);
                  return (
                    <span
                      key={email}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-navy-950 border border-slate-200 dark:border-navy-800 text-[11px] font-medium text-slate-700 dark:text-slate-300"
                    >
                      <span className="truncate max-w-[190px]">{email}</span>
                      {isRemovable && (
                        <button
                          type="button"
                          onClick={() => handleRemoveStakeholder(email)}
                          disabled={isSaving}
                          aria-label={`Remove ${email}`}
                          className="text-slate-400 hover:text-rose-500 transition-colors"
                        >
                          <X size={12} />
                        </button>
                      )}
                    </span>
                  );
                })}
              </div>

              <form onSubmit={handleAddStakeholder} className="flex gap-2 pt-1">
                <input
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="Add stakeholder email..."
                  className="flex-1 min-w-0 bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-navy-700 rounded-xl px-3 py-1.5 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:ring-2 focus:ring-blue-500 outline-none"
                />
                <button
                  type="submit"
                  disabled={isSaving || !newEmail.trim()}
                  className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-navy-800 hover:bg-slate-200 dark:hover:bg-navy-700 text-slate-700 dark:text-slate-200 text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-50 transition-colors"
                >
                  <Plus size={14} />
                  <span>Add</span>
                </button>
              </form>
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setIsPreviewOpen(true)}
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-950 hover:bg-slate-50 dark:hover:bg-navy-800 text-slate-700 dark:text-slate-200 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <Eye size={14} />
                <span>Preview Digest</span>
              </button>
              <button
                type="button"
                disabled={isSending}
                onClick={handleSendNow}
                className="px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 shadow-sm shadow-blue-600/20 disabled:opacity-60 transition-colors"
              >
                {isSending ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <Send size={14} />
                )}
                <span>{isSending ? 'Sending...' : 'Send Summary'}</span>
              </button>
            </div>

            {!isAdmin && (
              <p className="text-[11px] text-slate-400 dark:text-slate-500">
                Includes all configured stakeholders and studio leads for transparency.
              </p>
            )}
          </>
        ) : null}
      </section>

      {/* Safe React Email Digest Preview Modal */}
      {isPreviewOpen && digestData && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Project Summary Email Preview"
        >
          <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-700 rounded-2xl max-w-2xl w-full max-h-[85vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-navy-800 flex items-center justify-between">
              <div>
                <h4 className="text-base font-bold text-slate-900 dark:text-white">
                  Project Summary Email Preview
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Recipients: {digestData.resolvedStakeholders.join(', ')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsPreviewOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-navy-800 transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5 bg-slate-50 dark:bg-navy-950">
              <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-navy-800 bg-white dark:bg-navy-900 shadow-sm">
                <div className="bg-slate-950 px-6 py-5 border-b-2 border-blue-600">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-blue-400">
                    Bonniface AI &amp; Data Science &bull; Daily Project Summary
                  </div>
                  <h5 className="text-lg font-bold text-white mt-1">
                    {digestData.summary.projectTitle}
                  </h5>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {digestData.summary.digestDateLabel} &bull; Client:{' '}
                    {digestData.summary.clientName}
                  </p>
                </div>

                <div className="p-6 space-y-5">
                  <div className="grid grid-cols-3 gap-3 bg-slate-50 dark:bg-navy-950 p-3.5 rounded-xl border border-slate-200 dark:border-navy-800">
                    <div>
                      <div className="text-[11px] font-semibold uppercase text-slate-500">
                        Progress
                      </div>
                      <div className="text-lg font-bold text-blue-600 dark:text-blue-400">
                        {digestData.summary.progressPercent}%
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {digestData.summary.completedPhasesCount} /{' '}
                        {digestData.summary.totalPhasesCount} phases
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] font-semibold uppercase text-slate-500">
                        Status
                      </div>
                      <div className="text-sm font-bold text-slate-900 dark:text-white mt-1">
                        {digestData.summary.projectStatus}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {digestData.summary.serviceType}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] font-semibold uppercase text-slate-500">
                        Deadline
                      </div>
                      <div className="text-sm font-bold text-slate-900 dark:text-white mt-1">
                        {digestData.summary.deadline}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        ${digestData.summary.budget.toLocaleString()}
                      </div>
                    </div>
                  </div>

                  <div>
                    <h6 className="text-sm font-bold text-slate-900 dark:text-white mb-1">
                      Recent Activity ({digestData.summary.recentActivity.length})
                    </h6>
                    <p className="text-xs text-slate-500 mb-3">
                      {digestData.summary.windowLabel}
                    </p>
                    <div className="space-y-2">
                      {digestData.summary.recentActivity.length === 0 ? (
                        <div className="p-3 rounded-xl border border-dashed border-slate-200 dark:border-navy-700 text-xs text-slate-500">
                          No new updates logged in this digest window.
                        </div>
                      ) : (
                        digestData.summary.recentActivity.map((item) => (
                          <div
                            key={item.id}
                            className="p-3 rounded-xl bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-navy-800"
                          >
                            <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1">
                              <span className="font-bold uppercase text-blue-600 dark:text-blue-400">
                                {item.category}
                              </span>
                              <span>
                                {item.actor} &bull; {item.timestampLabel}
                              </span>
                            </div>
                            <div className="text-xs font-semibold text-slate-900 dark:text-white">
                              {item.title}
                            </div>
                            <div className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                              {item.detail}
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  <div>
                    <h6 className="text-sm font-bold text-slate-900 dark:text-white mb-2">
                      Pending Tasks &amp; Milestones (
                      {digestData.summary.pendingTasks.length})
                    </h6>
                    <div className="space-y-2">
                      {digestData.summary.pendingTasks.length === 0 ? (
                        <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                          All scheduled milestones are completed.
                        </div>
                      ) : (
                        digestData.summary.pendingTasks.map((task) => (
                          <div
                            key={task.id}
                            className="p-3 rounded-xl border border-slate-200 dark:border-navy-800 border-l-4 border-l-blue-600 bg-white dark:bg-navy-900"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-slate-900 dark:text-white">
                                {task.title}
                              </span>
                              <span className="text-[11px] font-semibold text-blue-600 dark:text-blue-400">
                                {task.status}
                              </span>
                            </div>
                            {task.description && (
                              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                                {task.description}
                              </p>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-slate-200 dark:border-navy-800 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setIsPreviewOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-navy-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-navy-800 transition-colors"
              >
                Close
              </button>
              <button
                type="button"
                disabled={isSending}
                onClick={async () => {
                  await handleSendNow();
                  setIsPreviewOpen(false);
                }}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
              >
                <Send size={14} />
                <span>Send via Resend</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default ProjectSummaryDigestCard;
