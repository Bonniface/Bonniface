import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from 'recharts';
import {
  Calendar,
  CheckCircle2,
  Clock,
  Circle,
  Flag,
  ChevronDown,
  ChevronUp,
  FileText,
  GanttChartSquare,
} from 'lucide-react';
import { Project, ProjectPhase } from '../types';

interface ProjectGanttChartProps {
  project: Project;
  phases: ProjectPhase[];
  selectedPhaseId?: string | null;
  onSelectPhase?: (phaseId: string) => void;
}

type StatusFilter = 'ALL' | 'Completed' | 'In Progress' | 'Pending';

interface GanttDatum {
  id: string;
  index: number;
  title: string;
  shortTitle: string;
  description: string;
  status: ProjectPhase['status'];
  startOffset: number;
  duration: number;
  endOffset: number;
  startDate: Date;
  endDate: Date;
  filesCount: number;
  progressPct: number;
  color: string;
  trackColor: string;
}

const MS_PER_DAY = 1000 * 60 * 60 * 24;

function parseSafeDate(value?: string): Date | null {
  if (!value) return null;
  const parsed = new Date(value);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed;
  }
  return null;
}

function addDays(base: Date, days: number): Date {
  const d = new Date(base.getTime());
  d.setDate(d.getDate() + days);
  return d;
}

function formatShortDate(date: Date): string {
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function formatFullDate(date: Date): string {
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function getStatusStyles(status: ProjectPhase['status']) {
  switch (status) {
    case 'Completed':
      return {
        color: '#10b981',
        trackColor: 'rgba(16, 185, 129, 0.2)',
        progressPct: 100,
      };
    case 'In Progress':
      return {
        color: '#3b82f6',
        trackColor: 'rgba(59, 130, 246, 0.22)',
        progressPct: 55,
      };
    default:
      return {
        color: '#64748b',
        trackColor: 'rgba(100, 116, 139, 0.22)',
        progressPct: 0,
      };
  }
}

interface CustomGanttBarProps {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  payload?: GanttDatum;
  selectedPhaseId?: string | null;
  onSelectPhase?: (id: string) => void;
}

const CustomGanttBar: React.FC<CustomGanttBarProps> = ({
  x = 0,
  y = 0,
  width = 0,
  height = 0,
  payload,
  selectedPhaseId,
  onSelectPhase,
}) => {
  if (!payload || width <= 0 || height <= 0) return null;

  const barWidth = Math.max(width, 14);
  const isSelected = selectedPhaseId === payload.id;
  const radius = Math.min(7, height / 2);
  const progressWidth = Math.max(0, (barWidth * payload.progressPct) / 100);
  const milestoneX = x + barWidth;
  const centerY = y + height / 2;
  const diamondSize = 6;

  return (
    <g
      className="cursor-pointer"
      onClick={() => onSelectPhase?.(payload.id)}
    >
      {/* Selection outer glow */}
      {isSelected && (
        <rect
          x={x - 3}
          y={y - 3}
          width={barWidth + 6}
          height={height + 6}
          rx={radius + 2}
          ry={radius + 2}
          fill="none"
          stroke={payload.color}
          strokeWidth={2}
          strokeOpacity={0.75}
        />
      )}

      {/* Background track */}
      <rect
        x={x}
        y={y}
        width={barWidth}
        height={height}
        rx={radius}
        ry={radius}
        fill={payload.trackColor}
        stroke={payload.color}
        strokeWidth={isSelected ? 1.5 : 1}
        strokeOpacity={0.55}
      />

      {/* Filled progress portion */}
      {progressWidth > 0 && (
        <rect
          x={x}
          y={y}
          width={Math.min(progressWidth, barWidth)}
          height={height}
          rx={radius}
          ry={radius}
          fill={payload.color}
          fillOpacity={payload.status === 'Completed' ? 0.92 : 0.85}
        />
      )}

      {/* Pending subtle indicator */}
      {payload.status === 'Pending' && (
        <rect
          x={x}
          y={y}
          width={barWidth}
          height={height}
          rx={radius}
          ry={radius}
          fill={payload.color}
          fillOpacity={0.25}
        />
      )}

      {/* Duration label inside bar if wide enough */}
      {barWidth >= 56 && (
        <text
          x={x + 10}
          y={centerY + 4}
          fontSize={11}
          fontWeight={600}
          fill={payload.status === 'Pending' ? '#94a3b8' : '#ffffff'}
          style={{ pointerEvents: 'none' }}
        >
          {payload.duration}d
        </text>
      )}

      {/* Milestone diamond marker at end of phase */}
      <polygon
        points={`${milestoneX},${centerY - diamondSize} ${milestoneX + diamondSize},${centerY} ${milestoneX},${centerY + diamondSize} ${milestoneX - diamondSize},${centerY}`}
        fill={payload.color}
        stroke="#ffffff"
        strokeWidth={1.5}
      />
    </g>
  );
};

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: GanttDatum }>;
}

const CustomGanttTooltip: React.FC<CustomTooltipProps> = ({ active, payload }) => {
  if (!active || !payload || payload.length === 0) return null;

  // Prefer the duration series payload (index 1) or first available
  const item = payload[payload.length - 1]?.payload;
  if (!item) return null;

  const badgeStyle =
    item.status === 'Completed'
      ? 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30'
      : item.status === 'In Progress'
      ? 'bg-blue-500/15 text-blue-500 border-blue-500/30'
      : 'bg-slate-500/15 text-slate-400 border-slate-500/30';

  const milestoneText =
    item.status === 'Completed'
      ? 'Milestone achieved'
      : item.status === 'In Progress'
      ? 'Active milestone'
      : 'Upcoming milestone';

  return (
    <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-700 rounded-xl p-3.5 shadow-xl max-w-xs z-50">
      <div className="flex items-start justify-between gap-3 mb-2">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            Phase {item.index + 1}
          </span>
          <h4 className="text-sm font-bold text-slate-900 dark:text-white leading-snug">
            {item.title}
          </h4>
        </div>
        <span
          className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border whitespace-nowrap ${badgeStyle}`}
        >
          {item.status}
        </span>
      </div>

      {item.description && (
        <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mb-3">
          {item.description}
        </p>
      )}

      <div className="space-y-1.5 text-xs border-t border-slate-100 dark:border-navy-800 pt-2.5">
        <div className="flex items-center justify-between text-slate-600 dark:text-slate-300">
          <span className="flex items-center gap-1.5 text-slate-400">
            <Calendar size={12} /> Window
          </span>
          <span className="font-medium">
            {formatShortDate(item.startDate)} – {formatShortDate(item.endDate)}
          </span>
        </div>
        <div className="flex items-center justify-between text-slate-600 dark:text-slate-300">
          <span className="flex items-center gap-1.5 text-slate-400">
            <Clock size={12} /> Duration
          </span>
          <span className="font-medium">
            {item.duration} {item.duration === 1 ? 'day' : 'days'}
          </span>
        </div>
        <div className="flex items-center justify-between text-slate-600 dark:text-slate-300">
          <span className="flex items-center gap-1.5 text-slate-400">
            <Flag size={12} /> Milestone
          </span>
          <span className="font-medium">{milestoneText}</span>
        </div>
        <div className="flex items-center justify-between text-slate-600 dark:text-slate-300">
          <span className="flex items-center gap-1.5 text-slate-400">
            <FileText size={12} /> Deliverables
          </span>
          <span className="font-medium">
            {item.filesCount} {item.filesCount === 1 ? 'file' : 'files'}
          </span>
        </div>
      </div>
    </div>
  );
};

const ProjectGanttChart: React.FC<ProjectGanttChartProps> = ({
  project,
  phases,
  selectedPhaseId,
  onSelectPhase,
}) => {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [isCollapsed, setIsCollapsed] = useState(false);

  const {
    chartData,
    projectStart,
    projectEnd,
    totalDays,
    todayOffset,
    completedCount,
    inProgressCount,
    completionPct,
  } = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const parsedDeadline = parseSafeDate(project.deadline);
    const defaultSpan = Math.max(28, (phases.length || 1) * 9);
    const end = parsedDeadline ? new Date(parsedDeadline.getTime()) : addDays(today, defaultSpan);
    end.setHours(0, 0, 0, 0);

    // Anchor project start before deadline so phases span cleanly across the timeline
    const start = addDays(end, -defaultSpan);
    start.setHours(0, 0, 0, 0);

    const total = Math.max(Math.round((end.getTime() - start.getTime()) / MS_PER_DAY), 7);
    const rawTodayOffset = Math.round((today.getTime() - start.getTime()) / MS_PER_DAY);
    const validTodayOffset =
      rawTodayOffset >= 0 && rawTodayOffset <= total ? rawTodayOffset : null;

    const count = phases.length;
    const mapped: GanttDatum[] = phases.map((phase, idx) => {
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
        // Sequential schedule with slight realistic overlap across project span
        const segment = total / Math.max(count, 1);
        const overlap = count > 1 ? Math.min(2, Math.floor(segment * 0.15)) : 0;
        const rawStart = Math.round(idx * segment) - (idx > 0 ? overlap : 0);
        const rawEnd =
          idx === count - 1
            ? total
            : Math.min(total, Math.round((idx + 1) * segment) + overlap);
        startOffset = Math.max(0, rawStart);
        duration = Math.max(2, rawEnd - startOffset);
      }

      const endOffset = Math.min(total, startOffset + duration);
      const phaseStart = addDays(start, startOffset);
      const phaseEnd = addDays(start, endOffset);
      const styles = getStatusStyles(phase.status);
      const truncatedTitle =
        phase.title.length > 22 ? `${phase.title.slice(0, 20)}...` : phase.title;

      return {
        id: phase.id,
        index: idx,
        title: phase.title,
        shortTitle: `${idx + 1}. ${truncatedTitle}`,
        description: phase.description,
        status: phase.status,
        startOffset,
        duration,
        endOffset,
        startDate: phaseStart,
        endDate: phaseEnd,
        filesCount: phase.files?.length || 0,
        progressPct: styles.progressPct,
        color: styles.color,
        trackColor: styles.trackColor,
      };
    });

    const completed = phases.filter((p) => p.status === 'Completed').length;
    const inProgress = phases.filter((p) => p.status === 'In Progress').length;
    const pct =
      count > 0
        ? Math.round(((completed + inProgress * 0.5) / count) * 100)
        : 0;

    return {
      chartData: mapped,
      projectStart: start,
      projectEnd: end,
      totalDays: total,
      todayOffset: validTodayOffset,
      completedCount: completed,
      inProgressCount: inProgress,
      completionPct: pct,
    };
  }, [project.deadline, phases]);

  const filteredData = useMemo(() => {
    if (statusFilter === 'ALL') return chartData;
    return chartData.filter((d) => d.status === statusFilter);
  }, [chartData, statusFilter]);

  const xTicks = useMemo(() => {
    const step = Math.max(1, Math.ceil(totalDays / 6));
    const ticks: number[] = [];
    for (let t = 0; t <= totalDays; t += step) {
      ticks.push(t);
    }
    if (ticks[ticks.length - 1] !== totalDays) {
      ticks.push(totalDays);
    }
    return ticks;
  }, [totalDays]);

  const chartHeight = Math.max(190, filteredData.length * 52 + 64);

  return (
    <div className="bg-white dark:bg-navy-900 rounded-2xl p-6 border border-slate-200 dark:border-navy-800 shadow-sm mb-8 transition-colors">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-5">
        <div>
          <div className="flex items-center gap-2.5 mb-1">
            <div className="p-2 rounded-xl bg-blue-50 dark:bg-cobalt-500/10 text-blue-600 dark:text-cobalt-400">
              <GanttChartSquare size={18} />
            </div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Timeline & Milestones (Gantt)
            </h2>
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-navy-800 text-slate-600 dark:text-slate-300">
              {completedCount}/{phases.length} Milestones
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {formatFullDate(projectStart)} – {formatFullDate(projectEnd)} • {totalDays} days total •{' '}
            {inProgressCount} active {inProgressCount === 1 ? 'phase' : 'phases'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Status Filter */}
          <div className="inline-flex items-center bg-slate-100 dark:bg-navy-950 p-1 rounded-xl border border-slate-200 dark:border-navy-800">
            {(['ALL', 'Completed', 'In Progress', 'Pending'] as StatusFilter[]).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
                  statusFilter === status
                    ? 'bg-white dark:bg-navy-800 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                {status === 'ALL' ? 'All' : status}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setIsCollapsed((prev) => !prev)}
            className="p-2 rounded-xl border border-slate-200 dark:border-navy-800 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-navy-800 transition-colors"
            title={isCollapsed ? 'Expand Gantt chart' : 'Collapse Gantt chart'}
          >
            {isCollapsed ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
          </button>
        </div>
      </div>

      {/* Overall Milestone Progress Bar */}
      <div className="mb-5">
        <div className="flex items-center justify-between text-xs mb-1.5">
          <span className="font-medium text-slate-500 dark:text-slate-400">
            Overall Roadmap Completion
          </span>
          <span className="font-bold text-slate-900 dark:text-white">{completionPct}%</span>
        </div>
        <div className="h-2 w-full bg-slate-100 dark:bg-navy-950 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-blue-600 to-emerald-500 rounded-full transition-all duration-500"
            style={{ width: `${completionPct}%` }}
          />
        </div>
      </div>

      {!isCollapsed && (
        <>
          {filteredData.length > 0 ? (
            <>
              {/* Legend */}
              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400 mb-4">
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500 inline-block" />
                  Completed
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-blue-500 inline-block" />
                  In Progress
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-slate-500 inline-block" />
                  Pending
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rotate-45 bg-blue-500 border border-white inline-block" />
                  Phase Milestone
                </span>
                {todayOffset !== null && (
                  <span className="flex items-center gap-1.5">
                    <span className="w-3 border-t-2 border-dashed border-amber-500 inline-block" />
                    Today
                  </span>
                )}
              </div>

              {/* Recharts Gantt Visualization */}
              <div className="w-full overflow-x-auto">
                <div className="min-w-[600px]" style={{ height: chartHeight }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={filteredData}
                      layout="vertical"
                      margin={{ top: 18, right: 28, left: 10, bottom: 8 }}
                      barCategoryGap="28%"
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        horizontal={false}
                        stroke="#64748b"
                        strokeOpacity={0.18}
                      />
                      <XAxis
                        type="number"
                        domain={[0, totalDays]}
                        ticks={xTicks}
                        tickFormatter={(dayOffset: number) =>
                          formatShortDate(addDays(projectStart, dayOffset))
                        }
                        tick={{ fill: '#94a3b8', fontSize: 11 }}
                        axisLine={{ stroke: '#475569', strokeOpacity: 0.3 }}
                        tickLine={false}
                      />
                      <YAxis
                        type="category"
                        dataKey="shortTitle"
                        width={165}
                        tick={{ fill: '#94a3b8', fontSize: 12, fontWeight: 500 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        content={<CustomGanttTooltip />}
                        cursor={{ fill: 'rgba(59, 130, 246, 0.06)' }}
                      />

                      {todayOffset !== null && (
                        <ReferenceLine
                          x={todayOffset}
                          stroke="#f59e0b"
                          strokeDasharray="4 4"
                          strokeWidth={1.5}
                          label={{
                            value: 'Today',
                            position: 'top',
                            fill: '#f59e0b',
                            fontSize: 11,
                            fontWeight: 600,
                          }}
                        />
                      )}

                      <ReferenceLine
                        x={totalDays}
                        stroke="#10b981"
                        strokeDasharray="4 4"
                        strokeWidth={1.5}
                        label={{
                          value: 'Deadline',
                          position: 'top',
                          fill: '#10b981',
                          fontSize: 11,
                          fontWeight: 600,
                        }}
                      />

                      {/* Invisible offset bar */}
                      <Bar
                        dataKey="startOffset"
                        stackId="gantt"
                        fill="transparent"
                        isAnimationActive={false}
                      />

                      {/* Visible phase bar + milestone marker */}
                      <Bar
                        dataKey="duration"
                        stackId="gantt"
                        barSize={24}
                        isAnimationActive={true}
                        shape={(barProps: any) => (
                          <CustomGanttBar
                            {...barProps}
                            selectedPhaseId={selectedPhaseId}
                            onSelectPhase={onSelectPhase}
                          />
                        )}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Milestone Strip */}
              <div className="mt-5 pt-4 border-t border-slate-100 dark:border-navy-800">
                <div className="flex items-center justify-between mb-2.5">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    Milestones (click to locate phase)
                  </span>
                </div>
                <div className="flex gap-3 overflow-x-auto pb-1 no-scrollbar">
                  {filteredData.map((item) => {
                    const isSelected = selectedPhaseId === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onSelectPhase?.(item.id)}
                        className={`shrink-0 flex items-center gap-2.5 px-3 py-2 rounded-xl border text-left transition-all ${
                          isSelected
                            ? 'bg-blue-50 dark:bg-cobalt-600/15 border-blue-400 dark:border-cobalt-500 shadow-sm'
                            : 'bg-slate-50 dark:bg-navy-950/60 border-slate-200 dark:border-navy-800 hover:border-blue-300 dark:hover:border-navy-700'
                        }`}
                      >
                        {item.status === 'Completed' ? (
                          <CheckCircle2 size={15} className="text-emerald-500 shrink-0" />
                        ) : item.status === 'In Progress' ? (
                          <Clock size={15} className="text-blue-500 shrink-0" />
                        ) : (
                          <Circle size={15} className="text-slate-400 shrink-0" />
                        )}
                        <div>
                          <div className="text-xs font-semibold text-slate-900 dark:text-white max-w-[160px] truncate">
                            {item.index + 1}. {item.title}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            Target: {formatShortDate(item.endDate)}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          ) : (
            <div className="py-10 text-center text-sm text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-navy-950/40 rounded-xl border border-dashed border-slate-200 dark:border-navy-800">
              {phases.length === 0
                ? 'No phases defined yet. Add project phases to visualize the Gantt timeline and milestones.'
                : `No phases match the "${statusFilter}" filter.`}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default ProjectGanttChart;
