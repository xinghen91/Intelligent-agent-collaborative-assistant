import { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  CheckCheck,
  Clock,
  Inbox,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import {
  STATUS_LABELS,
  type InboxItem,
  type InboxTab,
  type Space,
  type Ticket,
} from '../shared/workspace-data';

interface InboxViewProps {
  items: InboxItem[];
  spaces: Space[];
  tickets: Ticket[];
  selectedSpaceId: string;
  onSpaceChange: (spaceId: string) => void;
  onInboxAction: (
    action: 'read' | 'unread' | 'snooze' | 'clear' | 'restore' | 'readAll' | 'clearRead',
    id?: string
  ) => Promise<void>;
  onOpenTicket: (ticketId: string) => void;
}

const KIND_LABELS: Record<InboxItem['kind'], string> = {
  review: '等你审阅',
  mention: '提及了你',
  assign: '任务指派',
  agent_done: 'Agent 完成',
  gitlab_sync: 'GitLab 同步',
};

const KIND_TONES: Record<InboxItem['kind'], string> = {
  review: 'text-amber-700 dark:text-amber-400',
  mention: 'text-indigo-600 dark:text-indigo-400',
  assign: 'text-sky-700 dark:text-sky-400',
  agent_done: 'text-emerald-700 dark:text-emerald-400',
  gitlab_sync: 'text-slate-600 dark:text-slate-400',
};

export function InboxView({
  items,
  spaces,
  tickets,
  selectedSpaceId,
  onSpaceChange,
  onInboxAction,
  onOpenTicket,
}: InboxViewProps) {
  const [tab, setTab] = useState<InboxTab>('inbox');
  const [importance, setImportance] = useState<'all' | 'important' | 'other'>('all');
  const [selectedId, setSelectedId] = useState<string | null>(items[0]?.id || null);

  const filtered = useMemo(() => {
    return items.filter((item) => {
      if (item.tab !== tab) return false;
      if (selectedSpaceId !== 'all' && item.spaceId !== selectedSpaceId) return false;
      if (importance !== 'all' && item.importance !== importance) return false;
      return true;
    });
  }, [items, tab, selectedSpaceId, importance]);

  const activeItem = filtered.find((i) => i.id === selectedId) || filtered[0] || null;
  const activeTicket = activeItem ? tickets.find((t) => t.id === activeItem.ticketId) : null;

  const counts = useMemo(
    () => ({
      inbox: items.filter((i) => i.tab === 'inbox').length,
      unread: items.filter((i) => i.tab === 'inbox' && !i.read).length,
      snoozed: items.filter((i) => i.tab === 'snoozed').length,
      cleared: items.filter((i) => i.tab === 'cleared').length,
    }),
    [items]
  );

  return (
    <div className="flex h-full min-h-0 flex-col bg-white dark:bg-slate-950">
      {/* Header Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-6 py-3.5 dark:border-slate-800">
        <div className="flex items-center gap-6">
          <div>
            <h1 className="text-base font-semibold tracking-tight text-slate-900 dark:text-slate-100">
              收件箱
            </h1>
          </div>
          <div className="flex items-center gap-1 border-l border-slate-200 pl-5 dark:border-slate-800">
            {(
              [
                { id: 'inbox', label: '收件箱', count: counts.inbox },
                { id: 'snoozed', label: '稍后', count: counts.snoozed },
                { id: 'cleared', label: '已清理', count: counts.cleared },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  tab === t.id
                    ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-900'
                }`}
              >
                {t.label} <span className="ml-1 font-mono tabular-nums opacity-75">{t.count}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-md border border-slate-200 p-0.5 dark:border-slate-800">
            {(
              [
                { id: 'all', label: '全部' },
                { id: 'important', label: '重要' },
                { id: 'other', label: '其他' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setImportance(f.id)}
                className={`rounded px-2 py-0.5 text-xs font-medium transition-colors ${
                  importance === f.id
                    ? 'bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-slate-100'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <select
            aria-label="筛选空间"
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

          {tab === 'inbox' && (
            <>
              <button
                type="button"
                onClick={() => onInboxAction('readAll')}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-900"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                全部已读
              </button>
              <button
                type="button"
                onClick={() => onInboxAction('clearRead')}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-900"
              >
                <Trash2 className="h-3.5 w-3.5" />
                清理已读
              </button>
            </>
          )}
        </div>
      </div>

      {/* Split Pane: List + Inline Preview */}
      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[minmax(0,1.15fr)_minmax(340px,0.85fr)]">
        {/* Left List */}
        <div className="overflow-y-auto border-r border-slate-200 dark:border-slate-800">
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <Inbox className="mb-3 h-7 w-7 text-slate-300 dark:text-slate-700" />
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">当前列表为空</p>
              <p className="mt-1 text-xs text-slate-500">
                新的审阅请求、任务提及与 GitLab 同步提醒会聚合展示在这里。
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-900">
              {filtered.map((item) => {
                const space = spaces.find((s) => s.id === item.spaceId);
                const isSelected = activeItem?.id === item.id;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedId(item.id);
                        if (!item.read) void onInboxAction('read', item.id);
                      }}
                      className={`group flex w-full items-start gap-3 px-5 py-3.5 text-left transition-colors ${
                        isSelected
                          ? 'bg-indigo-50/70 dark:bg-indigo-950/30'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-900/60'
                      }`}
                    >
                      <span
                        className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                          item.read ? 'bg-transparent' : 'bg-indigo-600 dark:bg-indigo-400'
                        }`}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-2 text-xs">
                            <span className="font-mono font-medium text-slate-500 tabular-nums dark:text-slate-400">
                              {item.ticketKey}
                            </span>
                            <span className="text-slate-300 dark:text-slate-700">·</span>
                            <span className={`font-medium ${KIND_TONES[item.kind]}`}>
                              {KIND_LABELS[item.kind]}
                            </span>
                            {space && (
                              <>
                                <span className="text-slate-300 dark:text-slate-700">·</span>
                                <span className="truncate text-slate-500 dark:text-slate-400">
                                  {space.name}
                                </span>
                              </>
                            )}
                          </div>
                          <span className="shrink-0 font-mono text-[11px] text-slate-400 tabular-nums">
                            {item.createdAt}
                          </span>
                        </div>
                        <p
                          className={`mt-1 truncate text-sm ${
                            item.read
                              ? 'font-normal text-slate-700 dark:text-slate-300'
                              : 'font-semibold text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {item.title}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                          {item.actorName} · {item.summary}
                        </p>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Right Detail Preview */}
        <div className="hidden min-h-0 flex-col overflow-y-auto bg-slate-50/50 p-6 lg:flex dark:bg-slate-900/30">
          {activeItem ? (
            <div className="flex flex-col gap-5">
              <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-mono font-semibold text-slate-700 dark:text-slate-200">
                      {activeItem.ticketKey}
                    </span>
                    <span>·</span>
                    <span className={KIND_TONES[activeItem.kind]}>{KIND_LABELS[activeItem.kind]}</span>
                    <span>·</span>
                    <span>{activeItem.createdAt}</span>
                  </div>
                  <h2 className="mt-1.5 text-base font-semibold text-slate-900 dark:text-slate-100">
                    {activeItem.title}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenTicket(activeItem.ticketId)}
                  className="inline-flex shrink-0 items-center gap-1 rounded-md bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700"
                >
                  打开任务
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onInboxAction(activeItem.read ? 'unread' : 'read', activeItem.id)}
                  className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
                >
                  <Check className="h-3.5 w-3.5" />
                  {activeItem.read ? '标为未读' : '标为已读'}
                </button>
                {activeItem.tab !== 'snoozed' && (
                  <button
                    type="button"
                    onClick={() => onInboxAction('snooze', activeItem.id)}
                    className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
                  >
                    <Clock className="h-3.5 w-3.5" />
                    稍后提醒
                  </button>
                )}
                {activeItem.tab === 'inbox' ? (
                  <button
                    type="button"
                    onClick={() => onInboxAction('clear', activeItem.id)}
                    className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    清理归档
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onInboxAction('restore', activeItem.id)}
                    className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    移回收件箱
                  </button>
                )}
              </div>

              <div className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">事件摘要</p>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-800 dark:text-slate-200">
                  {activeItem.summary}
                </p>
                <div className="mt-3 flex items-center gap-3 border-t border-slate-100 pt-3 text-xs text-slate-500 dark:border-slate-900 dark:text-slate-400">
                  <span>触发人：{activeItem.actorName}</span>
                  {activeItem.snoozedUntil && <span>· 提醒时间：{activeItem.snoozedUntil}</span>}
                </div>
              </div>

              {activeTicket && (
                <div className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">关联任务上下文</p>
                    <span className="font-mono text-xs text-slate-600 dark:text-slate-300">
                      {STATUS_LABELS[activeTicket.status]}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm font-medium text-slate-900 dark:text-slate-100">
                    {activeTicket.title}
                  </p>
                  <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {activeTicket.description}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-mono tabular-nums">
                      子任务 {activeTicket.subtasks.filter((s) => s.done).length}/{activeTicket.subtasks.length}
                    </span>
                    <span>·</span>
                    <span className="font-mono tabular-nums">评论 {activeTicket.comments.length}</span>
                    {activeTicket.gitlabIssueIid && (
                      <>
                        <span>·</span>
                        <span className="font-mono">GitLab #{activeTicket.gitlabIssueIid}</span>
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="flex h-full items-center justify-center text-xs text-slate-400">
              选择左侧一条通知以查看详情
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
