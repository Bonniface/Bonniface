import React, { useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Circle,
  Clock,
  Flag,
  Layers,
  TrendingUp,
} from 'lucide-react';
import { Project, ProjectPhase } from '../types';

interface ProjectTimelineVisualizationProps {
  project: Project;
  phases: ProjectPhase[];
  selectedPhaseId?: string | null;
  onSelectPhase?: (phaseId: string) => void;
}

const MS_PER_DAY = 1000 * 60 * 60 * 24;

// Static Tailwind class maps (5% increments) for pure-CSS positioning with no inline styles
const WIDTH_CLASS_MAP: Record<number, string> = {
  0: 'w-[0%]',
  5: 'w-[5%]',
  10: 'w-[10%]',
  15: 'w-[15%]',
  20: 'w-[20%]',
  25: 'w-[25%]',
  30: 'w-[30%]',
  35: 'w-[35%]',
  40: 'w-[40%]',
  45: 'w-[45%]',
  50: 'w-[50%]',
  55: 'w-[55%]',
  60: 'w-[60%]',
  65: 'w-[65%]',
  70: 'w-[70%]',
  75: 'w-[75%]',
  80: 'w-[80%]',
  85: 'w-[85%]',
  90: 'w-[90%]',
  95: 'w-[95%]',
  100: 'w-[100%]',
};

const LEFT_CLASS_MAP: Record<number, string> = {
  0: 'left-[0%]',
  5: 'left-[5%]',
  10: 'left-[10%]',
  15: 'left-[15%]',
  20: 'left-[20%]',
  25: 'left-[25%]',
  30: 'left-[30%]',
  35: 'left-[35%]',
  40: 'left-[40%]',
  45: 'left-[45%]',
  50: 'left-[50%]',
  55: 'left-[55%]',
  60: 'left-[60%]',
  65: 'left-[65%]',
  70: 'left-[70%]',
  75: 'left-[75%]',
  80: 'left-[80%]',
  85: 'left-[85%]',
  90: 'left-[90%]',
  95: 'left-[95%]',
};

function snapToStep5(pct: number, min = 0, max = 100): number {
  const clamped = Math.min(max, Math.max(min, pct));
  return Math.round(clamped / 5) * 5;
}

function parseSafeDate(value?: string): Date | null {
  if (!value) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function addDays(base: Date, days: number): Date {
  const d = new Date(base.getTime());
  d.setDate(d.getDate() + days);
  return d;
}

function formatShortDate(date: Date): string {
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

interface TimelinePhaseItem {
  id: string;
  index: number;
  title: string;
  description: string;
  status: ProjectPhase['status'];
  startDate: Date;
  endDate: Date;
  durationDays: number;
  startPct: number;
  spanPct: number;
  milestonePct: number;
  progressPct: number;
  filesCount: number;
}

const ProjectTimelineVisualization: React.FC<ProjectTimelineVisualizationProps> = ({
  project,
  phases,
  selectedPhaseId,
  onSelectPhase,
}) => {
  const [hoveredPhaseId, setHoveredPhaseId] = useState<string | null>(null);

  const {
    items,
    projectStart,
    projectEnd,
    totalDays,
    todayPct,
    daysRemaining,
    overallProgress,
    completedCount,
    inProgressCount,
    pendingCount,
    milestoneTicks,
  } = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const parsedDeadline = parseSafeDate(project.deadline);
    const defaultSpan = Math.max(28, (phases.length || 1) * 9);
    const end = parsedDeadline
      ? new Date(parsedDeadline.getTime())
      : addDays(today, defaultSpan);
    end.setHours(0, 0, 0, 0);

    const start = addDays(end, -defaultSpan);
    start.setHours(0, 0, 0, 0);

    const spanDays = Math.max(
      Math.round((end.getTime() - start.getTime()) / MS_PER_DAY),
      7
    );

    const rawTodayOffset = Math.round((today.getTime() - start.getTime()) / MS_PER_DAY);
    const computedTodayPct =
      rawTodayOffset >= 0 && rawTodayOffset <= spanDays
        ? snapToStep5((rawTodayOffset / spanDays) * 100, 0, 95)
        : null;

    const remaining = Math.ceil((end.getTime() - today.getTime()) / MS_PER_DAY);
    const count = phases.length;

    const computedItems: TimelinePhaseItem[] = phases.map((phase, idx) => {
      const explicitStart = parseSafeDate(phase.startDate);
      const explicitEnd = parseSafeDate(phase.endDate);

      let startOffset: number;
      let duration: number;

      if (explicitStart && explicitEnd && explicitEnd >= explicitStart) {
        startOffset = Math.max(
          0,
          Math.round((explicitStart.getTime() - start.getTime()) / MS_PER_DAY)
        );
        duration = Math.max(
          1,
          Math.round((explicitEnd.getTime() - explicitStart.getTime()) / MS_PER_DAY)
        );
      } else {
        const segment = spanDays / Math.max(count, 1);
        const overlap = count > 1 ? Math.min(2, Math.floor(segment * 0.15)) : 0;
        const rawStart = Math.round(idx * segment) - (idx > 0 ? overlap : 0);
        const rawEnd =
          idx === count - 1
            ? spanDays
            : Math.min(spanDays, Math.round((idx + 1) * segment) + overlap);
        startOffset = Math.max(0, rawStart);
        duration = Math.max(2, rawEnd - startOffset);
      }

      const endOffset = Math.min(spanDays, startOffset + duration);
      const startPct = snapToStep5((startOffset / spanDays) * 100, 0, 90);
      const rawEndPct = snapToStep5((endOffset / spanDays) * 100, 10, 100);
      const spanPct = Math.max(10, Math.min(100 - startPct, rawEndPct - startPct));
      const milestonePct = snapToStep5(
        Math.min(95, startPct + spanPct),
        5,
        95
      );

      const progressPct =
        phase.status === 'Completed'
          ? 100
          : phase.status === 'In Progress'
          ? 55
          : 0;

      return {
        id: phase.id,
        index: idx,
        title: phase.title,
        description: phase.description,
        status: phase.status,
        startDate: addDays(start, startOffset),
        endDate: addDays(start, endOffset),
        durationDays: duration,
        startPct,
        spanPct,
        milestonePct,
        progressPct,
        filesCount: phase.files?.length || 0,
      };
    });

    const completed = phases.filter((p) => p.status === 'Completed').length;
    const inProgress = phases.filter((p) => p.status === 'In Progress').length;
    const pending = phases.filter((p) => p.status === 'Pending').length;
    const overall =
      count > 0
        ? snapToStep5(((completed + inProgress * 0.5) / count) * 100, 0, 100)
        : 0;

    const ticks = [0, 0.25, 0.5, 0.75, 1].map((ratio) =>
      formatShortDate(addDays(start, Math.round(spanDays * ratio)))
    );

    return {
      items: computedItems,
      projectStart: start,
      projectEnd: end,
      totalDays: spanDays,
      todayPct: computedTodayPct,
      daysRemaining: remaining,
      overallProgress: overall,
      completedCount: completed,
      inProgressCount: inProgress,
      pendingCount: pending,
      milestoneTicks: ticks,
    };
  }, [project.deadline, phases]);

  const getStatusBadgeClasses = (status: ProjectPhase['status']) => {
    switch (status) {
      case 'Completed':
        return 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20';
      case 'In Progress':
        return 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20';
      default:
        return 'bg-slate-500/10 text-slate-600 dark:text-slate-400 border-slate-500/20';
    }
  };

  const getBarFillClass = (status: ProjectPhase['status']) => {
    switch (status) {
      case 'Completed':
        return 'bg-emerald-500';
      case 'In Progress':
        return 'bg-blue-500';
      default:
        return 'bg-slate-400 dark:bg-slate-600';
    }
  };

  const getBarTrackClass = (status: ProjectPhase['status']) => {
    switch (status) {
      case 'Completed':
        return 'bg-emerald-500/20 border-emerald-500/40';
      case 'In Progress':
        return 'bg-blue-500/20 border-blue-500/40';
      default:
        return 'bg-slate-200 dark:bg-navy-800 border-slate-300 dark:border-navy-700';
    }
  };

  return (
    <section
      aria-label="Project Timeline, Milestones, and Progress"
      className="bg-white dark:bg-navy-900 rounded-2xl p-6 border border-slate-200 dark:border-navy-800 shadow-sm mb-8 transition-colors space-y-6"
    >
      {/* Header & Summary KPIs */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5 mb-1">
            <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
              <TrendingUp size={18} />
            </div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Timeline, Milestones &amp; Progress
            </h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Visual schedule from {formatShortDate(projectStart)} to{' '}
            {formatShortDate(projectEnd)} ({totalDays} days)
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-navy-950/70 border border-slate-200/70 dark:border-navy-800">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Completion
            </div>
            <div className="text-base font-bold text-slate-900 dark:text-white">
              {overallProgress}%
            </div>
          </div>
          <div className="px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-navy-950/70 border border-slate-200/70 dark:border-navy-800">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Milestones
            </div>
            <div className="text-base font-bold text-emerald-600 dark:text-emerald-400">
              {completedCount}/{phases.length}
            </div>
          </div>
          <div className="px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-navy-950/70 border border-slate-200/70 dark:border-navy-800">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Active / Queued
            </div>
            <div className="text-base font-bold text-blue-600 dark:text-blue-400">
              {inProgressCount} / {pendingCount}
            </div>
          </div>
          <div className="px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-navy-950/70 border border-slate-200/70 dark:border-navy-800">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Deadline
            </div>
            <div className="text-base font-bold text-slate-900 dark:text-white">
              {daysRemaining >= 0 ? `${daysRemaining}d left` : 'Due passed'}
            </div>
          </div>
        </div>
      </div>

      {/* Overall CSS Progress Bar */}
      <div>
        <div className="flex items-center justify-between text-xs mb-1.5">
          <span className="font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
            <Layers size={13} className="text-blue-500" />
            <span>Project Delivery Progress</span>
          </span>
          <span className="font-bold text-slate-900 dark:text-white">
            {overallProgress}%
          </span>
        </div>
        <div className="h-3 w-full bg-slate-100 dark:bg-navy-950 rounded-full overflow-hidden border border-slate-200/70 dark:border-navy-800">
          <div
            className={`h-full rounded-full bg-gradient-to-r from-blue-600 via-indigo-500 to-emerald-500 transition-all duration-700 ${
              WIDTH_CLASS_MAP[overallProgress] || 'w-[0%]'
            }`}
          />
        </div>
      </div>

      {items.length === 0 ? (
        <div className="py-10 text-center text-sm text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-navy-950/40 rounded-xl border border-dashed border-slate-200 dark:border-navy-800">
          No phases have been added yet. Add project phases to display the timeline, milestones, and progress bars.
        </div>
      ) : (
        <div className="space-y-5">
          {/* CSS Milestone Track */}
          <div className="bg-slate-50 dark:bg-navy-950/60 rounded-xl p-4 border border-slate-200/80 dark:border-navy-800">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400 mb-3">
              <span className="flex items-center gap-1.5 uppercase tracking-wider">
                <Flag size={13} className="text-blue-500" />
                <span>Milestone Checkpoint Track</span>
              </span>
              <span className="flex items-center gap-1.5">
                <Calendar size={13} />
                <span>
                  {formatShortDate(projectStart)} – {formatShortDate(projectEnd)}
                </span>
              </span>
            </div>

            <div className="relative h-10 flex items-center mx-2">
              {/* Base horizontal rail */}
              <div className="w-full h-1.5 bg-slate-200 dark:bg-navy-800 rounded-full overflow-hidden">
                <div
                  className={`h-full bg-gradient-to-r from-emerald-500 to-blue-500 rounded-full transition-all duration-700 ${
                    WIDTH_CLASS_MAP[overallProgress] || 'w-[0%]'
                  }`}
                />
              </div>

              {/* Today marker */}
              {todayPct !== null && (
                <div
                  className={`absolute top-0 bottom-0 w-0.5 bg-amber-500 z-10 ${
                    LEFT_CLASS_MAP[todayPct] || 'left-[0%]'
                  }`}
                  title="Today"
                >
                  <span className="absolute -top-4 -translate-x-1/2 text-[10px] font-bold text-amber-500 whitespace-nowrap">
                    Today
                  </span>
                </div>
              )}

              {/* Milestone checkpoint dots */}
              {items.map((item) => {
                const isSelected = selectedPhaseId === item.id;
                const isHovered = hoveredPhaseId === item.id;
                const nodeColor =
                  item.status === 'Completed'
                    ? 'bg-emerald-500 border-white dark:border-navy-950 text-white'
                    : item.status === 'In Progress'
                    ? 'bg-blue-600 border-white dark:border-navy-950 text-white'
                    : 'bg-slate-300 dark:bg-navy-700 border-white dark:border-navy-950 text-slate-600 dark:text-slate-300';

                return (
                  <button
                    key={`milestone-pin-${item.id}`}
                    type="button"
                    onClick={() => onSelectPhase?.(item.id)}
                    onMouseEnter={() => setHoveredPhaseId(item.id)}
                    onMouseLeave={() => setHoveredPhaseId(null)}
                    aria-label={`Milestone ${item.index + 1}: ${item.title} (${item.status})`}
                    title={`${item.index + 1}. ${item.title} — ${formatShortDate(
                      item.endDate
                    )} (${item.status})`}
                    className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-6 h-6 rounded-full border-2 flex items-center justify-center text-[10px] font-bold shadow-md transition-transform z-20 ${nodeColor} ${
                      LEFT_CLASS_MAP[item.milestonePct] || 'left-[5%]'
                    } ${isSelected || isHovered ? 'scale-125 ring-4 ring-blue-500/20' : 'hover:scale-110'}`}
                  >
                    {item.index + 1}
                  </button>
                );
              })}
            </div>

            {/* Date scale labels */}
            <div className="flex justify-between text-[11px] font-medium text-slate-400 dark:text-slate-500 mt-1 px-1">
              {milestoneTicks.map((tick, idx) => (
                <span key={`tick-${idx}`}>{tick}</span>
              ))}
            </div>
          </div>

          {/* CSS Phase Timeline Rows & Individual Progress Bars */}
          <div className="space-y-3">
            {items.map((item) => {
              const isSelected = selectedPhaseId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectPhase?.(item.id)}
                  onMouseEnter={() => setHoveredPhaseId(item.id)}
                  onMouseLeave={() => setHoveredPhaseId(null)}
                  className={`w-full text-left p-4 rounded-xl border transition-all ${
                    isSelected
                      ? 'bg-blue-50/70 dark:bg-cobalt-600/10 border-blue-400 dark:border-cobalt-500 shadow-sm'
                      : 'bg-slate-50/70 dark:bg-navy-950/50 border-slate-200/80 dark:border-navy-800 hover:border-blue-300 dark:hover:border-navy-600'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      {item.status === 'Completed' ? (
                        <CheckCircle2 size={16} className="text-emerald-500 shrink-0" />
                      ) : item.status === 'In Progress' ? (
                        <Clock size={16} className="text-blue-500 shrink-0" />
                      ) : (
                        <Circle size={16} className="text-slate-400 shrink-0" />
                      )}
                      <span className="text-sm font-bold text-slate-900 dark:text-white truncate">
                        Phase {item.index + 1}: {item.title}
                      </span>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        {formatShortDate(item.startDate)} – {formatShortDate(item.endDate)} (
                        {item.durationDays}d)
                      </span>
                      <span
                        className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${getStatusBadgeClasses(
                          item.status
                        )}`}
                      >
                        {item.status}
                      </span>
                    </div>
                  </div>

                  {/* Proportional CSS Timeline Bar */}
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
                    <div className="md:col-span-8">
                      <div className="relative h-6 w-full rounded-lg bg-slate-200/70 dark:bg-navy-900 border border-slate-200 dark:border-navy-800 overflow-hidden">
                        {todayPct !== null && (
                          <div
                            className={`absolute top-0 bottom-0 w-px bg-amber-500/70 z-10 ${
                              LEFT_CLASS_MAP[todayPct] || 'left-[0%]'
                            }`}
                          />
                        )}
                        <div
                          className={`absolute top-1 bottom-1 rounded-md border overflow-hidden transition-all duration-500 ${
                            LEFT_CLASS_MAP[item.startPct] || 'left-[0%]'
                          } ${WIDTH_CLASS_MAP[item.spanPct] || 'w-[10%]'} ${getBarTrackClass(
                            item.status
                          )}`}
                        >
                          <div
                            className={`h-full transition-all duration-700 ${getBarFillClass(
                              item.status
                            )} ${WIDTH_CLASS_MAP[item.progressPct] || 'w-[0%]'}`}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Dedicated Phase Progress Bar */}
                    <div className="md:col-span-4 flex items-center gap-2.5">
                      <div className="flex-1 h-2 bg-slate-200 dark:bg-navy-800 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-700 ${getBarFillClass(
                            item.status
                          )} ${WIDTH_CLASS_MAP[item.progressPct] || 'w-[0%]'}`}
                        />
                      </div>
                      <span className="text-xs font-bold text-slate-700 dark:text-slate-300 w-9 text-right">
                        {item.progressPct}%
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
};

export default ProjectTimelineVisualization;
