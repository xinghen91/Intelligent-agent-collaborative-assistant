import { useState } from 'react';
import {
  ArrowRight,
  Bot,
  FolderGit2,
  GitBranch,
  Layers,
  Send,
  Sparkles,
  TerminalSquare,
} from 'lucide-react';
import {
  RUNTIME_LABELS,
  type AgentBot,
  type ChatSession,
  type PermissionMode,
  type RuntimeProvider,
  type ThinkingLevel,
} from '../shared/workspace-data';

interface AssistantViewProps {
  agents: AgentBot[];
  activeSession: ChatSession | null;
  onSendPrompt: (payload: {
    sessionId?: string;
    content: string;
    botId: string;
    runtimeProvider: RuntimeProvider;
    permissionMode: PermissionMode;
    thinkingLevel: ThinkingLevel;
  }) => Promise<void>;
  onJumpToChat: () => void;
}

const QUICK_INTENTS = [
  {
    title: '汇总今日待审阅任务',
    desc: '梳理全部空间中标为“等你审阅”与高优先级阻塞任务，输出收口建议。',
    prompt: '帮我总结当前全空间的待审阅任务与迭代进度，生成结构化摘要。',
    icon: Layers,
  },
  {
    title: '排查 GitLab 双向同步',
    desc: '核对 GitLab REST v4 连接状态、Webhook 验签与状态标签映射。',
    prompt: '检查当前空间的 GitLab 双向同步配置并给出接入自托管仓库的步骤。',
    icon: GitBranch,
  },
  {
    title: '检查企微 / 钉钉 / 微信 / QQ 通道',
    desc: '确认四个国内 IM 渠道的 Webhook 与回调路由是否已就绪。',
    prompt: '汇总当前企业微信、钉钉、微信与 QQ 通道的接入状态与通知规则。',
    icon: TerminalSquare,
  },
  {
    title: '推荐要安装的 Agent 与技能包',
    desc: '根据当前工程配置，从市场 8 套 Agent 与 8 套 Skill 中给出推荐组合。',
    prompt: '查看市场里现有的 Agent 模板和 Skill 技能包，推荐最适合研发空间的组合。',
    icon: Sparkles,
  },
];

export function AssistantView({
  agents,
  activeSession,
  onSendPrompt,
  onJumpToChat,
}: AssistantViewProps) {
  const [prompt, setPrompt] = useState('');
  const [botId, setBotId] = useState(agents[0]?.id || 'bot-architect');
  const [runtime, setRuntime] = useState<RuntimeProvider>('claude-code');
  const [permissionMode, setPermissionMode] = useState<PermissionMode>('auto');
  const [thinkingLevel, setThinkingLevel] = useState<ThinkingLevel>('medium');
  const [submitting, setSubmitting] = useState(false);

  const selectedBot = agents.find((a) => a.id === botId) || agents[0];
  const tokenUsed = activeSession?.tokenUsed || 18400;
  const tokenBudget = activeSession?.tokenBudget || 128000;
  const tokenRatio = Math.min(1, tokenUsed / tokenBudget);
  const dashOffset = 62.8 * (1 - tokenRatio);

  const handleSubmit = async (textOverride?: string) => {
    const content = (textOverride ?? prompt).trim();
    if (!content || submitting) return;
    setPrompt('');
    setSubmitting(true);
    try {
      await onSendPrompt({
        sessionId: activeSession?.id,
        content,
        botId,
        runtimeProvider: runtime,
        permissionMode,
        thinkingLevel,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex h-full min-h-0 flex-col bg-white dark:bg-slate-950">
      <div className="flex items-center justify-between border-b border-slate-200 px-6 py-3.5 dark:border-slate-800">
        <div>
          <h1 className="text-base font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            小助手
          </h1>
        </div>
        <button
          type="button"
          onClick={onJumpToChat}
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-900"
        >
          进入多模式对话工作台
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-6 py-8">
        <div className="mx-auto max-w-3xl space-y-6">
          {/* Greeting Header */}
          <div>
            <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
              跨空间调度中心 · {selectedBot?.name || '架构研发官'}
            </p>
            <h2 className="mt-1.5 text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
              需要我协助推进哪项工程任务？
            </h2>
            <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
              支持跨空间检索任务、切换 Runtime（OpenCode / Codex / Claude Code / Hermes / Pi），并在隔离工作目录中执行。
            </p>
          </div>

          {/* 4 Quick Intent Cards */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {QUICK_INTENTS.map((item) => (
              <button
                key={item.title}
                type="button"
                onClick={() => void handleSubmit(item.prompt)}
                className="group flex flex-col items-start rounded-lg border border-slate-200 bg-white p-4 text-left transition-colors hover:border-indigo-400 hover:bg-slate-50/70 dark:border-slate-800 dark:bg-slate-950 dark:hover:border-indigo-600 dark:hover:bg-slate-900/50"
              >
                <item.icon className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                <p className="mt-2.5 text-sm font-medium text-slate-900 dark:text-slate-100">
                  {item.title}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  {item.desc}
                </p>
              </button>
            ))}
          </div>

          {/* Recent Assistant Turns */}
          {activeSession && activeSession.messages.length > 0 && (
            <div className="space-y-3 border-t border-slate-200 pt-5 dark:border-slate-800">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>当前会话：{activeSession.title}</span>
                <span className="font-mono tabular-nums">{activeSession.messages.length} 条消息</span>
              </div>
              {activeSession.messages.slice(-4).map((msg) => (
                <div
                  key={msg.id}
                  className={`rounded-lg border p-4 text-sm ${
                    msg.role === 'user'
                      ? 'border-indigo-200 bg-indigo-50/50 dark:border-indigo-900/50 dark:bg-indigo-950/20'
                      : 'border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-900/50'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span className="font-medium text-slate-800 dark:text-slate-200">
                      {msg.authorName}
                      {msg.runtime ? ` · ${RUNTIME_LABELS[msg.runtime]}` : ''}
                    </span>
                    <span className="font-mono tabular-nums">
                      {msg.durationSec ? `${msg.durationSec}s · ` : ''}
                      {msg.timestamp}
                    </span>
                  </div>
                  <p className="mt-2 whitespace-pre-wrap leading-relaxed text-slate-800 dark:text-slate-200">
                    {msg.content}
                  </p>
                  {msg.steps && msg.steps.length > 0 && (
                    <details className="mt-2.5 border-t border-slate-200/70 pt-2 text-xs text-slate-500 dark:border-slate-800">
                      <summary className="cursor-pointer font-medium">
                        查看执行轨迹 ({msg.steps.length} 步)
                      </summary>
                      <ol className="mt-1.5 list-decimal space-y-1 pl-4">
                        {msg.steps.map((s, i) => (
                          <li key={i}>{s}</li>
                        ))}
                      </ol>
                    </details>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Rich Composer Footer */}
      <div className="border-t border-slate-200 bg-slate-50/60 px-6 py-4 dark:border-slate-800 dark:bg-slate-900/40">
        <div className="mx-auto max-w-3xl rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-950">
          <textarea
            rows={2}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                e.preventDefault();
                void handleSubmit();
              }
            }}
            placeholder="输入指令，按 ⌘+Enter 发送（支持查询任务、GitLab 同步、IM 通道与市场模板）..."
            className="w-full resize-none bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400 dark:text-slate-100"
          />

          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 dark:border-slate-900">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <div className="inline-flex items-center gap-1 rounded border border-slate-200 px-2 py-1 dark:border-slate-800">
                <Bot className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                <select
                  aria-label="选择路由 Agent"
                  value={botId}
                  onChange={(e) => setBotId(e.target.value)}
                  className="bg-transparent text-xs text-slate-700 outline-none dark:text-slate-200"
                >
                  {agents.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>
              </div>

              <select
                aria-label="选择 Runtime"
                value={runtime}
                onChange={(e) => setRuntime(e.target.value as RuntimeProvider)}
                className="rounded border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700 outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
              >
                {(Object.keys(RUNTIME_LABELS) as RuntimeProvider[]).map((rt) => (
                  <option key={rt} value={rt}>
                    {RUNTIME_LABELS[rt]}
                  </option>
                ))}
              </select>

              <select
                aria-label="权限模式"
                value={permissionMode}
                onChange={(e) => setPermissionMode(e.target.value as PermissionMode)}
                className="rounded border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700 outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
              >
                <option value="auto">自动执行</option>
                <option value="default">写入前确认</option>
                <option value="plan">仅规划</option>
              </select>

              <select
                aria-label="思考深度"
                value={thinkingLevel}
                onChange={(e) => setThinkingLevel(e.target.value as ThinkingLevel)}
                className="rounded border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700 outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
              >
                <option value="low">快速思考</option>
                <option value="medium">标准思考</option>
                <option value="high">深度推理</option>
              </select>

              <span className="hidden items-center gap-1 font-mono text-[11px] text-slate-400 md:inline-flex">
                <FolderGit2 className="h-3.5 w-3.5" />
                {selectedBot?.workingDirectory || '/workspace/rakazo'}
              </span>
            </div>

            <div className="flex items-center gap-3">
              {/* Circular Token Gauge */}
              <div
                className="flex items-center gap-1.5 text-[11px] text-slate-500"
                title={`上下文用量 ${tokenUsed.toLocaleString()} / ${tokenBudget.toLocaleString()} tokens`}
              >
                <svg className="h-5 w-5 -rotate-90" viewBox="0 0 24 24">
                  <circle
                    cx="12"
                    cy="12"
                    r="10"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    className="text-slate-200 dark:text-slate-800"
                  />
                  <circle
                    cx="12"
                    cy="12"
                    r="10"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeDasharray="62.8"
                    strokeDashoffset={dashOffset}
                    className="text-indigo-600 dark:text-indigo-400"
                  />
                </svg>
                <span className="font-mono tabular-nums">{Math.round(tokenRatio * 100)}%</span>
              </div>

              <button
                type="button"
                disabled={submitting || !prompt.trim()}
                onClick={() => void handleSubmit()}
                className="inline-flex items-center gap-1.5 rounded-md bg-indigo-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
                {submitting ? '执行中...' : '发送'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
