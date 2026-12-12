import { useMemo, useState } from 'react';
import { Bot, Check, Download, Search, Sparkles, X } from 'lucide-react';
import {
  MARKETPLACE_AGENTS,
  MARKETPLACE_SKILLS,
  RUNTIME_LABELS,
  type AgentBot,
  type InstalledSkill,
  type MarketplaceAgentTemplate,
  type MarketplaceSkillPack,
  type Space,
} from '../shared/workspace-data';

interface MarketplaceViewProps {
  spaces: Space[];
  installedAgents: AgentBot[];
  installedSkills: InstalledSkill[];
  onInstallAgent: (templateId: string, spaceId: string) => Promise<void>;
  onInstallSkill: (skillId: string, spaceId: string) => Promise<void>;
}

export function MarketplaceView({
  spaces,
  installedAgents,
  installedSkills,
  onInstallAgent,
  onInstallSkill,
}: MarketplaceViewProps) {
  const [tab, setTab] = useState<'agents' | 'skills'>('agents');
  const [targetSpaceId, setTargetSpaceId] = useState(spaces[0]?.id || 'space-core');
  const [category, setCategory] = useState<string>('全部');
  const [query, setQuery] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [previewAgent, setPreviewAgent] = useState<MarketplaceAgentTemplate | null>(null);
  const [previewSkill, setPreviewSkill] = useState<MarketplaceSkillPack | null>(null);

  const categories = useMemo(() => {
    const source = tab === 'agents' ? MARKETPLACE_AGENTS : MARKETPLACE_SKILLS;
    return ['全部', ...Array.from(new Set(source.map((item) => item.category)))];
  }, [tab]);

  const filteredAgents = useMemo(() => {
    const q = query.trim().toLowerCase();
    return MARKETPLACE_AGENTS.filter((a) => {
      if (category !== '全部' && a.category !== category) return false;
      if (q && !a.name.toLowerCase().includes(q) && !a.summary.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [category, query]);

  const filteredSkills = useMemo(() => {
    const q = query.trim().toLowerCase();
    return MARKETPLACE_SKILLS.filter((s) => {
      if (category !== '全部' && s.category !== category) return false;
      if (q && !s.name.toLowerCase().includes(q) && !s.summary.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [category, query]);

  const isAgentInstalled = (name: string) =>
    installedAgents.some((a) => a.spaceId === targetSpaceId && a.name === name);

  const isSkillInstalled = (slug: string) =>
    installedSkills.some((s) => s.spaceId === targetSpaceId && s.slug === slug);

  const handleInstallAgent = async (id: string) => {
    setBusyId(id);
    try {
      await onInstallAgent(id, targetSpaceId);
    } finally {
      setBusyId(null);
    }
  };

  const handleInstallSkill = async (id: string) => {
    setBusyId(id);
    try {
      await onInstallSkill(id, targetSpaceId);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="flex h-full min-h-0 flex-col bg-white dark:bg-slate-950">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-6 py-3.5 dark:border-slate-800">
        <div className="flex items-center gap-5">
          <div>
            <h1 className="text-base font-semibold tracking-tight text-slate-900 dark:text-slate-100">
              市场
            </h1>
          </div>
          <div className="flex items-center gap-1 border-l border-slate-200 pl-5 dark:border-slate-800">
            <button
              type="button"
              onClick={() => {
                setTab('agents');
                setCategory('全部');
              }}
              className={`rounded-md px-3 py-1 text-xs font-medium ${
                tab === 'agents'
                  ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-900'
              }`}
            >
              Agent 模板{' '}
              <span className="ml-1 font-mono tabular-nums opacity-75">
                {MARKETPLACE_AGENTS.length}
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('skills');
                setCategory('全部');
              }}
              className={`rounded-md px-3 py-1 text-xs font-medium ${
                tab === 'skills'
                  ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-900'
              }`}
            >
              技能包{' '}
              <span className="ml-1 font-mono tabular-nums opacity-75">
                {MARKETPLACE_SKILLS.length}
              </span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <span>安装目标工程：</span>
            <select
              aria-label="选择安装目标空间"
              value={targetSpaceId}
              onChange={(e) => setTargetSpaceId(e.target.value)}
              className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-800 outline-none focus:border-indigo-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
            >
              {spaces.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="搜索模板或技能..."
              className="w-48 rounded-md border border-slate-200 bg-white py-1 pr-2.5 pl-8 text-xs text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>
        </div>
      </div>

      {/* Category Filter Row */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-6 py-2.5 dark:border-slate-900">
        <div className="flex flex-wrap items-center gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                category === cat
                  ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                  : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
        <p className="text-xs text-slate-400">
          精简内置 8 套 Agent 模板与 8 套核心技能包，支持一键添加到目标工程空间
        </p>
      </div>

      {/* Catalog Grid */}
      <div className="min-h-0 flex-1 overflow-y-auto p-6">
        {tab === 'agents' ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filteredAgents.map((agent) => {
              const installed = isAgentInstalled(agent.name);
              return (
                <div
                  key={agent.id}
                  className="flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300 dark:border-slate-800 dark:bg-slate-950 dark:hover:border-slate-700"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-indigo-600 dark:border-slate-800 dark:bg-slate-900 dark:text-indigo-400">
                          <Bot className="h-4 w-4" />
                        </div>
                        <div>
                          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                            {agent.name}
                          </h3>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {agent.category} · {RUNTIME_LABELS[agent.runtimeProvider]}
                          </p>
                        </div>
                      </div>
                    </div>

                    <p className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      {agent.summary}
                    </p>

                    <p className="mt-3 text-[11px] text-slate-400">
                      {agent.capabilities.join(' · ')}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-900">
                    <button
                      type="button"
                      onClick={() => setPreviewAgent(agent)}
                      className="text-xs font-medium text-slate-600 hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-400"
                    >
                      查看指令详情
                    </button>
                    <button
                      type="button"
                      disabled={installed || busyId === agent.id}
                      onClick={() => void handleInstallAgent(agent.id)}
                      className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                        installed
                          ? 'border border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300'
                          : 'bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50'
                      }`}
                    >
                      {installed ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          已在工程中
                        </>
                      ) : (
                        <>
                          <Download className="h-3.5 w-3.5" />
                          {busyId === agent.id ? '安装中...' : '添加到工程'}
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filteredSkills.map((skill) => {
              const installed = isSkillInstalled(skill.slug);
              return (
                <div
                  key={skill.id}
                  className="flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300 dark:border-slate-800 dark:bg-slate-950 dark:hover:border-slate-700"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-indigo-600 dark:border-slate-800 dark:bg-slate-900 dark:text-indigo-400">
                          <Sparkles className="h-4 w-4" />
                        </div>
                        <div>
                          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                            {skill.name}
                          </h3>
                          <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                            {skill.category} · v{skill.version} · {skill.triggerHint}
                          </p>
                        </div>
                      </div>
                    </div>

                    <p className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      {skill.summary}
                    </p>

                    <p className="mt-3 text-[11px] text-slate-400">
                      兼容：{skill.compatibleRuntimes.map((r) => RUNTIME_LABELS[r]).join(' / ')}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-900">
                    <button
                      type="button"
                      onClick={() => setPreviewSkill(skill)}
                      className="text-xs font-medium text-slate-600 hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-400"
                    >
                      预览技能定义
                    </button>
                    <button
                      type="button"
                      disabled={installed || busyId === skill.id}
                      onClick={() => void handleInstallSkill(skill.id)}
                      className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                        installed
                          ? 'border border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300'
                          : 'bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50'
                      }`}
                    >
                      {installed ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          已安装到工程
                        </>
                      ) : (
                        <>
                          <Download className="h-3.5 w-3.5" />
                          {busyId === skill.id ? '安装中...' : '添加到工程'}
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Preview Slide-over Drawer */}
      {(previewAgent || previewSkill) && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-950/40"
          onClick={() => {
            setPreviewAgent(null);
            setPreviewSkill(null);
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-full max-w-md flex-col border-l border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-950"
          >
            <div className="flex items-start justify-between border-b border-slate-200 pb-4 dark:border-slate-800">
              <div>
                <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
                  {previewAgent ? `Agent 模板 · ${previewAgent.category}` : `技能包 · ${previewSkill?.category}`}
                </p>
                <h2 className="mt-1 text-base font-semibold text-slate-900 dark:text-slate-100">
                  {previewAgent ? previewAgent.name : previewSkill?.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  setPreviewAgent(null);
                  setPreviewSkill(null);
                }}
                className="rounded p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto py-5 text-xs">
              <div>
                <p className="font-medium text-slate-500">能力说明</p>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                  {previewAgent ? previewAgent.summary : previewSkill?.summary}
                </p>
              </div>

              {previewAgent && (
                <>
                  <div className="grid grid-cols-2 gap-3 rounded-lg border border-slate-200 p-3 dark:border-slate-800">
                    <div>
                      <p className="text-slate-400">默认 Runtime</p>
                      <p className="mt-0.5 font-mono font-medium text-slate-800 dark:text-slate-200">
                        {RUNTIME_LABELS[previewAgent.runtimeProvider]}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-400">默认模型</p>
                      <p className="mt-0.5 font-mono font-medium text-slate-800 dark:text-slate-200">
                        {previewAgent.defaultModel}
                      </p>
                    </div>
                  </div>
                  <div>
                    <p className="font-medium text-slate-500">内置系统指令</p>
                    <div className="mt-1.5 rounded-lg border border-slate-200 bg-slate-50 p-3 leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
                      {previewAgent.instructions}
                    </div>
                  </div>
                </>
              )}

              {previewSkill && (
                <>
                  <div className="grid grid-cols-2 gap-3 rounded-lg border border-slate-200 p-3 dark:border-slate-800">
                    <div>
                      <p className="text-slate-400">触发命令</p>
                      <p className="mt-0.5 font-mono font-medium text-slate-800 dark:text-slate-200">
                        {previewSkill.triggerHint}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-400">版本</p>
                      <p className="mt-0.5 font-mono font-medium text-slate-800 dark:text-slate-200">
                        v{previewSkill.version}
                      </p>
                    </div>
                  </div>
                  <div>
                    <p className="font-medium text-slate-500">技能执行约束</p>
                    <div className="mt-1.5 rounded-lg border border-slate-200 bg-slate-50 p-3 leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
                      {previewSkill.promptSnippet}
                    </div>
                  </div>
                </>
              )}
            </div>

            <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
              {previewAgent ? (
                <button
                  type="button"
                  disabled={isAgentInstalled(previewAgent.name) || busyId === previewAgent.id}
                  onClick={() => void handleInstallAgent(previewAgent.id)}
                  className="w-full rounded-md bg-indigo-600 py-2 text-xs font-medium text-white hover:bg-indigo-700 disabled:bg-emerald-600"
                >
                  {isAgentInstalled(previewAgent.name) ? '已安装至当前目标工程' : '添加到当前工程'}
                </button>
              ) : previewSkill ? (
                <button
                  type="button"
                  disabled={isSkillInstalled(previewSkill.slug) || busyId === previewSkill.id}
                  onClick={() => void handleInstallSkill(previewSkill.id)}
                  className="w-full rounded-md bg-indigo-600 py-2 text-xs font-medium text-white hover:bg-indigo-700 disabled:bg-emerald-600"
                >
                  {isSkillInstalled(previewSkill.slug) ? '已安装至当前目标工程' : '添加到当前工程'}
                </button>
              ) : null}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
