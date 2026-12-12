import { useState } from 'react';
import {
  Bot,
  Clock,
  FolderGit2,
  GitBranch,
  History,
  ListTodo,
  Save,
  Settings2,
  Users,
  X,
} from 'lucide-react';
import {
  RUNTIME_LABELS,
  STATUS_LABELS,
  type AgentBot,
  type Crew,
  type InstalledSkill,
  type RuntimeProvider,
  type Space,
  type Ticket,
  type WorktreeMode,
} from '../shared/workspace-data';

interface AgentsViewProps {
  spaces: Space[];
  agents: AgentBot[];
  crews: Crew[];
  installedSkills: InstalledSkill[];
  tickets: Ticket[];
  onUpdateAgent: (id: string, patch: Partial<AgentBot>) => Promise<void>;
  onUpdateCrew: (id: string, patch: Partial<Crew>) => Promise<void>;
  onOpenTicket: (ticketId: string) => void;
  onJumpToMarketplace: () => void;
}

const WORKTREE_LABELS: Record<WorktreeMode, string> = {
  none: '共享主工作区',
  branch: '按任务切换分支',
  isolated: '独立 Git Worktree 隔离',
};

export function AgentsView({
  spaces,
  agents,
  crews,
  installedSkills,
  tickets,
  onUpdateAgent,
  onUpdateCrew,
  onOpenTicket,
  onJumpToMarketplace,
}: AgentsViewProps) {
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null);
  const [drawerTab, setDrawerTab] = useState<'settings' | 'history' | 'tasks'>('settings');
  const [activeCrewId, setActiveCrewId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const activeAgent = agents.find((a) => a.id === activeAgentId) || null;
  const activeCrew = crews.find((c) => c.id === activeCrewId) || null;

  const [formState, setFormState] = useState<Partial<AgentBot>>({});
  const [crewForm, setCrewForm] = useState<Partial<Crew>>({});

  const openAgentDrawer = (agent: AgentBot) => {
    setActiveCrewId(null);
    setActiveAgentId(agent.id);
    setDrawerTab('settings');
    setFormState({
      name: agent.name,
      role: agent.role,
      runtimeProvider: agent.runtimeProvider,
      modelName: agent.modelName,
      workingDirectory: agent.workingDirectory,
      worktreeMode: agent.worktreeMode,
      maxConcurrentRuns: agent.maxConcurrentRuns,
      workingHoursEnabled: agent.workingHoursEnabled,
      workingHoursRange: agent.workingHoursRange,
      instructions: agent.instructions,
    });
  };

  const openCrewDrawer = (crew: Crew) => {
    setActiveAgentId(null);
    setActiveCrewId(crew.id);
    setCrewForm({
      name: crew.name,
      leaderBotId: crew.leaderBotId,
      visibility: crew.visibility,
      sharedTaskDirectory: crew.sharedTaskDirectory,
      instructions: crew.instructions,
    });
  };

  const handleSaveAgent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeAgent) return;
    setSaving(true);
    try {
      await onUpdateAgent(activeAgent.id, formState);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveCrew = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCrew) return;
    setSaving(true);
    try {
      await onUpdateCrew(activeCrew.id, crewForm);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex h-full min-h-0 flex-col bg-white dark:bg-slate-950">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-6 py-3.5 dark:border-slate-800">
        <div>
          <h1 className="text-base font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            全部 Agent 与编队
          </h1>
        </div>
        <button
          type="button"
          onClick={onJumpToMarketplace}
          className="rounded-md bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700"
        >
          从市场添加 Agent / 技能
        </button>
      </div>

      <div className="min-h-0 flex-1 space-y-8 overflow-y-auto p-6">
        {spaces.map((space) => {
          const spaceAgents = agents.filter((a) => a.spaceId === space.id);
          const spaceCrews = crews.filter((c) => c.spaceId === space.id);
          const spaceSkills = installedSkills.filter((s) => s.spaceId === space.id);
          return (
            <section key={space.id} className="space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-200 pb-2 dark:border-slate-800">
                <div className="flex items-center gap-2.5">
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {space.name}
                  </h2>
                  <span className="font-mono text-xs text-slate-400">
                    {spaceAgents.length} Agent · {spaceCrews.length} 编队 · {spaceSkills.length} 技能
                  </span>
                </div>
                <span className="font-mono text-[11px] text-slate-400">
                  {space.gitRepoPath} ({space.defaultBranch})
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {spaceAgents.map((agent) => {
                  const assignedCount = tickets.filter((t) => t.assigneeIds.includes(agent.id)).length;
                  return (
                    <div
                      key={agent.id}
                      onClick={() => openAgentDrawer(agent)}
                      className="cursor-pointer rounded-lg border border-slate-200 bg-white p-4 transition-colors hover:border-indigo-400 dark:border-slate-800 dark:bg-slate-950 dark:hover:border-indigo-600"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-2.5">
                          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 font-mono text-xs font-semibold text-indigo-600 dark:border-slate-800 dark:bg-slate-900 dark:text-indigo-400">
                            {agent.avatarCode}
                          </div>
                          <div>
                            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                              {agent.name}
                            </h3>
                            <p className="text-[11px] text-slate-500">{agent.role}</p>
                          </div>
                        </div>
                        <span className="font-mono text-[11px] text-slate-500">
                          {RUNTIME_LABELS[agent.runtimeProvider]}
                        </span>
                      </div>

                      <div className="mt-3 space-y-1.5 text-xs text-slate-500 dark:text-slate-400">
                        <p className="flex items-center gap-1.5 truncate font-mono text-[11px]">
                          <FolderGit2 className="h-3.5 w-3.5 shrink-0" />
                          {agent.workingDirectory}
                        </p>
                        <p className="flex items-center gap-1.5 text-[11px]">
                          <GitBranch className="h-3.5 w-3.5 shrink-0" />
                          {WORKTREE_LABELS[agent.worktreeMode]} · 最大并发{' '}
                          <span className="font-mono tabular-nums">{agent.maxConcurrentRuns}</span>
                        </p>
                        <p className="flex items-center gap-1.5 text-[11px]">
                          <Clock className="h-3.5 w-3.5 shrink-0" />
                          {agent.workingHoursEnabled ? `工作时间 ${agent.workingHoursRange}` : '全天候待命'}
                        </p>
                      </div>

                      <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-[11px] text-slate-500 dark:border-slate-900">
                        <span className="font-mono tabular-nums">
                          已指派 {assignedCount} 任务 · {agent.installedSkills.length} 技能
                        </span>
                        <span className="font-medium text-indigo-600 dark:text-indigo-400">
                          配置与历史 →
                        </span>
                      </div>
                    </div>
                  );
                })}

                {spaceCrews.map((crew) => {
                  const leader = agents.find((a) => a.id === crew.leaderBotId);
                  return (
                    <div
                      key={crew.id}
                      onClick={() => openCrewDrawer(crew)}
                      className="cursor-pointer rounded-lg border border-slate-200 bg-slate-50/50 p-4 transition-colors hover:border-indigo-400 dark:border-slate-800 dark:bg-slate-900/40 dark:hover:border-indigo-600"
                    >
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-indigo-600 dark:border-slate-800 dark:bg-slate-950 dark:text-indigo-400">
                          <Users className="h-4 w-4" />
                        </div>
                        <div>
                          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                            {crew.name}
                          </h3>
                          <p className="text-[11px] text-slate-500">
                            编队组长：{leader?.name || '未指定'} · {crew.memberBotIds.length} 名成员
                          </p>
                        </div>
                      </div>
                      <p className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                        {crew.description}
                      </p>
                      <div className="mt-3 flex items-center justify-between border-t border-slate-200/70 pt-2.5 text-[11px] text-slate-500 dark:border-slate-800">
                        <span className="font-mono truncate">{crew.sharedTaskDirectory}</span>
                        <span className="font-medium text-indigo-600 dark:text-indigo-400">
                          编队设置 →
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      {/* 3-Tab Agent Drawer */}
      {activeAgent && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-950/40"
          onClick={() => setActiveAgentId(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-full max-w-xl flex-col border-l border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-950"
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <Bot className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                <div>
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {activeAgent.name}
                  </h2>
                  <p className="text-[11px] text-slate-500">{activeAgent.role}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveAgentId(null)}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* 3 Tabs */}
            <div className="flex items-center gap-1 border-b border-slate-200 px-6 py-2 dark:border-slate-800">
              {(
                [
                  { id: 'settings', label: '设置', icon: Settings2 },
                  { id: 'history', label: '运行历史', icon: History },
                  { id: 'tasks', label: '关联任务', icon: ListTodo },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setDrawerTab(t.id)}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium ${
                    drawerTab === t.id
                      ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                      : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-900'
                  }`}
                >
                  <t.icon className="h-3.5 w-3.5" />
                  {t.label}
                </button>
              ))}
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto p-6">
              {drawerTab === 'settings' && (
                <form onSubmit={handleSaveAgent} className="space-y-4 text-xs">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-medium text-slate-600 dark:text-slate-400">
                        名称
                      </label>
                      <input
                        value={formState.name || ''}
                        onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                        className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-1.5 text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-slate-600 dark:text-slate-400">
                        执行 Runtime
                      </label>
                      <select
                        value={formState.runtimeProvider || 'claude-code'}
                        onChange={(e) =>
                          setFormState({
                            ...formState,
                            runtimeProvider: e.target.value as RuntimeProvider,
                          })
                        }
                        className="mt-1 w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
                      >
                        {(Object.keys(RUNTIME_LABELS) as RuntimeProvider[]).map((rt) => (
                          <option key={rt} value={rt}>
                            {RUNTIME_LABELS[rt]}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block font-medium text-slate-600 dark:text-slate-400">
                      工作目录
                    </label>
                    <input
                      value={formState.workingDirectory || ''}
                      onChange={(e) =>
                        setFormState({ ...formState, workingDirectory: e.target.value })
                      }
                      className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-1.5 font-mono text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-medium text-slate-600 dark:text-slate-400">
                        Git Worktree 模式
                      </label>
                      <select
                        value={formState.worktreeMode || 'isolated'}
                        onChange={(e) =>
                          setFormState({
                            ...formState,
                            worktreeMode: e.target.value as WorktreeMode,
                          })
                        }
                        className="mt-1 w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
                      >
                        <option value="isolated">独立 Worktree 隔离</option>
                        <option value="branch">按任务切换分支</option>
                        <option value="none">共享主工作区</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-medium text-slate-600 dark:text-slate-400">
                        最大并发运行数
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={20}
                        value={formState.maxConcurrentRuns ?? 2}
                        onChange={(e) =>
                          setFormState({
                            ...formState,
                            maxConcurrentRuns: Number(e.target.value),
                          })
                        }
                        className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-1.5 font-mono text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
                      />
                    </div>
                  </div>

                  <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
                    <label className="flex cursor-pointer items-center justify-between">
                      <span className="font-medium text-slate-700 dark:text-slate-300">
                        启用工作时间窗限制
                      </span>
                      <input
                        type="checkbox"
                        checked={Boolean(formState.workingHoursEnabled)}
                        onChange={(e) =>
                          setFormState({ ...formState, workingHoursEnabled: e.target.checked })
                        }
                        className="accent-indigo-600"
                      />
                    </label>
                    {formState.workingHoursEnabled && (
                      <input
                        value={formState.workingHoursRange || '09:00 - 21:00'}
                        onChange={(e) =>
                          setFormState({ ...formState, workingHoursRange: e.target.value })
                        }
                        className="mt-2 w-full rounded-md border border-slate-200 bg-white px-3 py-1.5 font-mono text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
                      />
                    )}
                  </div>

                  <div>
                    <label className="block font-medium text-slate-600 dark:text-slate-400">
                      系统行为指令
                    </label>
                    <textarea
                      rows={4}
                      value={formState.instructions || ''}
                      onChange={(e) =>
                        setFormState({ ...formState, instructions: e.target.value })
                      }
                      className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-2 leading-relaxed text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-1.5 rounded-md bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
                  >
                    <Save className="h-3.5 w-3.5" />
                    {saving ? '保存中...' : '保存 Agent 配置'}
                  </button>
                </form>
              )}

              {drawerTab === 'history' && (
                <div className="space-y-3">
                  {activeAgent.runHistory.length === 0 ? (
                    <p className="text-xs text-slate-400">暂无运行记录。</p>
                  ) : (
                    activeAgent.runHistory.map((run) => (
                      <div
                        key={run.id}
                        className="rounded-lg border border-slate-200 p-3.5 text-xs dark:border-slate-800"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                            {run.ticketKey}
                          </span>
                          <span className="font-mono text-slate-400 tabular-nums">
                            {run.durationSec}s · {run.timestamp}
                          </span>
                        </div>
                        <p className="mt-1.5 text-slate-600 dark:text-slate-300">{run.summary}</p>
                      </div>
                    ))
                  )}
                </div>
              )}

              {drawerTab === 'tasks' && (
                <div className="space-y-2.5">
                  {tickets
                    .filter((t) => t.assigneeIds.includes(activeAgent.id))
                    .map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          setActiveAgentId(null);
                          onOpenTicket(t.id);
                        }}
                        className="flex w-full items-center justify-between rounded-lg border border-slate-200 p-3 text-left text-xs hover:border-indigo-400 dark:border-slate-800"
                      >
                        <div className="min-w-0">
                          <span className="font-mono text-slate-500">{t.key}</span>
                          <p className="mt-0.5 truncate font-medium text-slate-900 dark:text-slate-100">
                            {t.title}
                          </p>
                        </div>
                        <span className="shrink-0 text-slate-500">{STATUS_LABELS[t.status]}</span>
                      </button>
                    ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Crew Drawer */}
      {activeCrew && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-950/40"
          onClick={() => setActiveCrewId(null)}
        >
          <form
            onSubmit={handleSaveCrew}
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-full max-w-lg flex-col border-l border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-950"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-4 dark:border-slate-800">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                编队设置 · {activeCrew.name}
              </h2>
              <button
                type="button"
                onClick={() => setActiveCrewId(null)}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 space-y-4 overflow-y-auto py-5 text-xs">
              <div>
                <label className="block font-medium text-slate-600 dark:text-slate-400">
                  编队组长（负责任务拆解与审核收口）
                </label>
                <select
                  value={crewForm.leaderBotId || ''}
                  onChange={(e) => setCrewForm({ ...crewForm, leaderBotId: e.target.value })}
                  className="mt-1 w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
                >
                  {agents.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium text-slate-600 dark:text-slate-400">
                  可见范围
                </label>
                <select
                  value={crewForm.visibility || 'org'}
                  onChange={(e) =>
                    setCrewForm({
                      ...crewForm,
                      visibility: e.target.value as Crew['visibility'],
                    })
                  }
                  className="mt-1 w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
                >
                  <option value="org">组织内可见</option>
                  <option value="space">仅当前空间可见</option>
                  <option value="private">仅编队成员可见</option>
                </select>
              </div>
              <div>
                <label className="block font-medium text-slate-600 dark:text-slate-400">
                  共享任务目录
                </label>
                <input
                  value={crewForm.sharedTaskDirectory || ''}
                  onChange={(e) =>
                    setCrewForm({ ...crewForm, sharedTaskDirectory: e.target.value })
                  }
                  className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-1.5 font-mono text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-600 dark:text-slate-400">
                  协同编排指令
                </label>
                <textarea
                  rows={4}
                  value={crewForm.instructions || ''}
                  onChange={(e) => setCrewForm({ ...crewForm, instructions: e.target.value })}
                  className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={saving}
              className="rounded-md bg-indigo-600 py-2 text-xs font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {saving ? '保存中...' : '保存编队配置'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
