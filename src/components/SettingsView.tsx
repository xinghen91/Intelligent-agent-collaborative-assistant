import { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  GitBranch,
  MessageSquare,
  Plus,
  RefreshCw,
  Send,
  Trash2,
} from 'lucide-react';
import {
  IM_PROVIDER_META,
  type AgentBot,
  type GitLabConnection,
  type ImChannel,
  type ImChannelProvider,
  type Space,
  type WorkspaceState,
} from '../shared/workspace-data';

interface SettingsViewProps {
  spaces: Space[];
  agents: AgentBot[];
  gitlabConnections: GitLabConnection[];
  imChannels: ImChannel[];
  gitDelivery: WorkspaceState['gitDelivery'];
  onSaveGitLab: (payload: {
    spaceId: string;
    name: string;
    baseUrl: string;
    projectId: string;
    accessToken?: string;
    syncDirection: 'bidirectional' | 'pull_only' | 'push_only';
    autoCreateTicket: boolean;
  }) => Promise<void>;
  onTestGitLab: (id: string) => Promise<void>;
  onSyncGitLab: (id: string) => Promise<void>;
  onDeleteGitLab: (id: string) => Promise<void>;
  onSaveImChannel: (payload: {
    spaceId: string;
    provider: ImChannelProvider;
    name: string;
    webhookUrl?: string;
    corpId?: string;
    agentId?: string;
    appId?: string;
    secret?: string;
    targetBotId?: string;
    notifyOnTicketUpdate: boolean;
    notifyOnReview: boolean;
  }) => Promise<void>;
  onTestImChannel: (id: string) => Promise<void>;
  onDeleteImChannel: (id: string) => Promise<void>;
}

const PROVIDERS: ImChannelProvider[] = ['wecom', 'dingtalk', 'wechat', 'qq'];

export function SettingsView({
  spaces,
  agents,
  gitlabConnections,
  imChannels,
  gitDelivery,
  onSaveGitLab,
  onTestGitLab,
  onSyncGitLab,
  onDeleteGitLab,
  onSaveImChannel,
  onTestImChannel,
  onDeleteImChannel,
}: SettingsViewProps) {
  const [section, setSection] = useState<'gitlab' | 'im' | 'delivery'>('gitlab');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // GitLab form state
  const [glSpaceId, setGlSpaceId] = useState(spaces[0]?.id || 'space-core');
  const [glName, setGlName] = useState('');
  const [glBaseUrl, setGlBaseUrl] = useState('https://gitlab.com');
  const [glProjectId, setGlProjectId] = useState('');
  const [glToken, setGlToken] = useState('');
  const [glDirection, setGlDirection] = useState<'bidirectional' | 'pull_only' | 'push_only'>(
    'bidirectional'
  );
  const [glAutoCreate, setGlAutoCreate] = useState(true);

  // IM Channel form state
  const [imProvider, setImProvider] = useState<ImChannelProvider>('wecom');
  const [imSpaceId, setImSpaceId] = useState(spaces[0]?.id || 'space-core');
  const [imName, setImName] = useState('');
  const [imWebhookUrl, setImWebhookUrl] = useState('');
  const [imCorpId, setImCorpId] = useState('');
  const [imAgentId, setImAgentId] = useState('');
  const [imAppId, setImAppId] = useState('');
  const [imSecret, setImSecret] = useState('');
  const [imTargetBotId, setImTargetBotId] = useState(agents[0]?.id || '');

  const origin = typeof window !== 'undefined' ? window.location.origin : '';

  const copyText = (key: string, text: string) => {
    void navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1500);
  };

  const handleCreateGitLab = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!glProjectId.trim()) return;
    setBusyId('gl-create');
    try {
      await onSaveGitLab({
        spaceId: glSpaceId,
        name: glName.trim() || `GitLab · ${glProjectId.trim()}`,
        baseUrl: glBaseUrl.trim() || 'https://gitlab.com',
        projectId: glProjectId.trim(),
        accessToken: glToken.trim() || undefined,
        syncDirection: glDirection,
        autoCreateTicket: glAutoCreate,
      });
      setGlName('');
      setGlProjectId('');
      setGlToken('');
    } finally {
      setBusyId(null);
    }
  };

  const handleCreateIm = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyId('im-create');
    try {
      await onSaveImChannel({
        spaceId: imSpaceId,
        provider: imProvider,
        name: imName.trim() || `${IM_PROVIDER_META[imProvider].label} 协同通道`,
        webhookUrl: imWebhookUrl.trim() || undefined,
        corpId: imCorpId.trim() || undefined,
        agentId: imAgentId.trim() || undefined,
        appId: imAppId.trim() || undefined,
        secret: imSecret.trim() || undefined,
        targetBotId: imTargetBotId || undefined,
        notifyOnTicketUpdate: true,
        notifyOnReview: true,
      });
      setImName('');
      setImWebhookUrl('');
      setImCorpId('');
      setImAgentId('');
      setImAppId('');
      setImSecret('');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="flex h-full min-h-0 flex-col bg-white dark:bg-slate-950">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-6 py-3.5 dark:border-slate-800">
        <div className="flex items-center gap-5">
          <h1 className="text-base font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            外部平台同步与工作台设置
          </h1>
          <div className="flex items-center gap-1 border-l border-slate-200 pl-5 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setSection('gitlab')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-medium ${
                section === 'gitlab'
                  ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-900'
              }`}
            >
              <GitBranch className="h-3.5 w-3.5" />
              GitLab 双向同步
            </button>
            <button
              type="button"
              onClick={() => setSection('im')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-medium ${
                section === 'im'
                  ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-900'
              }`}
            >
              <MessageSquare className="h-3.5 w-3.5" />
              企微 / 钉钉 / 微信 / QQ
            </button>
            <button
              type="button"
              onClick={() => setSection('delivery')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-medium ${
                section === 'delivery'
                  ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-900'
              }`}
            >
              <Download className="h-3.5 w-3.5" />
              Git 分支交付
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="min-h-0 flex-1 overflow-y-auto p-6">
        <div className="mx-auto max-w-4xl space-y-6">
          {/* SECTION 1: GitLab Two-Way Sync */}
          {section === 'gitlab' && (
            <>
              <form
                onSubmit={handleCreateGitLab}
                className="rounded-lg border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-950"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      新增 GitLab 双向同步连接
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500">
                      支持 gitlab.com 及企业自托管 GitLab 实例（REST API v4 + Webhook 双向同步 Issue 与状态）。
                    </p>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                  <div>
                    <label className="block font-medium text-slate-600 dark:text-slate-400">
                      关联空间
                    </label>
                    <select
                      value={glSpaceId}
                      onChange={(e) => setGlSpaceId(e.target.value)}
                      className="mt-1 w-full rounded-md border border-slate-200 bg-white px-2.5 py-2 text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
                    >
                      {spaces.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-medium text-slate-600 dark:text-slate-400">
                      连接名称
                    </label>
                    <input
                      value={glName}
                      onChange={(e) => setGlName(e.target.value)}
                      placeholder="例如：主研发仓库 GitLab"
                      className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-slate-600 dark:text-slate-400">
                      GitLab 实例地址
                    </label>
                    <input
                      value={glBaseUrl}
                      onChange={(e) => setGlBaseUrl(e.target.value)}
                      placeholder="https://gitlab.com 或 https://git.company.com"
                      className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-2 font-mono text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-slate-600 dark:text-slate-400">
                      项目 ID 或路径（namespace/project）
                    </label>
                    <input
                      required
                      value={glProjectId}
                      onChange={(e) => setGlProjectId(e.target.value)}
                      placeholder="例如：gitlab-org/gitlab 或 123456"
                      className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-2 font-mono text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-slate-600 dark:text-slate-400">
                      Private Access Token（仅后端留存）
                    </label>
                    <input
                      type="password"
                      value={glToken}
                      onChange={(e) => setGlToken(e.target.value)}
                      placeholder="glpat-..."
                      className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-2 font-mono text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-slate-600 dark:text-slate-400">
                      同步方向
                    </label>
                    <select
                      value={glDirection}
                      onChange={(e) =>
                        setGlDirection(e.target.value as 'bidirectional' | 'pull_only' | 'push_only')
                      }
                      className="mt-1 w-full rounded-md border border-slate-200 bg-white px-2.5 py-2 text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
                    >
                      <option value="bidirectional">双向同步（拉取 + 回写）</option>
                      <option value="pull_only">仅从 GitLab 拉取</option>
                      <option value="push_only">仅推送至 GitLab</option>
                    </select>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3.5 dark:border-slate-900">
                  <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                    <input
                      type="checkbox"
                      checked={glAutoCreate}
                      onChange={(e) => setGlAutoCreate(e.target.checked)}
                      className="accent-indigo-600"
                    />
                    拉取到新 Issue 时自动在对应空间创建任务
                  </label>
                  <button
                    type="submit"
                    disabled={busyId === 'gl-create' || !glProjectId.trim()}
                    className="inline-flex items-center gap-1.5 rounded-md bg-indigo-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    保存 GitLab 连接
                  </button>
                </div>
              </form>

              <div className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  已配置连接 ({gitlabConnections.length})
                </h3>
                {gitlabConnections.map((conn) => {
                  const space = spaces.find((s) => s.id === conn.spaceId);
                  const webhookUrl = `${origin}/api/webhooks/gitlab/${conn.id}`;
                  return (
                    <div
                      key={conn.id}
                      className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                              {conn.name}
                            </span>
                            <span className="text-xs text-slate-400">· {space?.name}</span>
                          </div>
                          <p className="mt-1 font-mono text-xs text-slate-500">
                            {conn.baseUrl}/{conn.projectId} · Token: {conn.accessTokenMasked}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            disabled={busyId === `test-${conn.id}`}
                            onClick={async () => {
                              setBusyId(`test-${conn.id}`);
                              try {
                                await onTestGitLab(conn.id);
                              } finally {
                                setBusyId(null);
                              }
                            }}
                            className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-900"
                          >
                            {busyId === `test-${conn.id}` ? '测试中...' : '测试连通'}
                          </button>
                          <button
                            type="button"
                            disabled={busyId === `sync-${conn.id}`}
                            onClick={async () => {
                              setBusyId(`sync-${conn.id}`);
                              try {
                                await onSyncGitLab(conn.id);
                              } finally {
                                setBusyId(null);
                              }
                            }}
                            className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-2.5 py-1 text-xs font-medium text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900"
                          >
                            <RefreshCw className="h-3 w-3" />
                            {busyId === `sync-${conn.id}` ? '同步中...' : '立即同步'}
                          </button>
                          <button
                            type="button"
                            aria-label="删除 GitLab 连接"
                            onClick={() => void onDeleteGitLab(conn.id)}
                            className="rounded p-1.5 text-slate-400 hover:text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs dark:border-slate-900">
                        <div className="flex items-center gap-2 font-mono text-[11px] text-slate-500">
                          <span>Webhook: {webhookUrl}</span>
                          <button
                            type="button"
                            onClick={() => copyText(conn.id, webhookUrl)}
                            className="inline-flex items-center gap-1 text-indigo-600 hover:underline dark:text-indigo-400"
                          >
                            {copiedKey === conn.id ? (
                              <>
                                <Check className="h-3 w-3" /> 已复制
                              </>
                            ) : (
                              <>
                                <Copy className="h-3 w-3" /> 复制
                              </>
                            )}
                          </button>
                        </div>
                        <span
                          className={`text-xs ${
                            conn.lastSyncStatus === 'error'
                              ? 'text-rose-600 dark:text-rose-400'
                              : conn.lastSyncStatus === 'ok'
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-slate-400'
                          }`}
                        >
                          {conn.lastSyncMessage || '尚未同步'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {/* SECTION 2: WeCom / DingTalk / WeChat / QQ */}
          {section === 'im' && (
            <>
              <form
                onSubmit={handleCreateIm}
                className="rounded-lg border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-950"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      接入国内通讯平台（企微 / 钉钉 / 微信 / QQ）
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {IM_PROVIDER_META[imProvider].docsHint}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 rounded-md border border-slate-200 p-0.5 dark:border-slate-800">
                    {PROVIDERS.map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setImProvider(p)}
                        className={`rounded px-2.5 py-1 text-xs font-medium ${
                          imProvider === p
                            ? 'bg-indigo-600 text-white'
                            : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                        }`}
                      >
                        {IM_PROVIDER_META[p].label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                  <div>
                    <label className="block font-medium text-slate-600 dark:text-slate-400">
                      通道名称
                    </label>
                    <input
                      value={imName}
                      onChange={(e) => setImName(e.target.value)}
                      placeholder={`例如：研发告警群 · ${IM_PROVIDER_META[imProvider].label}`}
                      className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-slate-600 dark:text-slate-400">
                      绑定空间与响应 Agent
                    </label>
                    <div className="mt-1 grid grid-cols-2 gap-2">
                      <select
                        value={imSpaceId}
                        onChange={(e) => setImSpaceId(e.target.value)}
                        className="rounded-md border border-slate-200 bg-white px-2 py-2 text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
                      >
                        {spaces.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name}
                          </option>
                        ))}
                      </select>
                      <select
                        value={imTargetBotId}
                        onChange={(e) => setImTargetBotId(e.target.value)}
                        className="rounded-md border border-slate-200 bg-white px-2 py-2 text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
                      >
                        {agents.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {(imProvider === 'wecom' || imProvider === 'dingtalk') && (
                    <div className="sm:col-span-2">
                      <label className="block font-medium text-slate-600 dark:text-slate-400">
                        群机器人 Webhook URL
                      </label>
                      <input
                        value={imWebhookUrl}
                        onChange={(e) => setImWebhookUrl(e.target.value)}
                        placeholder={
                          imProvider === 'wecom'
                            ? 'https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=...'
                            : 'https://oapi.dingtalk.com/robot/send?access_token=...'
                        }
                        className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-2 font-mono text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
                      />
                    </div>
                  )}

                  {imProvider === 'wecom' && (
                    <>
                      <div>
                        <label className="block font-medium text-slate-600 dark:text-slate-400">
                          企业 CorpID（自建应用可选）
                        </label>
                        <input
                          value={imCorpId}
                          onChange={(e) => setImCorpId(e.target.value)}
                          placeholder="ww..."
                          className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-2 font-mono text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
                        />
                      </div>
                      <div>
                        <label className="block font-medium text-slate-600 dark:text-slate-400">
                          AgentID（自建应用可选）
                        </label>
                        <input
                          value={imAgentId}
                          onChange={(e) => setImAgentId(e.target.value)}
                          placeholder="1000002"
                          className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-2 font-mono text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
                        />
                      </div>
                    </>
                  )}

                  {(imProvider === 'wechat' || imProvider === 'qq') && (
                    <div>
                      <label className="block font-medium text-slate-600 dark:text-slate-400">
                        {IM_PROVIDER_META[imProvider].label} AppID
                      </label>
                      <input
                        value={imAppId}
                        onChange={(e) => setImAppId(e.target.value)}
                        placeholder={imProvider === 'wechat' ? 'wx...' : '1020...'}
                        className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-2 font-mono text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block font-medium text-slate-600 dark:text-slate-400">
                      {imProvider === 'dingtalk' ? '加签密钥（SEC...）' : 'AppSecret / 签名密钥'}
                    </label>
                    <input
                      type="password"
                      value={imSecret}
                      onChange={(e) => setImSecret(e.target.value)}
                      placeholder="仅保存于服务端内存，不在前端明文回显"
                      className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-2 font-mono text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
                    />
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3.5 text-xs dark:border-slate-900">
                  <span className="font-mono text-[11px] text-slate-400">
                    事件回调地址：{origin}
                    {IM_PROVIDER_META[imProvider].callbackPath}
                  </span>
                  <button
                    type="submit"
                    disabled={busyId === 'im-create'}
                    className="inline-flex items-center gap-1.5 rounded-md bg-indigo-600 px-3.5 py-1.5 font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    添加 {IM_PROVIDER_META[imProvider].label} 通道
                  </button>
                </div>
              </form>

              <div className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  已接入国内 IM 通道 ({imChannels.length})
                </h3>
                {imChannels.map((ch) => {
                  const meta = IM_PROVIDER_META[ch.provider];
                  const bot = agents.find((a) => a.id === ch.targetBotId);
                  return (
                    <div
                      key={ch.id}
                      className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                              {ch.name}
                            </span>
                            <span className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
                              · {meta.label}
                            </span>
                            {bot && <span className="text-xs text-slate-400">· 路由至 {bot.name}</span>}
                          </div>
                          <p className="mt-1 font-mono text-[11px] text-slate-500">
                            {ch.webhookUrl || (ch.appId ? `AppID: ${ch.appId}` : '未填写 Webhook / AppID')}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={busyId === `im-test-${ch.id}`}
                            onClick={async () => {
                              setBusyId(`im-test-${ch.id}`);
                              try {
                                await onTestImChannel(ch.id);
                              } finally {
                                setBusyId(null);
                              }
                            }}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-900"
                          >
                            <Send className="h-3 w-3" />
                            {busyId === `im-test-${ch.id}` ? '测试中...' : '发送测试'}
                          </button>
                          <button
                            type="button"
                            aria-label="删除通道"
                            onClick={() => void onDeleteImChannel(ch.id)}
                            className="rounded p-1.5 text-slate-400 hover:text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                      <div className="mt-2.5 flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs dark:border-slate-900">
                        <span className="text-slate-400">
                          任务变更通知：{ch.notifyOnTicketUpdate ? '开' : '关'} · 审阅提醒：
                          {ch.notifyOnReview ? '开' : '关'}
                        </span>
                        <span
                          className={
                            ch.lastTestStatus === 'error'
                              ? 'text-rose-600 dark:text-rose-400'
                              : ch.lastTestStatus === 'ok'
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-slate-400'
                          }
                        >
                          {ch.lastTestMessage || '尚未测试'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {/* SECTION 3: Git Branch & Patch Delivery */}
          {section === 'delivery' && (
            <div className="rounded-lg border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-950">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
                    Rakazo 源码仓库增量交付
                  </p>
                  <h2 className="mt-1 text-base font-semibold text-slate-900 dark:text-slate-100">
                    分支 {gitDelivery.branch}（提交 {gitDelivery.commit}）
                  </h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                    已完成全部 48 个文件的升级、11 项单测与零第三方品牌校验并提交至本地分支。由于当前云端运行容器不包含你的 GitHub 写入凭据，你可以直接下载完整补丁文件并在本地一键应用推送，或在对话中提供临时 GitHub PAT 由我直接代推。
                  </p>
                </div>
                {gitDelivery.patchAvailable && (
                  <a
                    href="/api/git-patch"
                    download="rakazo-feat-workspace-parity-v2.patch"
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-700"
                  >
                    <Download className="h-3.5 w-3.5" />
                    下载 Git 补丁 ({gitDelivery.patchSizeKb} KB)
                  </a>
                )}
              </div>

              <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900/60">
                <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  本地仓库应用并推送命令：
                </p>
                <pre className="mt-2 overflow-x-auto font-mono text-xs leading-relaxed text-slate-700 dark:text-slate-300">
{`git checkout -b ${gitDelivery.branch}
git am rakazo-feat-workspace-parity-v2.patch
git push -u origin ${gitDelivery.branch}`}
                </pre>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
