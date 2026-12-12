import { useState } from 'react';
import {
  Code2,
  Copy,
  FileText,
  GitFork,
  Hash,
  LayoutGrid,
  MessageCircle,
  PanelRight,
  Plus,
  Quote,
  Send,
  X,
} from 'lucide-react';
import {
  RUNTIME_LABELS,
  type AgentBot,
  type ChatSession,
  type PermissionMode,
  type RuntimeProvider,
  type Space,
  type ThinkingLevel,
} from '../shared/workspace-data';

interface ChatViewProps {
  sessions: ChatSession[];
  spaces: Space[];
  agents: AgentBot[];
  activeSessionId: string;
  onSelectSession: (id: string) => void;
  onCreateSession: (payload: { title?: string; parentSessionId?: string }) => Promise<void>;
  onUpdateSession: (
    id: string,
    patch: { status?: ChatSession['status']; runtimeProvider?: RuntimeProvider }
  ) => Promise<void>;
  onSendMessage: (payload: {
    sessionId: string;
    content: string;
    botId: string;
    runtimeProvider: RuntimeProvider;
    permissionMode: PermissionMode;
    thinkingLevel: ThinkingLevel;
  }) => Promise<void>;
}

type ChatLayoutMode = 'wechat' | 'slack' | 'multi';

const SESSION_STATUS_LABELS: Record<ChatSession['status'], string> = {
  active: '进行中',
  completed: '已完成',
  archived: '已废弃',
};

export function ChatView({
  sessions,
  spaces,
  agents,
  activeSessionId,
  onSelectSession,
  onCreateSession,
  onUpdateSession,
  onSendMessage,
}: ChatViewProps) {
  const [layoutMode, setLayoutMode] = useState<ChatLayoutMode>('wechat');
  const [artifactOpen, setArtifactOpen] = useState(false);
  const [rawMsgId, setRawMsgId] = useState<string | null>(null);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const activeSession = sessions.find((s) => s.id === activeSessionId) || sessions[0];
  const artifacts =
    activeSession?.messages.filter((m) => m.artifactTitle && m.artifactContent) || [];

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSession || !input.trim() || sending) return;
    const content = input.trim();
    setInput('');
    setSending(true);
    try {
      await onSendMessage({
        sessionId: activeSession.id,
        content,
        botId: activeSession.botId,
        runtimeProvider: activeSession.runtimeProvider,
        permissionMode: activeSession.permissionMode,
        thinkingLevel: activeSession.thinkingLevel,
      });
    } finally {
      setSending(false);
    }
  };

  const handleCopy = (id: string, text: string) => {
    void navigator.clipboard?.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1200);
  };

  const renderMessageList = (session: ChatSession, compact = false) => (
    <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
      {session.messages.length === 0 ? (
        <div className="py-12 text-center text-xs text-slate-400">
          暂无对话消息，在下方输入指令开始协作。
        </div>
      ) : (
        session.messages.map((msg, idx) => (
          <div
            key={msg.id}
            id={`msg-${session.id}-${idx}`}
            className={
              layoutMode === 'wechat' && !compact
                ? `flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`
                : 'border-b border-slate-100 pb-3.5 last:border-b-0 dark:border-slate-900'
            }
          >
            <div
              className={
                layoutMode === 'wechat' && !compact
                  ? `max-w-2xl rounded-xl border p-3.5 ${
                      msg.role === 'user'
                        ? 'border-indigo-200 bg-indigo-50/70 dark:border-indigo-900/60 dark:bg-indigo-950/30'
                        : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950'
                    }`
                  : 'w-full'
              }
            >
              <div className="flex items-center justify-between gap-3 text-[11px] text-slate-500">
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  {msg.authorName}
                  {msg.runtime ? ` · ${RUNTIME_LABELS[msg.runtime]}` : ''}
                </span>
                <div className="flex items-center gap-2">
                  <span className="font-mono tabular-nums">
                    {msg.durationSec ? `${msg.durationSec}s · ` : ''}
                    {msg.timestamp}
                  </span>
                  <button
                    type="button"
                    title="引用消息"
                    onClick={() => setInput(`> ${msg.content.slice(0, 60)}\n`)}
                    className="text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400"
                  >
                    <Quote className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    title="复制内容"
                    onClick={() => handleCopy(msg.id, msg.content)}
                    className="text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400"
                  >
                    <Copy className="h-3 w-3" />
                  </button>
                  {copiedId === msg.id && (
                    <span className="text-[10px] text-emerald-600">已复制</span>
                  )}
                  {msg.rawPayload && (
                    <button
                      type="button"
                      onClick={() => setRawMsgId(rawMsgId === msg.id ? null : msg.id)}
                      className="inline-flex items-center gap-0.5 text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400"
                    >
                      <Code2 className="h-3 w-3" />
                      原始数据
                    </button>
                  )}
                </div>
              </div>

              <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-slate-800 dark:text-slate-200">
                {msg.content}
              </p>

              {msg.steps && msg.steps.length > 0 && (
                <details className="mt-2.5 border-t border-slate-100 pt-2 text-xs text-slate-500 dark:border-slate-900">
                  <summary className="cursor-pointer font-medium">
                    执行步骤 ({msg.steps.length})
                  </summary>
                  <ol className="mt-1 list-decimal space-y-0.5 pl-4">
                    {msg.steps.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ol>
                </details>
              )}

              {msg.artifactTitle && (
                <button
                  type="button"
                  onClick={() => setArtifactOpen(true)}
                  className="mt-2.5 inline-flex items-center gap-1.5 rounded border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-[11px] text-indigo-700 hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900 dark:text-indigo-300"
                >
                  <FileText className="h-3.5 w-3.5" />
                  产物：{msg.artifactTitle}
                </button>
              )}

              {rawMsgId === msg.id && msg.rawPayload && (
                <pre className="mt-2.5 overflow-x-auto rounded border border-slate-200 bg-slate-950 p-2.5 font-mono text-[11px] text-slate-200 dark:border-slate-800">
                  {JSON.stringify(msg.rawPayload, null, 2)}
                </pre>
              )}
            </div>
          </div>
        ))
      )}
    </div>
  );

  return (
    <div className="flex h-full min-h-0 flex-col bg-white dark:bg-slate-950">
      {/* Main Content */}
      <div className="flex min-h-0 flex-1">
        {/* Session List Column */}
        <div className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-slate-50/40 md:flex dark:border-slate-800 dark:bg-slate-900/20">
          <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-800">
            <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
              {layoutMode === 'slack' ? '频道与话题' : '会话列表'}
            </span>
            <button
              type="button"
              onClick={() => void onCreateSession({})}
              className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
            >
              <Plus className="h-3 w-3" />
              新建
            </button>
          </div>
          <div className="flex-1 space-y-0.5 overflow-y-auto p-2">
            {sessions.map((s) => {
              const space = spaces.find((sp) => sp.id === s.spaceId);
              const active = activeSession?.id === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => onSelectSession(s.id)}
                  className={`flex w-full flex-col rounded-md px-3 py-2.5 text-left transition-colors ${
                    active
                      ? 'bg-indigo-50 text-indigo-950 dark:bg-indigo-950/50 dark:text-indigo-100'
                      : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-900'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-xs font-medium">
                      {layoutMode === 'slack' ? `# ${s.title}` : s.title}
                    </span>
                    <span className="shrink-0 font-mono text-[10px] text-slate-400">
                      {s.updatedAt}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                    <span className="truncate">{space?.name}</span>
                    <span>·</span>
                    <span>{SESSION_STATUS_LABELS[s.status]}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Center Chat Stage */}
        {layoutMode === 'multi' ? (
          <div className="grid min-h-0 flex-1 grid-cols-1 divide-x divide-slate-200 lg:grid-cols-2 dark:divide-slate-800">
            {sessions.slice(0, 2).map((session) => (
              <div key={session.id} className="flex min-h-0 flex-col">
                <div className="flex items-center justify-between border-b border-slate-200 px-4 py-2.5 dark:border-slate-800">
                  <span className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                    {session.title}
                  </span>
                  <span className="font-mono text-[11px] text-slate-400">
                    {RUNTIME_LABELS[session.runtimeProvider]}
                  </span>
                </div>
                {renderMessageList(session, true)}
              </div>
            ))}
          </div>
        ) : activeSession ? (
          <div className="flex min-h-0 flex-1 flex-col">
            {/* Active Session Header */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-3 dark:border-slate-800">
              <div className="min-w-0">
                <h2 className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {activeSession.title}
                </h2>
                <p className="text-[11px] text-slate-500">
                  {agents.find((a) => a.id === activeSession.botId)?.name || '架构研发官'} ·{' '}
                  {RUNTIME_LABELS[activeSession.runtimeProvider]}
                  {activeSession.parentSessionId ? ' · 派生分支会话' : ''}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="变更会话状态"
                  value={activeSession.status}
                  onChange={(e) =>
                    void onUpdateSession(activeSession.id, {
                      status: e.target.value as ChatSession['status'],
                    })
                  }
                  className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
                >
                  <option value="active">进行中</option>
                  <option value="completed">已完成</option>
                  <option value="archived">已废弃</option>
                </select>
                <button
                  type="button"
                  onClick={() => void onCreateSession({ parentSessionId: activeSession.id })}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-900"
                >
                  <GitFork className="h-3.5 w-3.5" />
                  派生新分支
                </button>
                <button
                  type="button"
                  onClick={() => setArtifactOpen((v) => !v)}
                  className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-medium ${
                    artifactOpen
                      ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300'
                      : 'border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-900'
                  }`}
                >
                  <PanelRight className="h-3.5 w-3.5" />
                  产物 ({artifacts.length})
                </button>
              </div>
            </div>

            {/* Body with Left Message TOC Tick Rail */}
            <div className="flex min-h-0 flex-1">
              <div className="hidden w-7 shrink-0 flex-col items-center gap-2 border-r border-slate-100 py-4 sm:flex dark:border-slate-900">
                {activeSession.messages.map((m, idx) => (
                  <button
                    key={m.id}
                    type="button"
                    title={`跳转至第 ${idx + 1} 条消息`}
                    onClick={() =>
                      document
                        .getElementById(`msg-${activeSession.id}-${idx}`)
                        ?.scrollIntoView({ behavior: 'smooth', block: 'center' })
                    }
                    className={`h-1.5 rounded-full transition-all ${
                      m.role === 'user'
                        ? 'w-3 bg-indigo-500/70 hover:w-4'
                        : 'w-2 bg-slate-300 hover:w-3 dark:bg-slate-700'
                    }`}
                  />
                ))}
              </div>

              {renderMessageList(activeSession)}
            </div>

            {/* Composer */}
            <form
              onSubmit={handleSend}
              className="border-t border-slate-200 px-5 py-3 dark:border-slate-800"
            >
              <div className="flex items-center gap-2">
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="发送消息给当前 Agent 或输入 /gitlab-sync、/im-notify..."
                  className="flex-1 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
                />
                <button
                  type="submit"
                  disabled={sending || !input.trim()}
                  className="inline-flex items-center gap-1.5 rounded-md bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" />
                  发送
                </button>
              </div>
            </form>
          </div>
        ) : null}

        {/* Artifact Right Drawer */}
        {artifactOpen && (
          <div className="flex w-80 shrink-0 flex-col border-l border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-900/40">
            <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-800">
              <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                会话产物侧栏
              </span>
              <button
                type="button"
                onClick={() => setArtifactOpen(false)}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              {artifacts.length === 0 ? (
                <p className="text-xs text-slate-400">当前会话暂无代码或报告产物。</p>
              ) : (
                artifacts.map((a) => (
                  <div
                    key={a.id}
                    className="rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-950"
                  >
                    <p className="font-mono text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                      {a.artifactTitle}
                    </p>
                    <pre className="mt-2 overflow-x-auto whitespace-pre-wrap font-mono text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                      {a.artifactContent}
                    </pre>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {/* Bottom 3-Mode Switcher Bar */}
      <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-5 py-2 dark:border-slate-800 dark:bg-slate-900/60">
        <span className="text-[11px] text-slate-500">布局模式切换</span>
        <div className="flex items-center gap-1 rounded-md border border-slate-200 bg-white p-0.5 dark:border-slate-800 dark:bg-slate-950">
          {(
            [
              { id: 'wechat', label: '微信模式', icon: MessageCircle },
              { id: 'slack', label: 'Slack 模式', icon: Hash },
              { id: 'multi', label: '多会话模式', icon: LayoutGrid },
            ] as const
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setLayoutMode(m.id)}
              className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium ${
                layoutMode === m.id
                  ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              <m.icon className="h-3.5 w-3.5" />
              {m.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
