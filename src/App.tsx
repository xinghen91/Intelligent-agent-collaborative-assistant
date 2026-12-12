import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bot,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  FolderGit2,
  Home,
  Inbox,
  Menu,
  MessageSquare,
  Moon,
  RefreshCw,
  Search,
  Settings,
  Sliders,
  Sparkles,
  Star,
  Store,
  Sun,
  X,
} from 'lucide-react';
import { AgentsView } from './components/AgentsView';
import { AssistantView } from './components/AssistantView';
import { ChatView } from './components/ChatView';
import { InboxView } from './components/InboxView';
import { MarketplaceView } from './components/MarketplaceView';
import { SettingsView } from './components/SettingsView';
import { TasksView } from './components/TasksView';
import { TicketDetailModal } from './components/TicketDetailModal';
import { apiRequest } from './lib/api';
import {
  type AgentBot,
  type ChatSession,
  type Crew,
  type ImChannelProvider,
  type PermissionMode,
  type RuntimeProvider,
  type ThinkingLevel,
  type Ticket,
  type TicketPriority,
  type TicketStatus,
  type WorkspaceState,
} from './shared/workspace-data';

type NavView = 'inbox' | 'tasks' | 'assistant' | 'agents' | 'marketplace' | 'chat' | 'settings';

const VIEW_LABELS: Record<NavView, string> = {
  inbox: '收件箱',
  tasks: '我的任务',
  assistant: '小助手',
  agents: '全部 Agent',
  marketplace: '市场',
  chat: '多模式对话',
  settings: '外部同步与设置',
};

export default function App() {
  const [state, setState] = useState<WorkspaceState | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeView, setActiveView] = useState<NavView>('tasks');
  const [history, setHistory] = useState<NavView[]>(['tasks']);
  const [historyIdx, setHistoryIdx] = useState(0);

  const [selectedSpaceId, setSelectedSpaceId] = useState<string>('all');
  const [expandedSpaces, setExpandedSpaces] = useState<Record<string, boolean>>({
    'space-core': true,
    'space-ops': true,
  });
  const [activeTicketId, setActiveTicketId] = useState<string | null>(null);
  const [activeSessionId, setActiveSessionId] = useState<string>('chat-main-1');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem('rakazo_theme') === 'dark';
  });

  const [navCustomizeOpen, setNavCustomizeOpen] = useState(false);
  const [visibleNav, setVisibleNav] = useState<Record<NavView, boolean>>({
    inbox: true,
    tasks: true,
    assistant: true,
    agents: true,
    marketplace: true,
    chat: true,
    settings: true,
  });

  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2600);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
      localStorage.setItem('rakazo_theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('rakazo_theme', 'light');
    }
  }, [darkMode]);

  const fetchState = useCallback(async () => {
    try {
      const data = await apiRequest<WorkspaceState>('/api/state');
      setState(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : '加载工作台状态失败');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchState();
  }, [fetchState]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((v) => !v);
      }
      if (e.key === 'Escape') {
        setCmdOpen(false);
        setNavCustomizeOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const navigateTo = useCallback(
    (view: NavView) => {
      setActiveView(view);
      setMobileNavOpen(false);
      setHistory((prev) => {
        const sliced = prev.slice(0, historyIdx + 1);
        if (sliced[sliced.length - 1] === view) return sliced;
        const next = [...sliced, view];
        setHistoryIdx(next.length - 1);
        return next;
      });
    },
    [historyIdx]
  );

  const goBack = () => {
    if (historyIdx <= 0) return;
    const nextIdx = historyIdx - 1;
    setHistoryIdx(nextIdx);
    setActiveView(history[nextIdx]);
  };

  const goForward = () => {
    if (historyIdx >= history.length - 1) return;
    const nextIdx = historyIdx + 1;
    setHistoryIdx(nextIdx);
    setActiveView(history[nextIdx]);
  };

  const unreadInboxCount = useMemo(
    () => (state ? state.inbox.filter((i) => i.tab === 'inbox' && !i.read).length : 0),
    [state]
  );

  const activeTicket = useMemo(
    () => state?.tickets.find((t) => t.id === activeTicketId) || null,
    [state, activeTicketId]
  );

  const activeSession = useMemo(
    () => state?.chatSessions.find((s) => s.id === activeSessionId) || state?.chatSessions[0] || null,
    [state, activeSessionId]
  );

  // Command palette matches
  const cmdResults = useMemo(() => {
    if (!state) return { views: [] as NavView[], tickets: [] as Ticket[] };
    const q = cmdQuery.trim().toLowerCase();
    const views = (Object.keys(VIEW_LABELS) as NavView[]).filter(
      (v) => !q || VIEW_LABELS[v].toLowerCase().includes(q)
    );
    const tickets = state.tickets
      .filter((t) => !q || t.title.toLowerCase().includes(q) || t.key.toLowerCase().includes(q))
      .slice(0, 5);
    return { views, tickets };
  }, [state, cmdQuery]);

  // API Handlers
  const handleInboxAction = async (
    action: 'read' | 'unread' | 'snooze' | 'clear' | 'restore' | 'readAll' | 'clearRead',
    id?: string
  ) => {
    const res = await apiRequest<{ state: WorkspaceState }>('/api/inbox/action', {
      method: 'POST',
      body: JSON.stringify({ action, id }),
    });
    setState(res.state);
  };

  const handleCreateTicket = async (payload: {
    title: string;
    spaceId: string;
    priority: TicketPriority;
    status: TicketStatus;
    assigneeIds: string[];
    description?: string;
  }) => {
    const res = await apiRequest<{ ticket: Ticket; state: WorkspaceState }>('/api/tickets', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setState(res.state);
    showToast(`已创建任务 ${res.ticket.key}`);
  };

  const handleUpdateTicket = async (ticketId: string, patch: Partial<Ticket>) => {
    const res = await apiRequest<{ state: WorkspaceState }>(`/api/tickets/${ticketId}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    setState(res.state);
  };

  const handleBulkUpdate = async (payload: {
    ids: string[];
    status?: TicketStatus;
    priority?: TicketPriority;
    reviewPending?: boolean;
  }) => {
    const res = await apiRequest<{ state: WorkspaceState }>('/api/tickets/bulk', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setState(res.state);
    showToast(`已批量更新 ${payload.ids.length} 项任务`);
  };

  const handleAddComment = async (ticketId: string, content: string, parentId?: string) => {
    const res = await apiRequest<{ state: WorkspaceState }>(`/api/tickets/${ticketId}/comments`, {
      method: 'POST',
      body: JSON.stringify({ content, parentId }),
    });
    setState(res.state);
  };

  const handleToggleResolveComment = async (ticketId: string, commentId: string) => {
    const res = await apiRequest<{ state: WorkspaceState }>(
      `/api/tickets/${ticketId}/comments/${commentId}/resolve`,
      { method: 'PATCH' }
    );
    setState(res.state);
  };

  const handleReactComment = async (ticketId: string, commentId: string, emoji: string) => {
    const res = await apiRequest<{ state: WorkspaceState }>(
      `/api/tickets/${ticketId}/comments/${commentId}/react`,
      { method: 'POST', body: JSON.stringify({ emoji }) }
    );
    setState(res.state);
  };

  const handleSendInlineChat = async (
    ticketId: string,
    content: string,
    runtime: RuntimeProvider
  ) => {
    const res = await apiRequest<{ state: WorkspaceState }>(
      `/api/tickets/${ticketId}/inline-chat`,
      { method: 'POST', body: JSON.stringify({ content, runtime }) }
    );
    setState(res.state);
  };

  const handleInstallAgent = async (templateId: string, spaceId: string) => {
    const res = await apiRequest<{
      agent: AgentBot;
      alreadyInstalled: boolean;
      state: WorkspaceState;
    }>('/api/marketplace/install-agent', {
      method: 'POST',
      body: JSON.stringify({ templateId, spaceId }),
    });
    setState(res.state);
    showToast(
      res.alreadyInstalled
        ? `${res.agent.name} 已存在于目标工程`
        : `已将 Agent「${res.agent.name}」安装至工程`
    );
  };

  const handleInstallSkill = async (skillId: string, spaceId: string) => {
    const res = await apiRequest<{
      skill: { name: string };
      alreadyInstalled: boolean;
      state: WorkspaceState;
    }>('/api/marketplace/install-skill', {
      method: 'POST',
      body: JSON.stringify({ skillId, spaceId }),
    });
    setState(res.state);
    showToast(
      res.alreadyInstalled
        ? `技能「${res.skill.name}」已安装`
        : `已将技能「${res.skill.name}」添加至工程`
    );
  };

  const handleUpdateAgent = async (id: string, patch: Partial<AgentBot>) => {
    const res = await apiRequest<{ state: WorkspaceState }>(`/api/agents/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    setState(res.state);
    showToast('Agent 配置已保存');
  };

  const handleUpdateCrew = async (id: string, patch: Partial<Crew>) => {
    const res = await apiRequest<{ state: WorkspaceState }>(`/api/crews/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    setState(res.state);
    showToast('编队配置已保存');
  };

  const handleCreateSession = async (payload: { title?: string; parentSessionId?: string }) => {
    const res = await apiRequest<{ session: ChatSession; state: WorkspaceState }>(
      '/api/chat/session',
      { method: 'POST', body: JSON.stringify(payload) }
    );
    setState(res.state);
    setActiveSessionId(res.session.id);
    showToast(payload.parentSessionId ? '已派生新会话分支' : '已创建新会话');
  };

  const handleUpdateSession = async (
    id: string,
    patch: { status?: ChatSession['status']; runtimeProvider?: RuntimeProvider }
  ) => {
    const res = await apiRequest<{ state: WorkspaceState }>(`/api/chat/session/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    setState(res.state);
  };

  const handleSendChat = async (payload: {
    sessionId?: string;
    content: string;
    botId: string;
    runtimeProvider: RuntimeProvider;
    permissionMode: PermissionMode;
    thinkingLevel: ThinkingLevel;
  }) => {
    const res = await apiRequest<{ session: ChatSession; state: WorkspaceState }>('/api/chat/send', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setState(res.state);
    setActiveSessionId(res.session.id);
  };

  const handleSaveGitLab = async (payload: {
    spaceId: string;
    name: string;
    baseUrl: string;
    projectId: string;
    accessToken?: string;
    syncDirection: 'bidirectional' | 'pull_only' | 'push_only';
    autoCreateTicket: boolean;
  }) => {
    const res = await apiRequest<{ state: WorkspaceState }>('/api/gitlab/save', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setState(res.state);
    showToast('GitLab 连接配置已保存');
  };

  const handleTestGitLab = async (id: string) => {
    const res = await apiRequest<{ state: WorkspaceState }>(`/api/gitlab/${id}/test`, {
      method: 'POST',
    });
    setState(res.state);
  };

  const handleSyncGitLab = async (id: string) => {
    const res = await apiRequest<{ state: WorkspaceState }>(`/api/gitlab/${id}/sync`, {
      method: 'POST',
    });
    setState(res.state);
  };

  const handleDeleteGitLab = async (id: string) => {
    const res = await apiRequest<{ state: WorkspaceState }>(`/api/gitlab/${id}`, {
      method: 'DELETE',
    });
    setState(res.state);
    showToast('已删除 GitLab 连接');
  };

  const handleSaveImChannel = async (payload: {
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
  }) => {
    const res = await apiRequest<{ state: WorkspaceState }>('/api/im/save', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setState(res.state);
    showToast('IM 通知通道已保存');
  };

  const handleTestImChannel = async (id: string) => {
    const res = await apiRequest<{ state: WorkspaceState }>(`/api/im/${id}/test`, {
      method: 'POST',
    });
    setState(res.state);
  };

  const handleDeleteImChannel = async (id: string) => {
    const res = await apiRequest<{ state: WorkspaceState }>(`/api/im/${id}`, {
      method: 'DELETE',
    });
    setState(res.state);
    showToast('已删除 IM 通道');
  };

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-white text-sm text-slate-500 dark:bg-slate-950 dark:text-slate-400">
        正在载入 Rakazo Workspace...
      </div>
    );
  }

  if (error || !state) {
    return (
      <div className="flex h-screen flex-col items-center justify-center gap-3 bg-white p-6 text-center dark:bg-slate-950">
        <p className="text-sm font-medium text-rose-600">{error || '无法连接工作台服务'}</p>
        <button
          type="button"
          onClick={() => void fetchState()}
          className="rounded-md bg-indigo-600 px-3.5 py-1.5 text-xs font-medium text-white"
        >
          重试连接
        </button>
      </div>
    );
  }

  const sidebarContent = (
    <div className="flex h-full flex-col bg-slate-50/80 dark:bg-slate-900/50">
      {/* Workspace Brand Header */}
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <div className="flex h-6 w-6 items-center justify-center rounded-md bg-indigo-600 font-mono text-xs font-bold text-white">
            R
          </div>
          <span className="text-sm font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Rakazo
          </span>
        </div>
        <span className="font-mono text-[10px] text-slate-400">v2.0</span>
      </div>

      {/* Primary Workspace Menu */}
      <div className="flex-1 space-y-5 overflow-y-auto px-2.5 py-3">
        <nav className="space-y-0.5">
          {(
            [
              { id: 'inbox', label: '收件箱', icon: Inbox, badge: unreadInboxCount },
              { id: 'tasks', label: '我的任务', icon: CheckSquare, badge: state.tickets.length },
              { id: 'assistant', label: '小助手', icon: Sparkles },
              { id: 'agents', label: '全部 Agent', icon: Bot, badge: state.agents.length },
              { id: 'marketplace', label: '市场', icon: Store },
              { id: 'chat', label: '多模式对话', icon: MessageSquare },
              { id: 'settings', label: '外部同步与设置', icon: Settings },
            ] as const
          )
            .filter((item) => visibleNav[item.id])
            .map((item) => {
              const active = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTo(item.id)}
                  className={`flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                      : 'text-slate-700 hover:bg-slate-200/60 dark:text-slate-300 dark:hover:bg-slate-800/70'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <item.icon className="h-3.5 w-3.5" />
                    {item.label}
                  </span>
                  {'badge' in item && item.badge !== undefined && item.badge > 0 && (
                    <span className="font-mono text-[11px] tabular-nums opacity-75">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
        </nav>

        {/* Favorites */}
        <div>
          <p className="px-2.5 text-[11px] font-medium text-slate-400">收藏快捷入口</p>
          <div className="mt-1 space-y-0.5">
            {state.tickets
              .filter((t) => t.reviewPending)
              .slice(0, 2)
              .map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTicketId(t.id)}
                  className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-xs text-slate-600 hover:bg-slate-200/60 dark:text-slate-400 dark:hover:bg-slate-800/60"
                >
                  <Star className="h-3 w-3 shrink-0 text-amber-500" />
                  <span className="truncate">
                    {t.key} {t.title}
                  </span>
                </button>
              ))}
          </div>
        </div>

        {/* Multi-Space Tree */}
        <div>
          <div className="flex items-center justify-between px-2.5">
            <p className="text-[11px] font-medium text-slate-400">工程空间</p>
            <button
              type="button"
              onClick={() => setSelectedSpaceId('all')}
              className="text-[10px] text-indigo-600 hover:underline dark:text-indigo-400"
            >
              全部
            </button>
          </div>
          <div className="mt-1 space-y-1">
            {state.spaces.map((sp) => {
              const isOpen = expandedSpaces[sp.id];
              const isSelected = selectedSpaceId === sp.id;
              const spTickets = state.tickets.filter((t) => t.spaceId === sp.id).length;
              const spAgents = state.agents.filter((a) => a.spaceId === sp.id).length;
              return (
                <div key={sp.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setExpandedSpaces((prev) => ({ ...prev, [sp.id]: !prev[sp.id] }));
                      setSelectedSpaceId(sp.id);
                    }}
                    className={`flex w-full items-center justify-between rounded-md px-2 py-1.5 text-xs font-medium ${
                      isSelected
                        ? 'bg-slate-200/80 text-slate-900 dark:bg-slate-800 dark:text-slate-100'
                        : 'text-slate-700 hover:bg-slate-200/50 dark:text-slate-300 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-1.5">
                      {isOpen ? (
                        <ChevronDown className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                      ) : (
                        <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                      )}
                      <FolderGit2 className="h-3.5 w-3.5 shrink-0 text-indigo-600 dark:text-indigo-400" />
                      <span className="truncate">{sp.name}</span>
                    </span>
                    <span className="font-mono text-[10px] text-slate-400">{sp.code}</span>
                  </button>
                  {isOpen && (
                    <div className="mt-0.5 space-y-0.5 pl-7 text-[11px] text-slate-500 dark:text-slate-400">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedSpaceId(sp.id);
                          navigateTo('tasks');
                        }}
                        className="flex w-full justify-between rounded px-2 py-1 hover:bg-slate-200/50 dark:hover:bg-slate-800/50"
                      >
                        <span>空间任务</span>
                        <span className="font-mono tabular-nums">{spTickets}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedSpaceId(sp.id);
                          navigateTo('agents');
                        }}
                        className="flex w-full justify-between rounded px-2 py-1 hover:bg-slate-200/50 dark:hover:bg-slate-800/50"
                      >
                        <span>空间 Agent</span>
                        <span className="font-mono tabular-nums">{spAgents}</span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* User Footer */}
      <div className="border-t border-slate-200 px-3.5 py-2.5 text-xs dark:border-slate-800">
        <p className="font-medium text-slate-800 dark:text-slate-200">{state.currentUser.name}</p>
        <p className="truncate text-[11px] text-slate-400">{state.currentUser.email}</p>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Far-Left Primary Icon Rail (Desktop) */}
      <aside className="hidden w-13 shrink-0 flex-col items-center justify-between border-r border-slate-200 bg-slate-100/70 py-3 sm:flex dark:border-slate-800 dark:bg-slate-950">
        <div className="flex flex-col items-center gap-2">
          {(
            [
              { id: 'tasks', icon: Home, title: '工作台首页' },
              { id: 'chat', icon: MessageSquare, title: '多模式对话' },
              { id: 'agents', icon: Bot, title: 'Agent 与编队' },
              { id: 'marketplace', icon: Store, title: 'Agent / 技能市场' },
              { id: 'settings', icon: Settings, title: '外部同步与设置' },
            ] as const
          ).map((rail) => (
            <button
              key={rail.id}
              type="button"
              title={rail.title}
              onClick={() => navigateTo(rail.id)}
              className={`flex h-9 w-9 items-center justify-center rounded-lg transition-colors ${
                activeView === rail.id
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-500 hover:bg-slate-200/80 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-900 dark:hover:text-slate-100'
              }`}
            >
              <rail.icon className="h-4 w-4" />
            </button>
          ))}
        </div>

        <div className="relative flex flex-col items-center gap-2">
          <button
            type="button"
            title="自定义侧栏导航"
            onClick={() => setNavCustomizeOpen((v) => !v)}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-200/80 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-900 dark:hover:text-slate-100"
          >
            <Sliders className="h-4 w-4" />
          </button>
          <button
            type="button"
            title={darkMode ? '切换浅色主题' : '切换深色主题'}
            onClick={() => setDarkMode((v) => !v)}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-200/80 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-900 dark:hover:text-slate-100"
          >
            {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          {navCustomizeOpen && (
            <div className="absolute bottom-12 left-12 z-40 w-48 rounded-lg border border-slate-200 bg-white p-3 shadow-xl dark:border-slate-800 dark:bg-slate-900">
              <p className="mb-2 text-[11px] font-semibold text-slate-500">自定义导航项</p>
              {(Object.keys(VIEW_LABELS) as NavView[]).map((key) => (
                <label
                  key={key}
                  className="flex cursor-pointer items-center justify-between py-1 text-xs text-slate-700 dark:text-slate-200"
                >
                  <span>{VIEW_LABELS[key]}</span>
                  <input
                    type="checkbox"
                    checked={visibleNav[key]}
                    onChange={(e) =>
                      setVisibleNav((prev) => ({ ...prev, [key]: e.target.checked }))
                    }
                    className="accent-indigo-600"
                  />
                </label>
              ))}
            </div>
          )}
        </div>
      </aside>

      {/* Secondary Sidebar (Desktop) */}
      <aside className="hidden w-60 shrink-0 border-r border-slate-200 lg:block dark:border-slate-800">
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-50 flex bg-slate-950/40 lg:hidden"
          onClick={() => setMobileNavOpen(false)}
        >
          <div className="w-64 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Right Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Utility Bar (History + Command Search) */}
        <header className="flex h-11 shrink-0 items-center justify-between border-b border-slate-200 bg-white px-4 dark:border-slate-800 dark:bg-slate-950">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              aria-label="打开菜单"
              onClick={() => setMobileNavOpen(true)}
              className="rounded p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden dark:hover:bg-slate-900"
            >
              <Menu className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="后退"
              disabled={historyIdx <= 0}
              onClick={goBack}
              className="rounded p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30 dark:hover:bg-slate-900"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              aria-label="前进"
              disabled={historyIdx >= history.length - 1}
              onClick={goForward}
              className="rounded p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30 dark:hover:bg-slate-900"
            >
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              aria-label="刷新数据"
              onClick={() => void fetchState().then(() => showToast('已刷新工作台数据'))}
              className="rounded p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-900"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </button>
            <span className="ml-2 text-xs font-medium text-slate-500 dark:text-slate-400">
              {VIEW_LABELS[activeView]}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              className="flex items-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-3 py-1 text-xs text-slate-500 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">全局搜索任务、页面或命令</span>
              <span className="font-mono text-[10px] text-slate-400">⌘K</span>
            </button>
            <button
              type="button"
              onClick={() => setDarkMode((v) => !v)}
              aria-label="切换明暗主题"
              className="rounded p-1.5 text-slate-500 hover:bg-slate-100 sm:hidden dark:hover:bg-slate-900"
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </header>

        {/* Active View Stage */}
        <main className="min-h-0 flex-1 overflow-hidden">
          {activeView === 'inbox' && (
            <InboxView
              items={state.inbox}
              spaces={state.spaces}
              tickets={state.tickets}
              selectedSpaceId={selectedSpaceId}
              onSpaceChange={setSelectedSpaceId}
              onInboxAction={handleInboxAction}
              onOpenTicket={setActiveTicketId}
            />
          )}

          {activeView === 'tasks' && (
            <TasksView
              tickets={state.tickets}
              spaces={state.spaces}
              agents={state.agents}
              currentUserName={state.currentUser.name}
              selectedSpaceId={selectedSpaceId}
              onSpaceChange={setSelectedSpaceId}
              onOpenTicket={setActiveTicketId}
              onCreateTicket={handleCreateTicket}
              onBulkUpdate={handleBulkUpdate}
              onQuickStatusChange={(id, status) => handleUpdateTicket(id, { status })}
            />
          )}

          {activeView === 'assistant' && (
            <AssistantView
              agents={state.agents}
              activeSession={activeSession}
              onSendPrompt={handleSendChat}
              onJumpToChat={() => navigateTo('chat')}
            />
          )}

          {activeView === 'marketplace' && (
            <MarketplaceView
              spaces={state.spaces}
              installedAgents={state.agents}
              installedSkills={state.installedSkills}
              onInstallAgent={handleInstallAgent}
              onInstallSkill={handleInstallSkill}
            />
          )}

          {activeView === 'agents' && (
            <AgentsView
              spaces={state.spaces}
              agents={state.agents}
              crews={state.crews}
              installedSkills={state.installedSkills}
              tickets={state.tickets}
              onUpdateAgent={handleUpdateAgent}
              onUpdateCrew={handleUpdateCrew}
              onOpenTicket={setActiveTicketId}
              onJumpToMarketplace={() => navigateTo('marketplace')}
            />
          )}

          {activeView === 'chat' && (
            <ChatView
              sessions={state.chatSessions}
              spaces={state.spaces}
              agents={state.agents}
              activeSessionId={activeSession?.id || ''}
              onSelectSession={setActiveSessionId}
              onCreateSession={handleCreateSession}
              onUpdateSession={handleUpdateSession}
              onSendMessage={handleSendChat}
            />
          )}

          {activeView === 'settings' && (
            <SettingsView
              spaces={state.spaces}
              agents={state.agents}
              gitlabConnections={state.gitlabConnections}
              imChannels={state.imChannels}
              gitDelivery={state.gitDelivery}
              onSaveGitLab={handleSaveGitLab}
              onTestGitLab={handleTestGitLab}
              onSyncGitLab={handleSyncGitLab}
              onDeleteGitLab={handleDeleteGitLab}
              onSaveImChannel={handleSaveImChannel}
              onTestImChannel={handleTestImChannel}
              onDeleteImChannel={handleDeleteImChannel}
            />
          )}
        </main>
      </div>

      {/* 3-Pane Ticket Detail Modal */}
      {activeTicket && (
        <TicketDetailModal
          ticket={activeTicket}
          spaces={state.spaces}
          agents={state.agents}
          onClose={() => setActiveTicketId(null)}
          onUpdateTicket={handleUpdateTicket}
          onAddComment={handleAddComment}
          onToggleResolveComment={handleToggleResolveComment}
          onReactComment={handleReactComment}
          onSendInlineChat={handleSendInlineChat}
        />
      )}

      {/* Command Palette (⌘K) */}
      {cmdOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/50 pt-20 p-4"
          onClick={() => setCmdOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-950"
          >
            <div className="flex items-center gap-2 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
              <Search className="h-4 w-4 text-slate-400" />
              <input
                autoFocus
                value={cmdQuery}
                onChange={(e) => setCmdQuery(e.target.value)}
                placeholder="输入页面名称或任务编号快速跳转..."
                className="flex-1 bg-transparent text-sm text-slate-900 outline-none dark:text-slate-100"
              />
              <button
                type="button"
                onClick={() => setCmdOpen(false)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="max-h-80 overflow-y-auto p-2 text-xs">
              {cmdResults.views.length > 0 && (
                <div className="mb-2">
                  <p className="px-2 py-1 text-[11px] font-medium text-slate-400">功能模块</p>
                  {cmdResults.views.map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => {
                        navigateTo(v);
                        setCmdOpen(false);
                        setCmdQuery('');
                      }}
                      className="flex w-full items-center justify-between rounded-md px-2.5 py-2 text-left text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-900"
                    >
                      <span>{VIEW_LABELS[v]}</span>
                      <span className="text-[11px] text-slate-400">页面</span>
                    </button>
                  ))}
                </div>
              )}
              {cmdResults.tickets.length > 0 && (
                <div>
                  <p className="px-2 py-1 text-[11px] font-medium text-slate-400">任务直达</p>
                  {cmdResults.tickets.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        setActiveTicketId(t.id);
                        setCmdOpen(false);
                        setCmdQuery('');
                      }}
                      className="flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-900"
                    >
                      <span className="truncate">{t.title}</span>
                      <span className="shrink-0 font-mono text-[11px] text-slate-400">{t.key}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Subtle Toast */}
      {toast && (
        <div className="fixed right-5 bottom-5 z-50 rounded-lg border border-slate-200 bg-slate-900 px-4 py-2 text-xs font-medium text-white shadow-lg dark:border-slate-700 dark:bg-slate-100 dark:text-slate-900">
          {toast}
        </div>
      )}
    </div>
  );
}
