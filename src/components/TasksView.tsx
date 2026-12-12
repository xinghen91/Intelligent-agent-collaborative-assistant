import { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  CheckSquare,
  GitBranch,
  Kanban,
  List,
  Plus,
  Search,
  SlidersHorizontal,
  Table2,
  X,
} from 'lucide-react';
import {
  PRIORITY_LABELS,
  STATUS_LABELS,
  type AgentBot,
  type Space,
  type Ticket,
  type TicketPriority,
  type TicketStatus,
} from '../shared/workspace-data';

interface TasksViewProps {
  tickets: Ticket[];
  spaces: Space[];
  agents: AgentBot[];
  currentUserName: string;
  selectedSpaceId: string;
  onSpaceChange: (spaceId: string) => void;
  onOpenTicket: (ticketId: string) => void;
  onCreateTicket: (payload: {
    title: string;
    spaceId: string;
    priority: TicketPriority;
    status: TicketStatus;
    assigneeIds: string[];
    description?: string;
  }) => Promise<void>;
  onBulkUpdate: (payload: {
    ids: string[];
    status?: TicketStatus;
    priority?: TicketPriority;
    reviewPending?: boolean;
  }) => Promise<void>;
  onQuickStatusChange: (ticketId: string, status: TicketStatus) => Promise<void>;
}

type ViewMode = 'board' | 'list' | 'table' | 'dashboard';
type ScopeFilter = 'all' | 'assigned' | 'created' | 'review';

const PRIORITY_COLOR: Record<TicketPriority, string> = {
  urgent: 'text-rose-600 dark:text-rose-400',
  high: 'text-amber-600 dark:text-amber-400',
  medium: 'text-sky-600 dark:text-sky-400',
  low: 'text-slate-500 dark:text-slate-400',
};

const STATUS_COLUMNS: TicketStatus[] = ['todo', 'in_progress', 'in_review', 'done'];

export function TasksView({
  tickets,
  spaces,
  agents,
  currentUserName,
  selectedSpaceId,
  onSpaceChange,
  onOpenTicket,
  onCreateTicket,
  onBulkUpdate,
  onQuickStatusChange,
}: TasksViewProps) {
  const [viewMode, setViewMode] = useState<ViewMode>('board');
  const [scope, setScope] = useState<ScopeFilter>('all');
  const [findOpen, setFindOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [multiSelect, setMultiSelect] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [displayMenuOpen, setDisplayMenuOpen] = useState(false);
  const [showSubtasks, setShowSubtasks] = useState(true);
  const [showEstimate, setShowEstimate] = useState(true);
  const [showGitLab, setShowGitLab] = useState(true);

  const [createOpen, setCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newSpaceId, setNewSpaceId] = useState(spaces[0]?.id || 'space-core');
  const [newPriority, setNewPriority] = useState<TicketPriority>('medium');
  const [newAssigneeId, setNewAssigneeId] = useState('');
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        setFindOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tickets.filter((t) => {
      if (selectedSpaceId !== 'all' && t.spaceId !== selectedSpaceId) return false;
      if (scope === 'assigned' && t.assigneeIds.length === 0) return false;
      if (scope === 'created' && t.creatorName !== currentUserName) return false;
      if (scope === 'review' && !t.reviewPending) return false;
      if (
        q &&
        !t.title.toLowerCase().includes(q) &&
        !t.key.toLowerCase().includes(q) &&
        !t.labels.some((l) => l.toLowerCase().includes(q))
      ) {
        return false;
      }
      return true;
    });
  }, [tickets, selectedSpaceId, scope, searchQuery, currentUserName]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    setCreating(true);
    try {
      await onCreateTicket({
        title: newTitle.trim(),
        description: newDesc.trim() || undefined,
        spaceId: newSpaceId,
        priority: newPriority,
        status: 'todo',
        assigneeIds: newAssigneeId ? [newAssigneeId] : [],
      });
      setNewTitle('');
      setNewDesc('');
      setCreateOpen(false);
    } finally {
      setCreating(false);
    }
  };

  const stats = useMemo(() => {
    const total = filtered.length;
    const review = filtered.filter((t) => t.reviewPending).length;
    const inProgress = filtered.filter((t) => t.status === 'in_progress').length;
    const done = filtered.filter((t) => t.status === 'done').length;
    const totalHours = filtered.reduce((acc, t) => acc + (t.estimateHours || 0), 0);
    return { total, review, inProgress, done, totalHours };
  }, [filtered]);

  return (
    <div className="flex h-full min-h-0 flex-col bg-white dark:bg-slate-950">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-6 py-3.5 dark:border-slate-800">
        <div className="flex flex-wrap items-center gap-4">
          <h1 className="text-base font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            我的任务
          </h1>
          <div className="flex items-center gap-1 border-l border-slate-200 pl-4 dark:border-slate-800">
            {(
              [
                { id: 'all', label: '全部' },
                { id: 'assigned', label: '已指派' },
                { id: 'created', label: '我创建的' },
                { id: 'review', label: '等你审阅' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setScope(item.id)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  scope === item.id
                    ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-900'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="按空间筛选任务"
            value={selectedSpaceId}
            onChange={(e) => onSpaceChange(e.target.value)}
            className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-700 outline-none focus:border-indigo-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
          >
            <option value="all">全部空间</option>
            {spaces.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => {
              setMultiSelect((v) => !v);
              setSelectedIds([]);
            }}
            className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium ${
              multiSelect
                ? 'border-indigo-600 bg-indigo-50 text-indigo-700 dark:border-indigo-500 dark:bg-indigo-950/50 dark:text-indigo-300'
                : 'border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-900'
            }`}
          >
            <CheckSquare className="h-3.5 w-3.5" />
            多选
          </button>

          <button
            type="button"
            onClick={() => setFindOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-900"
          >
            <Search className="h-3.5 w-3.5" />
            查找
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setDisplayMenuOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-900"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              显示选项
            </button>
            {displayMenuOpen && (
              <div className="absolute right-0 z-20 mt-1.5 w-48 rounded-lg border border-slate-200 bg-white p-3 shadow-lg dark:border-slate-800 dark:bg-slate-900">
                <p className="mb-2 text-[11px] font-medium text-slate-500">卡片与列表展示字段</p>
                <label className="flex cursor-pointer items-center justify-between py-1 text-xs text-slate-700 dark:text-slate-200">
                  <span>子任务进度</span>
                  <input
                    type="checkbox"
                    checked={showSubtasks}
                    onChange={(e) => setShowSubtasks(e.target.checked)}
                    className="accent-indigo-600"
                  />
                </label>
                <label className="flex cursor-pointer items-center justify-between py-1 text-xs text-slate-700 dark:text-slate-200">
                  <span>预估工时</span>
                  <input
                    type="checkbox"
                    checked={showEstimate}
                    onChange={(e) => setShowEstimate(e.target.checked)}
                    className="accent-indigo-600"
                  />
                </label>
                <label className="flex cursor-pointer items-center justify-between py-1 text-xs text-slate-700 dark:text-slate-200">
                  <span>GitLab 关联编号</span>
                  <input
                    type="checkbox"
                    checked={showGitLab}
                    onChange={(e) => setShowGitLab(e.target.checked)}
                    className="accent-indigo-600"
                  />
                </label>
              </div>
            )}
          </div>

          <div className="flex items-center rounded-md border border-slate-200 p-0.5 dark:border-slate-800">
            {(
              [
                { id: 'board', icon: Kanban, label: '看板' },
                { id: 'list', icon: List, label: '列表' },
                { id: 'table', icon: Table2, label: '表格' },
                { id: 'dashboard', icon: BarChart3, label: '仪表盘' },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setViewMode(m.id)}
                className={`inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium ${
                  viewMode === m.id
                    ? 'bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-slate-100'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                <m.icon className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{m.label}</span>
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-md bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700"
          >
            <Plus className="h-3.5 w-3.5" />
            新建任务
          </button>
        </div>
      </div>

      {/* Find bar */}
      {findOpen && (
        <div className="flex items-center gap-2 border-b border-slate-200 bg-slate-50 px-6 py-2 dark:border-slate-800 dark:bg-slate-900/60">
          <Search className="h-3.5 w-3.5 text-slate-400" />
          <input
            autoFocus
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="输入任务编号（如 RKZ-101）、标题或标签快速筛选..."
            className="flex-1 bg-transparent text-xs text-slate-900 outline-none placeholder:text-slate-400 dark:text-slate-100"
          />
          <span className="font-mono text-[11px] text-slate-400 tabular-nums">
            命中 {filtered.length} 项
          </span>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setFindOpen(false);
            }}
            className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Bulk edit bar */}
      {multiSelect && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-indigo-200 bg-indigo-50/70 px-6 py-2 dark:border-indigo-900/60 dark:bg-indigo-950/40">
          <span className="text-xs font-medium text-indigo-900 dark:text-indigo-200">
            已选择 <span className="font-mono tabular-nums">{selectedIds.length}</span> 项任务
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={selectedIds.length === 0}
              onClick={() =>
                onBulkUpdate({ ids: selectedIds, status: 'in_progress' }).then(() => setSelectedIds([]))
              }
              className="rounded border border-indigo-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-indigo-800 dark:bg-slate-900 dark:text-slate-200"
            >
              批量移至进行中
            </button>
            <button
              type="button"
              disabled={selectedIds.length === 0}
              onClick={() =>
                onBulkUpdate({ ids: selectedIds, status: 'done', reviewPending: false }).then(() =>
                  setSelectedIds([])
                )
              }
              className="rounded border border-indigo-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-indigo-800 dark:bg-slate-900 dark:text-slate-200"
            >
              批量标记完成
            </button>
            <button
              type="button"
              disabled={selectedIds.length === 0}
              onClick={() =>
                onBulkUpdate({ ids: selectedIds, priority: 'high' }).then(() => setSelectedIds([]))
              }
              className="rounded border border-indigo-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-indigo-800 dark:bg-slate-900 dark:text-slate-200"
            >
              设为高优先级
            </button>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="min-h-0 flex-1 overflow-auto p-6">
        {viewMode === 'board' && (
          <div className="grid min-h-[420px] grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            {STATUS_COLUMNS.map((colStatus) => {
              const colItems = filtered.filter((t) => t.status === colStatus);
              return (
                <div
                  key={colStatus}
                  className="flex flex-col rounded-lg border border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-900/40"
                >
                  <div className="flex items-center justify-between border-b border-slate-200 px-3.5 py-2.5 dark:border-slate-800">
                    <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                      {STATUS_LABELS[colStatus]}
                    </span>
                    <span className="font-mono text-xs text-slate-400 tabular-nums">
                      {colItems.length}
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col gap-2.5 p-2.5">
                    {colItems.map((ticket) => {
                      const assignee = agents.find((a) => ticket.assigneeIds.includes(a.id));
                      const doneSub = ticket.subtasks.filter((s) => s.done).length;
                      return (
                        <div
                          key={ticket.id}
                          onClick={() =>
                            multiSelect ? toggleSelect(ticket.id) : onOpenTicket(ticket.id)
                          }
                          className={`cursor-pointer rounded-md border bg-white p-3 transition-colors dark:bg-slate-950 ${
                            selectedIds.includes(ticket.id)
                              ? 'border-indigo-500 ring-1 ring-indigo-500'
                              : 'border-slate-200 hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <div className="flex items-center gap-1.5">
                              {multiSelect && (
                                <input
                                  type="checkbox"
                                  checked={selectedIds.includes(ticket.id)}
                                  onChange={() => toggleSelect(ticket.id)}
                                  onClick={(e) => e.stopPropagation()}
                                  className="accent-indigo-600"
                                />
                              )}
                              <span className="font-mono font-medium text-slate-500 tabular-nums dark:text-slate-400">
                                {ticket.key}
                              </span>
                            </div>
                            <span className={`font-medium ${PRIORITY_COLOR[ticket.priority]}`}>
                              {PRIORITY_LABELS[ticket.priority]}
                            </span>
                          </div>
                          <p className="mt-1.5 text-sm font-medium leading-snug text-slate-900 dark:text-slate-100">
                            {ticket.title}
                          </p>
                          <div className="mt-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                            {ticket.reviewPending && (
                              <span className="font-medium text-amber-700 dark:text-amber-400">
                                等你审阅
                              </span>
                            )}
                            {showSubtasks && ticket.subtasks.length > 0 && (
                              <span className="font-mono tabular-nums">
                                子任务 {doneSub}/{ticket.subtasks.length}
                              </span>
                            )}
                            {showEstimate && ticket.estimateHours && (
                              <span className="font-mono tabular-nums">{ticket.estimateHours}h</span>
                            )}
                            {showGitLab && ticket.gitlabIssueIid && (
                              <span className="inline-flex items-center gap-0.5 font-mono">
                                <GitBranch className="h-3 w-3" />#{ticket.gitlabIssueIid}
                              </span>
                            )}
                          </div>
                          <div className="mt-2.5 flex items-center justify-between border-t border-slate-100 pt-2 text-[11px] text-slate-500 dark:border-slate-900 dark:text-slate-400">
                            <span className="truncate">{assignee ? assignee.name : '未指派'}</span>
                            <span className="font-mono tabular-nums">{ticket.updatedAt}</span>
                          </div>
                        </div>
                      );
                    })}
                    {colItems.length === 0 && (
                      <div className="py-8 text-center text-xs text-slate-400">暂无任务</div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {viewMode === 'list' && (
          <div className="divide-y divide-slate-200 rounded-lg border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
            {filtered.map((ticket) => {
              const assignee = agents.find((a) => ticket.assigneeIds.includes(a.id));
              return (
                <div
                  key={ticket.id}
                  onClick={() => (multiSelect ? toggleSelect(ticket.id) : onOpenTicket(ticket.id))}
                  className="flex cursor-pointer flex-wrap items-center justify-between gap-3 px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-900/60"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    {multiSelect && (
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(ticket.id)}
                        onChange={() => toggleSelect(ticket.id)}
                        onClick={(e) => e.stopPropagation()}
                        className="accent-indigo-600"
                      />
                    )}
                    <span className="w-20 shrink-0 font-mono text-xs font-medium text-slate-500 tabular-nums">
                      {ticket.key}
                    </span>
                    <span className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                      {ticket.title}
                    </span>
                    {ticket.reviewPending && (
                      <span className="shrink-0 text-xs font-medium text-amber-700 dark:text-amber-400">
                        · 等你审阅
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
                    <span className={PRIORITY_COLOR[ticket.priority]}>
                      {PRIORITY_LABELS[ticket.priority]}
                    </span>
                    <select
                      aria-label="变更任务状态"
                      value={ticket.status}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => void onQuickStatusChange(ticket.id, e.target.value as TicketStatus)}
                      className="rounded border border-slate-200 bg-white px-2 py-0.5 text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
                    >
                      {STATUS_COLUMNS.map((st) => (
                        <option key={st} value={st}>
                          {STATUS_LABELS[st]}
                        </option>
                      ))}
                    </select>
                    <span className="w-24 truncate text-right">{assignee?.name || '未指派'}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {viewMode === 'table' && (
          <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
            <table className="w-full border-collapse text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-2.5 font-medium">编号</th>
                  <th className="px-4 py-2.5 font-medium">任务标题</th>
                  <th className="px-4 py-2.5 font-medium">状态</th>
                  <th className="px-4 py-2.5 font-medium">优先级</th>
                  <th className="px-4 py-2.5 font-medium">负责人</th>
                  <th className="px-4 py-2.5 font-medium">子任务</th>
                  <th className="px-4 py-2.5 text-right font-medium">工时</th>
                  <th className="px-4 py-2.5 text-right font-medium">截止日期</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-900">
                {filtered.map((ticket) => {
                  const assignee = agents.find((a) => ticket.assigneeIds.includes(a.id));
                  return (
                    <tr
                      key={ticket.id}
                      onClick={() => onOpenTicket(ticket.id)}
                      className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-900/50"
                    >
                      <td className="px-4 py-2.5 font-mono text-slate-500 tabular-nums">
                        {ticket.key}
                      </td>
                      <td className="max-w-md truncate px-4 py-2.5 font-medium text-slate-900 dark:text-slate-100">
                        {ticket.title}
                      </td>
                      <td className="px-4 py-2.5 text-slate-600 dark:text-slate-300">
                        {STATUS_LABELS[ticket.status]}
                      </td>
                      <td className={`px-4 py-2.5 font-medium ${PRIORITY_COLOR[ticket.priority]}`}>
                        {PRIORITY_LABELS[ticket.priority]}
                      </td>
                      <td className="px-4 py-2.5 text-slate-600 dark:text-slate-300">
                        {assignee?.name || '—'}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-slate-500 tabular-nums">
                        {ticket.subtasks.filter((s) => s.done).length}/{ticket.subtasks.length}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-slate-600 tabular-nums dark:text-slate-300">
                        {ticket.estimateHours ? `${ticket.estimateHours}h` : '—'}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-slate-500 tabular-nums">
                        {ticket.dueDate || '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {viewMode === 'dashboard' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {[
                { label: '当前筛选任务', value: stats.total, sub: '跨空间汇总' },
                { label: '等你审阅', value: stats.review, sub: '需人工确认收口' },
                { label: '进行中', value: stats.inProgress, sub: 'Agent / 成员推进中' },
                { label: '累计预估工时', value: `${stats.totalHours}h`, sub: `已完成 ${stats.done} 项` },
              ].map((card) => (
                <div
                  key={card.label}
                  className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950"
                >
                  <p className="text-xs text-slate-500 dark:text-slate-400">{card.label}</p>
                  <p className="mt-1.5 font-mono text-2xl font-semibold tracking-tight text-slate-900 tabular-nums dark:text-slate-100">
                    {card.value}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-400">{card.sub}</p>
                </div>
              ))}
            </div>

            <div className="rounded-lg border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-950">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                状态分布与交付进度
              </h3>
              <div className="mt-4 space-y-3">
                {STATUS_COLUMNS.map((st) => {
                  const count = filtered.filter((t) => t.status === st).length;
                  const pct = stats.total > 0 ? Math.round((count / stats.total) * 100) : 0;
                  return (
                    <div key={st} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-700 dark:text-slate-300">{STATUS_LABELS[st]}</span>
                        <span className="font-mono text-slate-500 tabular-nums">
                          {count} 项 ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-900">
                        <div
                          className="h-full rounded-full bg-indigo-600 transition-all dark:bg-indigo-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Create Ticket Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <form
            onSubmit={handleCreate}
            className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-5 shadow-xl dark:border-slate-800 dark:bg-slate-950"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">新建任务</h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                  任务标题
                </label>
                <input
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="例如：配置企业微信审批回调并同步任务状态"
                  className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                  详细描述
                </label>
                <textarea
                  rows={3}
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="补充验收标准、关联仓库或约束条件..."
                  className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                    所属空间
                  </label>
                  <select
                    value={newSpaceId}
                    onChange={(e) => setNewSpaceId(e.target.value)}
                    className="mt-1 w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
                  >
                    {spaces.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                    优先级
                  </label>
                  <select
                    value={newPriority}
                    onChange={(e) => setNewPriority(e.target.value as TicketPriority)}
                    className="mt-1 w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
                  >
                    {(['urgent', 'high', 'medium', 'low'] as const).map((p) => (
                      <option key={p} value={p}>
                        {PRIORITY_LABELS[p]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                    指派 Agent
                  </label>
                  <select
                    value={newAssigneeId}
                    onChange={(e) => setNewAssigneeId(e.target.value)}
                    className="mt-1 w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
                  >
                    <option value="">暂不指派</option>
                    {agents.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-md border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-900"
              >
                取消
              </button>
              <button
                type="submit"
                disabled={creating || !newTitle.trim()}
                className="rounded-md bg-indigo-600 px-4 py-1.5 text-xs font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                {creating ? '创建中...' : '创建任务'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
