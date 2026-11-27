import React, { useMemo, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  FileText,
  MessageSquare,
  PlusCircle,
  RefreshCw,
  Trash2,
  UploadCloud,
  ArrowUpDown,
  ExternalLink,
} from 'lucide-react';
import { ChatSession, Project, User, UserRole } from '../types';

export type ActivityCategory = 'update' | 'message' | 'upload';

export interface ProjectActivityEvent {
  id: string;
  category: ActivityCategory;
  title: string;
  detail: string;
  actor: string;
  timestampIso: string;
  displayTime: string;
  phaseId?: string;
}

interface ProjectActivityFeedProps {
  project: Project;
  currentUser: User;
  chatSessions?: ChatSession[];
  liveEvents?: ProjectActivityEvent[];
  onSelectPhase?: (phaseId: string) => void;
  onOpenMessages?: () => void;
}

type FeedFilter = 'ALL' | ActivityCategory;

function safeTimestampMs(value?: string): number {
  if (!value) return 0;
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? 0 : parsed;
}

function formatActivityTime(value?: string, fallback?: string): string {
  if (!value) return fallback || 'Recently';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return fallback || value;

  const now = new Date();
  const diffMs = now.getTime() - parsed.getTime();
  const diffMins = Math.floor(diffMs / 60000);

  if (diffMins >= 0 && diffMins < 1) return 'Just now';
  if (diffMins >= 1 && diffMins < 60) return `${diffMins}m ago`;

  const sameDay =
    parsed.getDate() === now.getDate() &&
    parsed.getMonth() === now.getMonth() &&
    parsed.getFullYear() === now.getFullYear();

  if (sameDay) {
    return `Today, ${parsed.toLocaleTimeString([], {
      hour: 'numeric',
      minute: '2-digit',
    })}`;
  }

  return parsed.toLocaleDateString([], {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

const ProjectActivityFeed: React.FC<ProjectActivityFeedProps> = ({
  project,
  currentUser,
  chatSessions = [],
  liveEvents = [],
  onSelectPhase,
  onOpenMessages,
}) => {
  const [filter, setFilter] = useState<FeedFilter>('ALL');
  const [showAll, setShowAll] = useState(false);

  const allEvents = useMemo(() => {
    const collected: ProjectActivityEvent[] = [...liveEvents];
    const liveFileIds = new Set(
      liveEvents
        .filter((e) => e.category === 'upload')
        .map((e) => e.id)
    );

    // 1. Document uploads recorded in project phases
    for (const phase of project.phases || []) {
      for (const file of phase.files || []) {
        const uploadKey = `file-${file.id}`;
        if (liveFileIds.has(uploadKey)) continue;
        collected.push({
          id: uploadKey,
          category: 'upload',
          title: `Uploaded ${file.name}`,
          detail: `Added deliverable to "${phase.title}"`,
          actor: file.uploadedBy || project.clientName || 'Team Member',
          timestampIso: file.date || project.lastUpdated || '',
          displayTime: formatActivityTime(file.date, file.date || 'Uploaded'),
          phaseId: phase.id,
        });
      }
    }

    // 2. Relevant chat messages (matching client thread for admin, or user's threads)
    const isAdmin = currentUser.role === UserRole.ADMIN;
    const clientLower = (project.clientName || '').trim().toLowerCase();
    const relevantSessions = isAdmin
      ? chatSessions.filter(
          (s) =>
            !clientLower ||
            s.participantName.toLowerCase().includes(clientLower) ||
            clientLower.includes(s.participantName.toLowerCase())
        )
      : chatSessions;

    const sessionsToRead =
      relevantSessions.length > 0 ? relevantSessions : chatSessions;

    for (const session of sessionsToRead) {
      for (const msg of session.messages || []) {
        const iso = msg.createdAt || session.lastMessageDate || '';
        const senderLabel =
          msg.senderId === currentUser.id
            ? currentUser.name
            : session.participantName;
        const preview = msg.content?.trim()
          ? msg.content.trim()
          : msg.attachments?.length
          ? `Shared attachment: ${msg.attachments[0].name}`
          : 'Sent a message';

        collected.push({
          id: `msg-${session.id}-${msg.id}`,
          category: 'message',
          title: `Message from ${senderLabel}`,
          detail: preview,
          actor: senderLabel,
          timestampIso: iso,
          displayTime: formatActivityTime(iso, msg.timestamp),
        });
      }
    }

    // 3. Baseline project & phase status milestones
    const completedPhases = (project.phases || []).filter(
      (p) => p.status === 'Completed'
    );
    const activePhases = (project.phases || []).filter(
      (p) => p.status === 'In Progress'
    );

    for (const phase of activePhases) {
      const hasLive = liveEvents.some(
        (e) => e.phaseId === phase.id && e.category === 'update'
      );
      if (!hasLive) {
        collected.push({
          id: `phase-active-${phase.id}`,
          category: 'update',
          title: `Phase in progress: ${phase.title}`,
          detail: phase.description || 'Active milestone currently underway.',
          actor: 'Bonniface Studio',
          timestampIso: phase.startDate || project.lastUpdated || '',
          displayTime: formatActivityTime(
            phase.startDate || project.lastUpdated,
            project.lastUpdated || 'Active'
          ),
          phaseId: phase.id,
        });
      }
    }

    for (const phase of completedPhases) {
      const hasLive = liveEvents.some(
        (e) => e.phaseId === phase.id && e.category === 'update'
      );
      if (!hasLive) {
        collected.push({
          id: `phase-done-${phase.id}`,
          category: 'update',
          title: `Milestone completed: ${phase.title}`,
          detail: phase.description || 'Phase marked as completed.',
          actor: 'Bonniface Studio',
          timestampIso: phase.endDate || project.lastUpdated || '',
          displayTime: formatActivityTime(
            phase.endDate || project.lastUpdated,
            project.lastUpdated || 'Completed'
          ),
          phaseId: phase.id,
        });
      }
    }

    collected.push({
      id: `project-status-${project.id}`,
      category: 'update',
      title: `Project status: ${project.status}`,
      detail: `${project.title} (${project.serviceType}) • Target deadline ${project.deadline}`,
      actor: project.clientName || 'Portal',
      timestampIso: project.lastUpdated || '',
      displayTime: formatActivityTime(
        project.lastUpdated,
        project.lastUpdated || 'Updated'
      ),
    });

    // Sort newest first, keeping live events first when timestamps tie
    return collected.sort((a, b) => {
      const tA = safeTimestampMs(a.timestampIso);
      const tB = safeTimestampMs(b.timestampIso);
      return tB - tA;
    });
  }, [project, currentUser, chatSessions, liveEvents]);

  const counts = useMemo(
    () => ({
      ALL: allEvents.length,
      update: allEvents.filter((e) => e.category === 'update').length,
      message: allEvents.filter((e) => e.category === 'message').length,
      upload: allEvents.filter((e) => e.category === 'upload').length,
    }),
    [allEvents]
  );

  const filteredEvents = useMemo(() => {
    const list =
      filter === 'ALL'
        ? allEvents
        : allEvents.filter((e) => e.category === filter);
    return showAll ? list : list.slice(0, 7);
  }, [allEvents, filter, showAll]);

  const totalMatching =
    filter === 'ALL' ? allEvents.length : counts[filter];

  const getEventStyle = (event: ProjectActivityEvent) => {
    if (event.category === 'upload') {
      return {
        icon: UploadCloud,
        badge:
          'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/30',
        label: 'Upload',
      };
    }
    if (event.category === 'message') {
      return {
        icon: MessageSquare,
        badge:
          'bg-purple-50 dark:bg-purple-500/15 text-purple-600 dark:text-purple-400 border-purple-200 dark:border-purple-500/30',
        label: 'Message',
      };
    }
    if (event.title.toLowerCase().includes('completed')) {
      return {
        icon: CheckCircle2,
        badge:
          'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/30',
        label: 'Update',
      };
    }
    if (event.title.toLowerCase().includes('added')) {
      return {
        icon: PlusCircle,
        badge:
          'bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-200 dark:border-blue-500/30',
        label: 'Update',
      };
    }
    if (event.title.toLowerCase().includes('removed')) {
      return {
        icon: Trash2,
        badge:
          'bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-500/30',
        label: 'Update',
      };
    }
    if (event.title.toLowerCase().includes('reordered')) {
      return {
        icon: ArrowUpDown,
        badge:
          'bg-amber-50 dark:bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-500/30',
        label: 'Update',
      };
    }
    return {
      icon: RefreshCw,
      badge:
        'bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-200 dark:border-blue-500/30',
      label: 'Update',
    };
  };

  return (
    <section
      aria-label="Project Activity Feed"
      className="bg-white dark:bg-navy-900 rounded-2xl p-6 border border-slate-200 dark:border-navy-800 shadow-sm space-y-5"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-blue-50 dark:bg-cobalt-500/10 text-blue-600 dark:text-cobalt-400">
            <Activity size={18} />
          </div>
          <div>
            <h3 className="font-bold text-slate-900 dark:text-white text-base">
              Activity Feed
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Timestamped updates, messages &amp; uploads
            </p>
          </div>
        </div>

        {onOpenMessages && (
          <button
            type="button"
            onClick={onOpenMessages}
            className="text-xs font-semibold text-blue-600 dark:text-cobalt-400 hover:underline inline-flex items-center gap-1"
          >
            <span>Open Chat</span>
            <ExternalLink size={12} />
          </button>
        )}
      </div>

      {/* Category Filters */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
        {(
          [
            { id: 'ALL', label: `All (${counts.ALL})` },
            { id: 'update', label: `Updates (${counts.update})` },
            { id: 'message', label: `Messages (${counts.message})` },
            { id: 'upload', label: `Uploads (${counts.upload})` },
          ] as { id: FeedFilter; label: string }[]
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
              filter === tab.id
                ? 'bg-blue-600 text-white'
                : 'bg-slate-100 dark:bg-navy-950 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Feed Timeline */}
      {filteredEvents.length === 0 ? (
        <div className="py-8 text-center text-xs text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-navy-950/40 rounded-xl border border-dashed border-slate-200 dark:border-navy-800">
          <FileText size={20} className="mx-auto mb-2 text-slate-400" />
          No {filter === 'ALL' ? 'activity' : `${filter}s`} recorded yet.
        </div>
      ) : (
        <div className="relative space-y-4 before:absolute before:left-[15px] before:top-2 before:bottom-2 before:w-px before:bg-slate-200 dark:before:bg-navy-800">
          {filteredEvents.map((event) => {
            const style = getEventStyle(event);
            const Icon = style.icon;
            const clickable =
              (event.phaseId && onSelectPhase) ||
              (event.category === 'message' && onOpenMessages);

            return (
              <div
                key={event.id}
                onClick={() => {
                  if (event.phaseId && onSelectPhase) {
                    onSelectPhase(event.phaseId);
                  } else if (event.category === 'message' && onOpenMessages) {
                    onOpenMessages();
                  }
                }}
                className={`relative pl-10 group ${
                  clickable ? 'cursor-pointer' : ''
                }`}
              >
                <div
                  className={`absolute left-0 top-0.5 w-8 h-8 rounded-full border flex items-center justify-center z-10 ${style.badge}`}
                >
                  <Icon size={14} />
                </div>

                <div className="p-3 rounded-xl bg-slate-50/80 dark:bg-navy-950/60 border border-slate-200/70 dark:border-navy-800 group-hover:border-blue-300 dark:group-hover:border-navy-600 transition-colors">
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <span className="text-xs font-bold text-slate-900 dark:text-white leading-snug">
                      {event.title}
                    </span>
                    <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500 whitespace-nowrap shrink-0">
                      {event.displayTime}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
                    {event.detail}
                  </p>
                  <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-400 dark:text-slate-500">
                    <span>By {event.actor}</span>
                    <span className="uppercase tracking-wider font-semibold text-[10px]">
                      {style.label}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {totalMatching > 7 && (
        <button
          type="button"
          onClick={() => setShowAll((prev) => !prev)}
          className="w-full py-2 text-xs font-semibold text-blue-600 dark:text-cobalt-400 hover:bg-blue-50 dark:hover:bg-navy-800 rounded-xl transition-colors"
        >
          {showAll ? 'Show Fewer Events' : `View All ${totalMatching} Events`}
        </button>
      )}
    </section>
  );
};

export default ProjectActivityFeed;
