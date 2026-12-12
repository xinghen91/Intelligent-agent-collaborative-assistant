import { useState } from 'react';
import {
  Bot,
  Check,
  CheckCircle2,
  CornerDownRight,
  FileCode2,
  GitBranch,
  MessageSquare,
  PanelRightClose,
  PanelRightOpen,
  Plus,
  Send,
  X,
} from 'lucide-react';
import {
  PRIORITY_LABELS,
  RUNTIME_LABELS,
  STATUS_LABELS,
  type AgentBot,
  type RuntimeProvider,
  type Space,
  type Subtask,
  type Ticket,
  type TicketPriority,
  type TicketStatus,
} from '../shared/workspace-data';

interface TicketDetailModalProps {
  ticket: Ticket;
  spaces: Space[];
  agents: AgentBot[];
  onClose: () => void;
  onUpdateTicket: (ticketId: string, patch: Partial<Ticket>) => Promise<void>;
  onAddComment: (ticketId: string, content: string, parentId?: string) => Promise<void>;
  onToggleResolveComment: (ticketId: string, commentId: string) => Promise<void>;
  onReactComment: (ticketId: string, commentId: string, emoji: string) => Promise<void>;
  onSendInlineChat: (ticketId: string, content: string, runtime: RuntimeProvider) => Promise<void>;
}

const QUICK_REPLIES = ['已审阅通过，可以合并', '请补充单元测试验证', '先保留在当前分支待联调'];

export function TicketDetailModal({
  ticket,
  spaces,
  agents,
  onClose,
  onUpdateTicket,
  onAddComment,
  onToggleResolveComment,
  onReactComment,
  onSendInlineChat,
}: TicketDetailModalProps) {
  const [rightPaneOpen, setRightPaneOpen] = useState(true);
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('');
  const [commentText, setCommentText] = useState('');
  const [replyToId, setReplyToId] = useState<string | null>(null);
  const [inlinePrompt, setInlinePrompt] = useState('');
  const [runtime, setRuntime] = useState<RuntimeProvider>('claude-code');
  const [sendingChat, setSendingChat] = useState(false);

  const space = spaces.find((s) => s.id === ticket.spaceId);
  const doneSubtasks = ticket.subtasks.filter((s) => s.done).length;
  const subtaskPct =
    ticket.subtasks.length > 0 ? Math.round((doneSubtasks / ticket.subtasks.length) * 100) : 0;

  const handleAddSubtask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubtaskTitle.trim()) return;
    const next: Subtask[] = [
      ...ticket.subtasks,
      {
        id: `st-${Date.now()}`,
        title: newSubtaskTitle.trim(),
        done: false,
        assigneeName: '陈宇轩',
        createdAt: '刚刚',
      },
    ];
    setNewSubtaskTitle('');
    await onUpdateTicket(ticket.id, { subtasks: next });
  };

  const handleToggleSubtask = async (subId: string) => {
    const next = ticket.subtasks.map((s) => (s.id === subId ? { ...s, done: !s.done } : s));
    await onUpdateTicket(ticket.id, { subtasks: next });
  };

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    const text = commentText.trim();
    setCommentText('');
    await onAddComment(ticket.id, text, replyToId || undefined);
    setReplyToId(null);
  };

  const handleInlineChatSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inlinePrompt.trim() || sendingChat) return;
    const prompt = inlinePrompt.trim();
    setInlinePrompt('');
    setSendingChat(true);
    try {
      await onSendInlineChat(ticket.id, prompt, runtime);
    } finally {
      setSendingChat(false);
    }
  };

  const topComments = ticket.comments.filter((c) => !c.parentId);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex h-[88vh] w-full max-w-6xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-950"
      >
        {/* Top Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3 dark:border-slate-800">
          <div className="flex items-center gap-2.5 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
              {ticket.key}
            </span>
            <span>·</span>
            <span>{space?.name || '默认空间'}</span>
            {ticket.gitlabIssueIid && (
              <>
                <span>·</span>
                <span className="inline-flex items-center gap-1 font-mono text-indigo-600 dark:text-indigo-400">
                  <GitBranch className="h-3.5 w-3.5" />
                  GitLab #{ticket.gitlabIssueIid}
                </span>
              </>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setRightPaneOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-900"
            >
              {rightPaneOpen ? (
                <>
                  <PanelRightClose className="h-3.5 w-3.5" />
                  收起 AI 协同栏
                </>
              ) : (
                <>
                  <PanelRightOpen className="h-3.5 w-3.5" />
                  展开 AI 协同栏
                </>
              )}
            </button>
            <button
              type="button"
              aria-label="关闭任务详情"
              onClick={onClose}
              className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-900 dark:hover:text-slate-200"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* 3-Pane Body */}
        <div
          className={`grid min-h-0 flex-1 grid-cols-1 ${
            rightPaneOpen
              ? 'lg:grid-cols-[minmax(0,1.25fr)_250px_minmax(320px,0.95fr)]'
              : 'lg:grid-cols-[minmax(0,1fr)_270px]'
          }`}
        >
          {/* Left Pane: Description, Subtasks, Threaded Comments */}
          <div className="overflow-y-auto border-r border-slate-200 p-6 dark:border-slate-800">
            <h2 className="text-lg font-semibold leading-snug text-slate-900 dark:text-slate-100">
              {ticket.title}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {ticket.description}
            </p>

            {/* Subtasks Section */}
            <section className="mt-6 border-t border-slate-200 pt-5 dark:border-slate-800">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  子任务
                </h3>
                <span className="font-mono text-xs text-slate-500 tabular-nums">
                  {doneSubtasks}/{ticket.subtasks.length} ({subtaskPct}%)
                </span>
              </div>
              {ticket.subtasks.length > 0 && (
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-900">
                  <div
                    className="h-full rounded-full bg-indigo-600 transition-all dark:bg-indigo-500"
                    style={{ width: `${subtaskPct}%` }}
                  />
                </div>
              )}

              <ul className="mt-3 divide-y divide-slate-100 dark:divide-slate-900">
                {ticket.subtasks.map((sub) => (
                  <li key={sub.id} className="flex items-center justify-between gap-2 py-2">
                    <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5">
                      <input
                        type="checkbox"
                        checked={sub.done}
                        onChange={() => void handleToggleSubtask(sub.id)}
                        className="h-3.5 w-3.5 accent-indigo-600"
                      />
                      <span
                        className={`truncate text-sm ${
                          sub.done
                            ? 'text-slate-400 line-through'
                            : 'text-slate-800 dark:text-slate-200'
                        }`}
                      >
                        {sub.title}
                      </span>
                    </label>
                    <span className="shrink-0 text-[11px] text-slate-400">{sub.assigneeName}</span>
                  </li>
                ))}
              </ul>

              <form onSubmit={handleAddSubtask} className="mt-3 flex items-center gap-2">
                <input
                  value={newSubtaskTitle}
                  onChange={(e) => setNewSubtaskTitle(e.target.value)}
                  placeholder="添加新的子任务..."
                  className="flex-1 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-900"
                >
                  <Plus className="h-3.5 w-3.5" />
                  添加
                </button>
              </form>
            </section>

            {/* Threaded Comments */}
            <section className="mt-6 border-t border-slate-200 pt-5 dark:border-slate-800">
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  <MessageSquare className="h-3.5 w-3.5" />
                  讨论与审阅记录 ({ticket.comments.length})
                </h3>
              </div>

              <div className="mt-3 space-y-3">
                {topComments.map((comment) => {
                  const replies = ticket.comments.filter((c) => c.parentId === comment.id);
                  return (
                    <div
                      key={comment.id}
                      className={`rounded-lg border p-3.5 ${
                        comment.resolved
                          ? 'border-slate-100 bg-slate-50/70 opacity-75 dark:border-slate-900 dark:bg-slate-900/30'
                          : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-900 dark:text-slate-100">
                            {comment.authorName}
                          </span>
                          <span className="text-slate-400">{comment.createdAt}</span>
                          {comment.resolved && (
                            <span className="font-medium text-emerald-600 dark:text-emerald-400">
                              · 已解决
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setReplyToId(comment.id)}
                            className="text-slate-500 hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-400"
                          >
                            回复
                          </button>
                          <button
                            type="button"
                            onClick={() => void onToggleResolveComment(ticket.id, comment.id)}
                            className="inline-flex items-center gap-1 text-slate-500 hover:text-emerald-600 dark:text-slate-400 dark:hover:text-emerald-400"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            {comment.resolved ? '重新打开' : '标为解决'}
                          </button>
                        </div>
                      </div>
                      <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                        {comment.content}
                      </p>
                      <div className="mt-2.5 flex items-center gap-2">
                        {['👍', '🚀', '👀'].map((emoji) => {
                          const existing = comment.reactions.find((r) => r.emoji === emoji);
                          return (
                            <button
                              key={emoji}
                              type="button"
                              onClick={() => void onReactComment(ticket.id, comment.id, emoji)}
                              className={`rounded border px-1.5 py-0.5 text-[11px] ${
                                existing
                                  ? 'border-indigo-300 bg-indigo-50 text-indigo-700 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300'
                                  : 'border-slate-200 text-slate-500 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-900'
                              }`}
                            >
                              {emoji} {existing ? existing.users.length : ''}
                            </button>
                          );
                        })}
                      </div>

                      {replies.length > 0 && (
                        <div className="mt-3 space-y-2 border-l-2 border-slate-200 pl-3 dark:border-slate-800">
                          {replies.map((rep) => (
                            <div key={rep.id} className="text-xs">
                              <div className="flex items-center gap-2">
                                <CornerDownRight className="h-3 w-3 text-slate-400" />
                                <span className="font-medium text-slate-800 dark:text-slate-200">
                                  {rep.authorName}
                                </span>
                                <span className="text-slate-400">{rep.createdAt}</span>
                              </div>
                              <p className="mt-1 pl-5 text-slate-600 dark:text-slate-300">
                                {rep.content}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Quick replies & comment form */}
              <div className="mt-4">
                <div className="mb-2 flex flex-wrap items-center gap-1.5">
                  {QUICK_REPLIES.map((qr) => (
                    <button
                      key={qr}
                      type="button"
                      onClick={() => setCommentText(qr)}
                      className="rounded border border-slate-200 px-2 py-0.5 text-[11px] text-slate-600 hover:border-indigo-300 hover:text-indigo-700 dark:border-slate-800 dark:text-slate-400 dark:hover:text-indigo-300"
                    >
                      {qr}
                    </button>
                  ))}
                </div>
                {replyToId && (
                  <div className="mb-1.5 flex items-center justify-between text-xs text-indigo-600 dark:text-indigo-400">
                    <span>正在回复线程评论</span>
                    <button type="button" onClick={() => setReplyToId(null)}>
                      取消回复
                    </button>
                  </div>
                )}
                <form onSubmit={handleCommentSubmit} className="flex gap-2">
                  <input
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    placeholder="发表评论或审阅意见..."
                    className="flex-1 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
                  />
                  <button
                    type="submit"
                    className="rounded-md bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900"
                  >
                    发送
                  </button>
                </form>
              </div>
            </section>
          </div>

          {/* Middle Pane: Attributes */}
          <div className="overflow-y-auto border-r border-slate-200 bg-slate-50/50 p-5 dark:border-slate-800 dark:bg-slate-900/30">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              任务属性
            </h3>
            <div className="mt-4 space-y-4 text-xs">
              <div>
                <label className="block text-slate-500 dark:text-slate-400">当前状态</label>
                <select
                  value={ticket.status}
                  onChange={(e) =>
                    void onUpdateTicket(ticket.id, { status: e.target.value as TicketStatus })
                  }
                  className="mt-1 w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-slate-800 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
                >
                  {(['todo', 'in_progress', 'in_review', 'done', 'cancelled'] as const).map((s) => (
                    <option key={s} value={s}>
                      {STATUS_LABELS[s]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-500 dark:text-slate-400">优先级</label>
                <select
                  value={ticket.priority}
                  onChange={(e) =>
                    void onUpdateTicket(ticket.id, { priority: e.target.value as TicketPriority })
                  }
                  className="mt-1 w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-slate-800 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
                >
                  {(['urgent', 'high', 'medium', 'low'] as const).map((p) => (
                    <option key={p} value={p}>
                      {PRIORITY_LABELS[p]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-500 dark:text-slate-400">负责人 / Agent</label>
                <select
                  value={ticket.assigneeIds[0] || ''}
                  onChange={(e) =>
                    void onUpdateTicket(ticket.id, {
                      assigneeIds: e.target.value ? [e.target.value] : [],
                    })
                  }
                  className="mt-1 w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-slate-800 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
                >
                  <option value="">未指派</option>
                  {agents.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} ({RUNTIME_LABELS[a.runtimeProvider]})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-between rounded-md border border-slate-200 bg-white px-3 py-2 dark:border-slate-800 dark:bg-slate-950">
                <span className="font-medium text-slate-700 dark:text-slate-300">等你审阅</span>
                <button
                  type="button"
                  onClick={() => void onUpdateTicket(ticket.id, { reviewPending: !ticket.reviewPending })}
                  className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium ${
                    ticket.reviewPending
                      ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                      : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                  }`}
                >
                  <Check className="h-3 w-3" />
                  {ticket.reviewPending ? '已开启' : '关闭'}
                </button>
              </div>

              <div className="space-y-2 border-t border-slate-200 pt-3 dark:border-slate-800">
                <div className="flex justify-between">
                  <span className="text-slate-500">创建人</span>
                  <span className="text-slate-800 dark:text-slate-200">{ticket.creatorName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">关注人</span>
                  <span className="text-slate-800 dark:text-slate-200">
                    {ticket.followers.join('、')}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">所属迭代</span>
                  <span className="text-slate-800 dark:text-slate-200">
                    {ticket.sprintName || '未排期'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">预估工时</span>
                  <span className="font-mono text-slate-800 tabular-nums dark:text-slate-200">
                    {ticket.estimateHours ? `${ticket.estimateHours}h` : '—'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">截止日期</span>
                  <span className="font-mono text-slate-800 tabular-nums dark:text-slate-200">
                    {ticket.dueDate || '—'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Pane: Inline AI Chat & Artifacts */}
          {rightPaneOpen && (
            <div className="flex min-h-0 flex-col bg-white dark:bg-slate-950">
              <div className="flex items-center justify-between border-b border-slate-200 px-4 py-2.5 dark:border-slate-800">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200">
                  <Bot className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                  任务内联 AI 协同
                </div>
                <select
                  aria-label="选择执行 Runtime"
                  value={runtime}
                  onChange={(e) => setRuntime(e.target.value as RuntimeProvider)}
                  className="rounded border border-slate-200 bg-white px-2 py-0.5 text-[11px] text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
                >
                  {(Object.keys(RUNTIME_LABELS) as RuntimeProvider[]).map((rt) => (
                    <option key={rt} value={rt}>
                      {RUNTIME_LABELS[rt]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex-1 space-y-3 overflow-y-auto p-4">
                {ticket.inlineChat.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-slate-200 p-4 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                    在此直接向关联 Agent 下达代码检查、子任务拆解或测试验证指令，无需离开当前任务。
                  </div>
                ) : (
                  ticket.inlineChat.map((msg) => (
                    <div
                      key={msg.id}
                      className={`rounded-lg border p-3 text-xs ${
                        msg.role === 'user'
                          ? 'ml-6 border-indigo-200 bg-indigo-50/70 text-slate-900 dark:border-indigo-900/60 dark:bg-indigo-950/30 dark:text-slate-100'
                          : 'mr-4 border-slate-200 bg-slate-50 text-slate-800 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-200'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px] text-slate-500">
                        <span className="font-medium text-slate-700 dark:text-slate-300">
                          {msg.authorName}
                          {msg.runtime ? ` · ${RUNTIME_LABELS[msg.runtime]}` : ''}
                        </span>
                        <span className="font-mono tabular-nums">
                          {msg.durationSec ? `${msg.durationSec}s · ` : ''}
                          {msg.timestamp}
                        </span>
                      </div>
                      <p className="mt-1.5 whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                      {msg.steps && msg.steps.length > 0 && (
                        <details className="mt-2 border-t border-slate-200/70 pt-2 dark:border-slate-800">
                          <summary className="cursor-pointer text-[11px] font-medium text-slate-500">
                            执行步骤 ({msg.steps.length})
                          </summary>
                          <ol className="mt-1 list-decimal space-y-0.5 pl-4 text-[11px] text-slate-500">
                            {msg.steps.map((st, idx) => (
                              <li key={idx}>{st}</li>
                            ))}
                          </ol>
                        </details>
                      )}
                      {msg.artifactTitle && (
                        <div className="mt-2 rounded border border-slate-200 bg-white p-2 dark:border-slate-800 dark:bg-slate-950">
                          <div className="flex items-center gap-1 font-mono text-[11px] font-medium text-indigo-600 dark:text-indigo-400">
                            <FileCode2 className="h-3.5 w-3.5" />
                            {msg.artifactTitle}
                          </div>
                          {msg.artifactContent && (
                            <pre className="mt-1 overflow-x-auto whitespace-pre-wrap font-mono text-[11px] text-slate-600 dark:text-slate-400">
                              {msg.artifactContent}
                            </pre>
                          )}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>

              <form
                onSubmit={handleInlineChatSubmit}
                className="border-t border-slate-200 p-3 dark:border-slate-800"
              >
                <div className="flex items-center gap-2">
                  <input
                    value={inlinePrompt}
                    onChange={(e) => setInlinePrompt(e.target.value)}
                    placeholder="向任务 Agent 发送指令..."
                    className="flex-1 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
                  />
                  <button
                    type="submit"
                    disabled={sendingChat || !inlinePrompt.trim()}
                    className="inline-flex items-center gap-1 rounded-md bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
                  >
                    <Send className="h-3.5 w-3.5" />
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
