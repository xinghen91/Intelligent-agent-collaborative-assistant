export type RuntimeProvider = 'opencode' | 'codex' | 'claude-code' | 'hermes' | 'pi';
export type PermissionMode = 'default' | 'auto' | 'plan';
export type ThinkingLevel = 'low' | 'medium' | 'high';
export type WorktreeMode = 'none' | 'branch' | 'isolated';
export type TicketStatus = 'todo' | 'in_progress' | 'in_review' | 'done' | 'cancelled';
export type TicketPriority = 'urgent' | 'high' | 'medium' | 'low';
export type InboxTab = 'inbox' | 'snoozed' | 'cleared';
export type ImChannelProvider = 'wecom' | 'dingtalk' | 'wechat' | 'qq';

export interface Space {
  id: string;
  name: string;
  slug: string;
  code: string;
  description: string;
  gitRepoPath: string;
  defaultBranch: string;
}

export interface Subtask {
  id: string;
  title: string;
  done: boolean;
  assigneeName: string;
  createdAt: string;
}

export interface CommentReaction {
  emoji: string;
  users: string[];
}

export interface TicketComment {
  id: string;
  authorName: string;
  authorRole: 'user' | 'agent';
  content: string;
  createdAt: string;
  parentId?: string;
  resolved?: boolean;
  reactions: CommentReaction[];
}

export interface InlineChatMessage {
  id: string;
  role: 'user' | 'agent';
  authorName: string;
  content: string;
  timestamp: string;
  runtime?: RuntimeProvider;
  durationSec?: number;
  steps?: string[];
  artifactTitle?: string;
  artifactContent?: string;
  rawPayload?: Record<string, unknown>;
}

export interface Ticket {
  id: string;
  key: string;
  spaceId: string;
  title: string;
  description: string;
  status: TicketStatus;
  priority: TicketPriority;
  assigneeIds: string[];
  creatorName: string;
  followers: string[];
  reviewPending: boolean;
  estimateHours?: number;
  dueDate?: string;
  sprintName?: string;
  labels: string[];
  subtasks: Subtask[];
  comments: TicketComment[];
  inlineChat: InlineChatMessage[];
  gitlabIssueIid?: number;
  updatedAt: string;
}

export interface InboxItem {
  id: string;
  ticketId: string;
  ticketKey: string;
  spaceId: string;
  title: string;
  summary: string;
  actorName: string;
  kind: 'mention' | 'review' | 'assign' | 'agent_done' | 'gitlab_sync';
  importance: 'important' | 'other';
  read: boolean;
  tab: InboxTab;
  snoozedUntil?: string;
  createdAt: string;
}

export interface AgentRunRecord {
  id: string;
  ticketKey: string;
  summary: string;
  status: 'success' | 'running' | 'failed';
  durationSec: number;
  timestamp: string;
}

export interface AgentBot {
  id: string;
  spaceId: string;
  name: string;
  role: string;
  avatarCode: string;
  status: 'active' | 'idle' | 'busy';
  runtimeProvider: RuntimeProvider;
  modelName: string;
  workingDirectory: string;
  worktreeMode: WorktreeMode;
  maxConcurrentRuns: number;
  workingHoursEnabled: boolean;
  workingHoursRange: string;
  instructions: string;
  installedSkills: string[];
  runHistory: AgentRunRecord[];
}

export interface Crew {
  id: string;
  spaceId: string;
  name: string;
  description: string;
  leaderBotId: string;
  memberBotIds: string[];
  visibility: 'space' | 'org' | 'private';
  sharedTaskDirectory: string;
  instructions: string;
}

export interface InstalledSkill {
  id: string;
  spaceId: string;
  slug: string;
  name: string;
  category: string;
  description: string;
  version: string;
  installedAt: string;
}

export interface MarketplaceAgentTemplate {
  id: string;
  slug: string;
  name: string;
  category: '研发工程' | '质量保障' | '架构与运维' | '产品与协作';
  summary: string;
  runtimeProvider: RuntimeProvider;
  defaultModel: string;
  instructions: string;
  capabilities: string[];
  recommendedSkills: string[];
}

export interface MarketplaceSkillPack {
  id: string;
  slug: string;
  name: string;
  category: '代码工程' | 'Git 与发布' | '外部同步' | '团队沟通';
  version: string;
  summary: string;
  triggerHint: string;
  promptSnippet: string;
  compatibleRuntimes: RuntimeProvider[];
}

export interface GitLabConnection {
  id: string;
  spaceId: string;
  name: string;
  baseUrl: string;
  projectId: string;
  accessTokenMasked: string;
  syncDirection: 'bidirectional' | 'pull_only' | 'push_only';
  autoCreateTicket: boolean;
  webhookSecret: string;
  enabled: boolean;
  lastSyncAt?: string;
  lastSyncStatus: 'ok' | 'error' | 'never';
  lastSyncMessage?: string;
  syncedCount: number;
}

export interface ImChannel {
  id: string;
  spaceId: string;
  provider: ImChannelProvider;
  name: string;
  enabled: boolean;
  webhookUrl?: string;
  corpId?: string;
  agentId?: string;
  appId?: string;
  secretMasked?: string;
  targetBotId?: string;
  notifyOnTicketUpdate: boolean;
  notifyOnReview: boolean;
  lastTestAt?: string;
  lastTestStatus: 'ok' | 'error' | 'never';
  lastTestMessage?: string;
}

export interface ChatSession {
  id: string;
  title: string;
  spaceId: string;
  status: 'active' | 'completed' | 'archived';
  botId: string;
  runtimeProvider: RuntimeProvider;
  permissionMode: PermissionMode;
  thinkingLevel: ThinkingLevel;
  tokenUsed: number;
  tokenBudget: number;
  parentSessionId?: string;
  updatedAt: string;
  messages: InlineChatMessage[];
}

export interface WorkspaceState {
  currentUser: {
    id: string;
    name: string;
    email: string;
    role: string;
  };
  spaces: Space[];
  tickets: Ticket[];
  inbox: InboxItem[];
  agents: AgentBot[];
  crews: Crew[];
  installedSkills: InstalledSkill[];
  gitlabConnections: GitLabConnection[];
  imChannels: ImChannel[];
  chatSessions: ChatSession[];
  gitDelivery: {
    branch: string;
    commit: string;
    repoUrl: string;
    patchAvailable: boolean;
    patchSizeKb: number;
  };
}

export const RUNTIME_LABELS: Record<RuntimeProvider, string> = {
  opencode: 'OpenCode',
  codex: 'Codex',
  'claude-code': 'Claude Code',
  hermes: 'Hermes',
  pi: 'Pi',
};

export const STATUS_LABELS: Record<TicketStatus, string> = {
  todo: '待处理',
  in_progress: '进行中',
  in_review: '待审阅',
  done: '已完成',
  cancelled: '已取消',
};

export const PRIORITY_LABELS: Record<TicketPriority, string> = {
  urgent: '紧急',
  high: '高',
  medium: '中',
  low: '低',
};

export const IM_PROVIDER_META: Record<
  ImChannelProvider,
  { label: string; short: string; docsHint: string; callbackPath: string }
> = {
  wecom: {
    label: '企业微信',
    short: '企微',
    docsHint: '支持群机器人 Webhook 推送与自建应用事件回调（CorpID / AgentID / Secret）。',
    callbackPath: '/api/webhooks/im/wecom',
  },
  dingtalk: {
    label: '钉钉',
    short: '钉钉',
    docsHint: '支持群机器人加签 Webhook（HMAC-SHA256）及企业内部应用机器人回调。',
    callbackPath: '/api/webhooks/im/dingtalk',
  },
  wechat: {
    label: '微信',
    short: '微信',
    docsHint: '支持公众号 / 微信开放平台消息接口（AppID / AppSecret / 回调令牌）。',
    callbackPath: '/api/webhooks/im/wechat',
  },
  qq: {
    label: 'QQ',
    short: 'QQ',
    docsHint: '支持 QQ 开放平台官方机器人（AppID / AppSecret / 频道与群消息事件）。',
    callbackPath: '/api/webhooks/im/qq',
  },
};

/**
 * Curated Marketplace Agents (Strictly 8 templates, <= 10)
 */
export const MARKETPLACE_AGENTS: MarketplaceAgentTemplate[] = [
  {
    id: 'mkt-agent-fullstack',
    slug: 'fullstack-engineer',
    name: '全栈研发工程师',
    category: '研发工程',
    summary: '端到端承担前后端需求拆解、数据库 Schema 演进与接口联调，自动在独立 Git Worktree 提交 PR。',
    runtimeProvider: 'claude-code',
    defaultModel: 'claude-sonnet-4-5',
    instructions: '先阅读任务上下文与关联子任务，在隔离 worktree 中完成代码实现、类型检查与单元测试，输出变更摘要并标记待审阅。',
    capabilities: ['TypeScript / React / Node', '自动 Worktree 隔离', '单元与集成测试'],
    recommendedSkills: ['skill-worktree-flow', 'skill-code-review'],
  },
  {
    id: 'mkt-agent-frontend',
    slug: 'ui-craftsman',
    name: '前端交互与样式专家',
    category: '研发工程',
    summary: '专注高信息密度 B 端工作台布局、响应式适配、无障碍细节与双主题组件精修。',
    runtimeProvider: 'opencode',
    defaultModel: 'gpt-5.2-codex',
    instructions: '严格保持设计系统一致性与表格数字对齐，修复视觉错位并验证桌面与窄屏下的交互流。',
    capabilities: ['Tailwind CSS 4', '交互状态机', '双主题一致性校验'],
    recommendedSkills: ['skill-ui-audit'],
  },
  {
    id: 'mkt-agent-reviewer',
    slug: 'pr-code-reviewer',
    name: '代码审阅与架构把关员',
    category: '质量保障',
    summary: '针对 MR/PR 与任务产物进行静态风险排查、边界条件校验、安全隐患扫描并生成可执行修订建议。',
    runtimeProvider: 'codex',
    defaultModel: 'gpt-5.2-codex',
    instructions: '重点审查鉴权边界、并发竞态、SQL/XSS 风险与类型回归，直接按行给出精简修复方案。',
    capabilities: ['安全边界审查', '性能回归识别', '行级修订建议'],
    recommendedSkills: ['skill-code-review', 'skill-gitlab-sync'],
  },
  {
    id: 'mkt-agent-qa',
    slug: 'qa-automation-guard',
    name: '自动化测试守护者',
    category: '质量保障',
    summary: '根据任务验收标准生成单元测试与端到端 Playwright 回归脚本，追踪缺陷复现链路。',
    runtimeProvider: 'opencode',
    defaultModel: 'claude-sonnet-4-5',
    instructions: '先将需求拆解为可验证验收用例，优先补充纯函数单测再覆盖核心用户流。',
    capabilities: ['node:test 单元测试', 'Playwright 回归', '缺陷定位复盘'],
    recommendedSkills: ['skill-test-matrix'],
  },
  {
    id: 'mkt-agent-devops',
    slug: 'release-sre-bot',
    name: '发布与 CI/CD 工程师',
    category: '架构与运维',
    summary: '编排构建流水线、Docker/云端发布配置与变更日志生成，监控流水线失败并自动定位日志根因。',
    runtimeProvider: 'hermes',
    defaultModel: 'gemini-2.5-pro',
    instructions: '检查构建依赖、环境变量模板与迁移脚本安全性，确保零停机发布与可回滚方案。',
    capabilities: ['CI/CD 排查', '发布清单生成', '迁移校验'],
    recommendedSkills: ['skill-gitlab-sync', 'skill-release-notes'],
  },
  {
    id: 'mkt-agent-triage',
    slug: 'triage-coordinator',
    name: '需求分诊与迭代协调官',
    category: '产品与协作',
    summary: '自动归类收件箱与 GitLab 新建 Issue，估算工时、识别阻塞依赖并分配给对应研发 Agent。',
    runtimeProvider: 'pi',
    defaultModel: 'gemini-2.5-flash',
    instructions: '依据空间分诊策略为未分类任务打标优先级、拆分可执行子任务并同步给相关关注人。',
    capabilities: ['自动分诊策略', '迭代滚动规划', '阻塞依赖预警'],
    recommendedSkills: ['skill-sprint-rollover', 'skill-im-digest'],
  },
  {
    id: 'mkt-agent-doc',
    slug: 'tech-spec-writer',
    name: '技术文档与知识库维护员',
    category: '产品与协作',
    summary: '从代码提交与任务讨论沉淀结构化接口文档、架构决策记录（ADR）与版本修订说明。',
    runtimeProvider: 'claude-code',
    defaultModel: 'claude-sonnet-4-5',
    instructions: '以简洁工程化中文输出规范文档，自动关联相关任务编号并保留修订历史。',
    capabilities: ['API 契约整理', 'ADR 沉淀', '版本修订追踪'],
    recommendedSkills: ['skill-release-notes'],
  },
  {
    id: 'mkt-agent-im-bridge',
    slug: 'im-ops-dispatcher',
    name: '企微 / 钉钉值班协同专员',
    category: '产品与协作',
    summary: '承接来自企业微信、钉钉、微信与 QQ 群聊的指令与告警，自动建单并回传任务执行进展。',
    runtimeProvider: 'hermes',
    defaultModel: 'gemini-2.5-flash',
    instructions: '将群聊消息结构化为标准任务卡片，执行状态变更或进入“等你审阅”时按渠道策略推送摘要。',
    capabilities: ['企微/钉钉双向联动', '微信/QQ 消息路由', '日报摘要推送'],
    recommendedSkills: ['skill-im-digest'],
  },
];

/**
 * Curated Marketplace Skills (Strictly 8 packs, <= 10)
 */
export const MARKETPLACE_SKILLS: MarketplaceSkillPack[] = [
  {
    id: 'mkt-skill-gitlab',
    slug: 'skill-gitlab-sync',
    name: 'GitLab Issue / MR 双向同步',
    category: '外部同步',
    version: '2.1.0',
    summary: '封装 GitLab REST v4 与 Webhook 映射逻辑，自动同步任务状态、标签、负责人与评论线程。',
    triggerHint: '/gitlab-sync',
    promptSnippet: '调用 GitLab v4 API 拉取/回写 Issue 状态与评论，保持任务编号与 GitLab IID 幂等绑定。',
    compatibleRuntimes: ['opencode', 'codex', 'claude-code', 'hermes', 'pi'],
  },
  {
    id: 'mkt-skill-im-digest',
    slug: 'skill-im-digest',
    name: '企微 / 钉钉 / 微信 / QQ 卡片通知',
    category: '团队沟通',
    version: '1.8.0',
    summary: '将任务状态流转、审阅提醒与迭代燃尽摘要格式化为 Markdown 通知卡片并推送到国内 IM 渠道。',
    triggerHint: '/im-notify',
    promptSnippet: '根据空间已启用的企微/钉钉/微信/QQ 通道格式化精简通知，携带任务直达链接与操作人。',
    compatibleRuntimes: ['opencode', 'claude-code', 'hermes', 'pi'],
  },
  {
    id: 'mkt-skill-worktree',
    slug: 'skill-worktree-flow',
    name: 'Git Worktree 隔离开发流',
    category: 'Git 与发布',
    version: '1.5.2',
    summary: '为每个并发执行的 Agent 自动分配独立 Git Worktree 分支目录，避免多任务代码互相覆盖。',
    triggerHint: '/worktree',
    promptSnippet: '依据任务编号创建独立 worktree 分支并在提交前执行 diff 检查与冲突预警。',
    compatibleRuntimes: ['opencode', 'codex', 'claude-code'],
  },
  {
    id: 'mkt-skill-review',
    slug: 'skill-code-review',
    name: '结构化代码审阅清单',
    category: '代码工程',
    version: '2.0.1',
    summary: '按类型安全、权限校验、错误处理、性能与可维护性 5 个维度输出精简审查结论。',
    triggerHint: '/review',
    promptSnippet: '检查所有变更文件的边界条件、空值处理和鉴权规则，输出阻塞项与建议项分级清单。',
    compatibleRuntimes: ['opencode', 'codex', 'claude-code', 'hermes'],
  },
  {
    id: 'mkt-skill-tests',
    slug: 'skill-test-matrix',
    name: '回归测试矩阵生成',
    category: '代码工程',
    version: '1.4.0',
    summary: '根据任务描述与子任务自动提取正常路径、异常边界与并发用例，并生成可执行断言。',
    triggerHint: '/test-matrix',
    promptSnippet: '为每个核心业务模块输出可自动运行的单元断言，验证状态流转和输入校验。',
    compatibleRuntimes: ['opencode', 'codex', 'claude-code'],
  },
  {
    id: 'mkt-skill-sprint',
    slug: 'skill-sprint-rollover',
    name: '迭代结转与工时诊断',
    category: '团队沟通',
    version: '1.3.0',
    summary: '自动识别当前迭代逾期或阻塞任务，生成未完成项自动结转方案与工作负载平衡建议。',
    triggerHint: '/sprint-check',
    promptSnippet: '汇总迭代内按状态分布的任务数与预估工时，识别高优先级阻塞项并建议结转目标。',
    compatibleRuntimes: ['claude-code', 'hermes', 'pi'],
  },
  {
    id: 'mkt-skill-release',
    slug: 'skill-release-notes',
    name: '自动化变更日志与发布说明',
    category: 'Git 与发布',
    version: '1.6.0',
    summary: '聚合已完成任务与 Git 提交记录，按功能新增、体验优化与缺陷修复自动生成发布说明。',
    triggerHint: '/changelog',
    promptSnippet: '按用户可读的中文条目汇总本次迭代变更，标注关联任务编号与需人工确认项。',
    compatibleRuntimes: ['opencode', 'codex', 'claude-code', 'hermes', 'pi'],
  },
  {
    id: 'mkt-skill-ui-audit',
    slug: 'skill-ui-audit',
    name: 'B 端工作台视觉与交互巡检',
    category: '代码工程',
    version: '1.2.4',
    summary: '检查表格列对齐、亮暗双主题对比度、零溢出截断与键盘快捷键可达性。',
    triggerHint: '/ui-audit',
    promptSnippet: '排查容器裁切、表单校验反馈与窄屏断点响应，输出可直接落地的 Tailwind 修正。',
    compatibleRuntimes: ['opencode', 'claude-code'],
  },
];

export function createInitialWorkspaceState(patchAvailable: boolean, patchSizeKb: number): WorkspaceState {
  return {
    currentUser: {
      id: 'user-owner',
      name: '陈宇轩',
      email: 'xinghen.1991@gmail.com',
      role: '空间负责人',
    },
    spaces: [
      {
        id: 'space-core',
        name: '研发核心空间',
        slug: 'core-eng',
        code: 'RKZ',
        description: '核心平台架构、工作台前端、任务引擎与 GitLab 双向同步研发。',
        gitRepoPath: '/workspace/rakazo',
        defaultBranch: 'feat/workspace-parity-v2',
      },
      {
        id: 'space-ops',
        name: '产品与交付空间',
        slug: 'product-delivery',
        code: 'OPS',
        description: '市场模板策划、企业微信/钉钉/微信/QQ 渠道运营与客户交付支持。',
        gitRepoPath: '/workspace/rakazo-ops',
        defaultBranch: 'main',
      },
    ],
    agents: [
      {
        id: 'bot-architect',
        spaceId: 'space-core',
        name: '架构研发官',
        role: '全栈工程 / 并发任务执行',
        avatarCode: 'AR',
        status: 'active',
        runtimeProvider: 'claude-code',
        modelName: 'claude-sonnet-4-5',
        workingDirectory: '/workspace/rakazo/apps/web',
        worktreeMode: 'isolated',
        maxConcurrentRuns: 3,
        workingHoursEnabled: true,
        workingHoursRange: '09:00 - 21:00',
        instructions: '严格按任务子项顺序推进，修改代码前先运行类型检查，并在提交前生成审阅摘要。',
        installedSkills: ['skill-gitlab-sync', 'skill-worktree-flow', 'skill-code-review'],
        runHistory: [
          {
            id: 'run-1',
            ticketKey: 'RKZ-104',
            summary: '完成 GitLab REST v4 Webhook 双向状态映射与 11 项单测验证',
            status: 'success',
            durationSec: 42,
            timestamp: '今天 14:20',
          },
          {
            id: 'run-2',
            ticketKey: 'RKZ-101',
            summary: '实现任务弹窗原生子任务列表与右侧可折叠 AI 协同面板',
            status: 'success',
            durationSec: 68,
            timestamp: '今天 11:05',
          },
          {
            id: 'run-3',
            ticketKey: 'RKZ-108',
            summary: '排查 Worktree 分支清理边界条件并补齐回归断言',
            status: 'running',
            durationSec: 19,
            timestamp: '刚刚',
          },
        ],
      },
      {
        id: 'bot-im-bridge',
        spaceId: 'space-ops',
        name: '渠道协同专员',
        role: '企微 / 钉钉 / 微信 / QQ 桥接',
        avatarCode: 'IM',
        status: 'idle',
        runtimeProvider: 'hermes',
        modelName: 'gemini-2.5-flash',
        workingDirectory: '/workspace/rakazo/packages/adapters',
        worktreeMode: 'branch',
        maxConcurrentRuns: 5,
        workingHoursEnabled: false,
        workingHoursRange: '00:00 - 23:59',
        instructions: '自动承接国内 IM 群聊事件，生成结构化任务卡片并在进入“等你审阅”时回推通知。',
        installedSkills: ['skill-im-digest', 'skill-sprint-rollover'],
        runHistory: [
          {
            id: 'run-4',
            ticketKey: 'OPS-203',
            summary: '校验钉钉加签 HMAC-SHA256 与企业微信应用回调签名',
            status: 'success',
            durationSec: 16,
            timestamp: '昨天 19:40',
          },
        ],
      },
    ],
    crews: [
      {
        id: 'crew-delivery',
        spaceId: 'space-core',
        name: '核心交付编队',
        description: '负责从需求分诊、隔离编码到 GitLab 同步与审阅收口的全链路自动化协作。',
        leaderBotId: 'bot-architect',
        memberBotIds: ['bot-architect', 'bot-im-bridge'],
        visibility: 'org',
        sharedTaskDirectory: '/workspace/rakazo/.shared-runs',
        instructions: '由组长统一拆解复杂需求为子任务并分派成员执行，完成后统一汇总产物给空间负责人审阅。',
      },
    ],
    installedSkills: [
      {
        id: 'inst-skill-1',
        spaceId: 'space-core',
        slug: 'skill-gitlab-sync',
        name: 'GitLab Issue / MR 双向同步',
        category: '外部同步',
        description: '封装 GitLab REST v4 与 Webhook 映射逻辑，自动同步任务状态、标签与评论。',
        version: '2.1.0',
        installedAt: '2026-12-10',
      },
      {
        id: 'inst-skill-2',
        spaceId: 'space-core',
        slug: 'skill-worktree-flow',
        name: 'Git Worktree 隔离开发流',
        category: 'Git 与发布',
        description: '为每个并发执行的 Agent 自动分配独立 Git Worktree 分支目录。',
        version: '1.5.2',
        installedAt: '2026-12-10',
      },
      {
        id: 'inst-skill-3',
        spaceId: 'space-ops',
        slug: 'skill-im-digest',
        name: '企微 / 钉钉 / 微信 / QQ 卡片通知',
        category: '团队沟通',
        description: '将任务状态流转与审阅提醒推送到国内 IM 渠道。',
        version: '1.8.0',
        installedAt: '2026-12-11',
      },
    ],
    tickets: [
      {
        id: 'tkt-101',
        key: 'RKZ-101',
        spaceId: 'space-core',
        title: '任务详情弹窗升级：原生子任务、评论线程与右侧 AI 协同栏',
        description:
          '将任务详情弹窗重构为三栏布局：左侧承载描述、可折叠子任务列表与支持回复/解决/表情回应的评论流；中栏管理状态、优先级、等你审阅标记、负责人、关注人、工时与截止日期；右侧支持一键展开内联 AI 对话与产物抽屉。',
        status: 'in_review',
        priority: 'urgent',
        assigneeIds: ['bot-architect'],
        creatorName: '陈宇轩',
        followers: ['陈宇轩', '林思远'],
        reviewPending: true,
        estimateHours: 8,
        dueDate: '2026-12-14',
        sprintName: 'Sprint 14 · 工作台对齐',
        labels: ['前端工作台', '核心体验'],
        gitlabIssueIid: 42,
        updatedAt: '10 分钟前',
        subtasks: [
          { id: 'st-1', title: '支持任务内创建/勾选子任务并实时统计完成率', done: true, assigneeName: '架构研发官', createdAt: '昨天' },
          { id: 'st-2', title: '评论支持线程回复、解决标记与快捷反馈按钮', done: true, assigneeName: '架构研发官', createdAt: '昨天' },
          { id: 'st-3', title: '右侧 AI 协同栏支持 Runtime 切换与分支派生', done: false, assigneeName: '陈宇轩', createdAt: '今天' },
        ],
        comments: [
          {
            id: 'c-1',
            authorName: '架构研发官',
            authorRole: 'agent',
            content: '已完成三栏弹窗布局及评论线程状态流转，已在本地分支 feat/workspace-parity-v2 验证构建通过，等待人工最终审阅。',
            createdAt: '今天 14:15',
            resolved: false,
            reactions: [{ emoji: '👍', users: ['陈宇轩'] }],
          },
          {
            id: 'c-2',
            authorName: '陈宇轩',
            authorRole: 'user',
            parentId: 'c-1',
            content: '收到，右侧 AI 栏收起时请保留一个紧凑的快捷入口按钮，避免频繁开关占空间。',
            createdAt: '今天 14:22',
            resolved: false,
            reactions: [],
          },
        ],
        inlineChat: [
          {
            id: 'ic-1',
            role: 'user',
            authorName: '陈宇轩',
            content: '帮我检查当前弹窗的子任务进度计算和评论解决状态是否同步更新。',
            timestamp: '14:12',
          },
          {
            id: 'ic-2',
            role: 'agent',
            authorName: '架构研发官',
            runtime: 'claude-code',
            durationSec: 4.8,
            content: '已核对完成：子任务勾选通过 PATCH /api/tickets/:id 立即持久化并刷新顶部完成度指标；评论解决状态与表情计数均支持独立原子更新。',
            timestamp: '14:12',
            steps: ['检索 TicketDetailModal 状态流', '校验 subtasks 与 comments 更新端点', '确认双主题边框对比度无 regressions'],
            artifactTitle: 'TicketDetailModal.spec.md',
            artifactContent: '# 验收结果\n- 子任务 CRUD：通过\n- 评论线程与解决状态：通过\n- 右侧 AI 栏折叠与展开：通过',
            rawPayload: { model: 'claude-sonnet-4-5', latencyMs: 4820, tokensIn: 1420, tokensOut: 318 },
          },
        ],
      },
      {
        id: 'tkt-104',
        key: 'RKZ-104',
        spaceId: 'space-core',
        title: 'GitLab REST v4 双向同步引擎与 Webhook 回调验签',
        description:
          '打通 GitLab Issue 与工作台任务的双向同步，支持按项目配置拉取/推送方向、状态标签映射、Secret Token 验签及失败重试记录。',
        status: 'in_progress',
        priority: 'high',
        assigneeIds: ['bot-architect'],
        creatorName: '陈宇轩',
        followers: ['陈宇轩'],
        reviewPending: false,
        estimateHours: 12,
        dueDate: '2026-12-16',
        sprintName: 'Sprint 14 · 工作台对齐',
        labels: ['GitLab', '外部同步'],
        gitlabIssueIid: 45,
        updatedAt: '32 分钟前',
        subtasks: [
          { id: 'st-4', title: '实现 GitLab REST v4 拉取与回写适配器', done: true, assigneeName: '架构研发官', createdAt: '昨天' },
          { id: 'st-5', title: '补齐 X-Gitlab-Token Webhook 签名验证与幂等映射', done: true, assigneeName: '架构研发官', createdAt: '今天' },
          { id: 'st-6', title: '前端设置页支持一键连通性测试与手动触发同步', done: false, assigneeName: '架构研发官', createdAt: '今天' },
        ],
        comments: [
          {
            id: 'c-3',
            authorName: '架构研发官',
            authorRole: 'agent',
            content: '已支持自托管 GitLab 实例地址（如 https://gitlab.company.internal）与 gitlab.com 云端项目 ID。',
            createdAt: '今天 13:40',
            resolved: true,
            reactions: [{ emoji: '🚀', users: ['陈宇轩'] }],
          },
        ],
        inlineChat: [],
      },
      {
        id: 'tkt-107',
        key: 'RKZ-107',
        spaceId: 'space-core',
        title: '市场模块精简版：8 套 Agent 模板与 8 套技能包一键安装到工程',
        description:
          '按照需求控制在 10 个以内，提供研发、测试、运维、协作 8 个精选 Agent 模板和 8 个核心 Skill 技能包，支持预览详情并直接安装到指定空间工程。',
        status: 'done',
        priority: 'medium',
        assigneeIds: ['bot-architect'],
        creatorName: '陈宇轩',
        followers: ['陈宇轩'],
        reviewPending: false,
        estimateHours: 6,
        dueDate: '2026-12-12',
        sprintName: 'Sprint 14 · 工作台对齐',
        labels: ['市场', '技能生态'],
        updatedAt: '2 小时前',
        subtasks: [
          { id: 'st-7', title: '定义 8 套内置 Agent 模板与 8 套 Skill 契约', done: true, assigneeName: '架构研发官', createdAt: '昨天' },
          { id: 'st-8', title: '实现一键安装到空间并同步刷新 Agent / Skill 列表', done: true, assigneeName: '架构研发官', createdAt: '今天' },
        ],
        comments: [],
        inlineChat: [],
      },
      {
        id: 'tkt-203',
        key: 'OPS-203',
        spaceId: 'space-ops',
        title: '企业微信、钉钉、微信与 QQ 四通道消息通知接入',
        description:
          '移除其他非目标平台，聚焦企业微信、钉钉、微信与 QQ 四大国内通讯渠道，支持配置 Webhook / AppID / Secret、在线发送连通性测试消息以及查看回调地址。',
        status: 'in_review',
        priority: 'high',
        assigneeIds: ['bot-im-bridge'],
        creatorName: '陈宇轩',
        followers: ['陈宇轩', '周明月'],
        reviewPending: true,
        estimateHours: 10,
        dueDate: '2026-12-15',
        sprintName: 'Sprint 14 · 工作台对齐',
        labels: ['国内 IM', '外部同步'],
        updatedAt: '48 分钟前',
        subtasks: [
          { id: 'st-9', title: '企业微信群机器人与自建应用通道测试', done: true, assigneeName: '渠道协同专员', createdAt: '昨天' },
          { id: 'st-10', title: '钉钉加签 Webhook 与回调校验', done: true, assigneeName: '渠道协同专员', createdAt: '今天' },
          { id: 'st-11', title: '微信与 QQ 官方机器人凭证配置与回调路由', done: true, assigneeName: '渠道协同专员', createdAt: '今天' },
        ],
        comments: [
          {
            id: 'c-4',
            authorName: '渠道协同专员',
            authorRole: 'agent',
            content: '四个渠道的配置面板与后端真实连通测试接口已就绪，请在设置页填入实际 Webhook 或 AppID 即可发送测试卡片。',
            createdAt: '今天 12:18',
            resolved: false,
            reactions: [],
          },
        ],
        inlineChat: [],
      },
      {
        id: 'tkt-208',
        key: 'OPS-208',
        spaceId: 'space-ops',
        title: '收件箱三标签分流（收件箱 / 稍后 / 已清理）与任务聚合视图',
        description:
          '将同一任务产生的多条通知聚合展示，支持键盘上下导航、一键稍后提醒、清理已读及右侧滑出预览。',
        status: 'todo',
        priority: 'medium',
        assigneeIds: ['bot-im-bridge'],
        creatorName: '陈宇轩',
        followers: ['陈宇轩'],
        reviewPending: false,
        estimateHours: 5,
        dueDate: '2026-12-18',
        sprintName: 'Sprint 15 · 效率增强',
        labels: ['收件箱', '效率'],
        updatedAt: '3 小时前',
        subtasks: [],
        comments: [],
        inlineChat: [],
      },
      {
        id: 'tkt-112',
        key: 'RKZ-112',
        spaceId: 'space-core',
        title: 'Agent 工作目录、Git Worktree 隔离与工作时间窗并发控制',
        description:
          '在 Agent 设置抽屉中配置多 Runtime 覆盖（OpenCode / Codex / Claude Code / Hermes / Pi）、最大并发运行数与工作时间段策略。',
        status: 'in_progress',
        priority: 'high',
        assigneeIds: ['bot-architect'],
        creatorName: '陈宇轩',
        followers: ['陈宇轩'],
        reviewPending: false,
        estimateHours: 7,
        dueDate: '2026-12-17',
        sprintName: 'Sprint 14 · 工作台对齐',
        labels: ['Agent 引擎', '并发调度'],
        updatedAt: '1 小时前',
        subtasks: [
          { id: 'st-12', title: '工作时间窗与最大并发上限拦截器', done: true, assigneeName: '架构研发官', createdAt: '今天' },
          { id: 'st-13', title: 'Agent 3 标签抽屉（设置 / 运行历史 / 任务）', done: true, assigneeName: '架构研发官', createdAt: '今天' },
        ],
        comments: [],
        inlineChat: [],
      },
    ],
    inbox: [
      {
        id: 'inb-1',
        ticketId: 'tkt-101',
        ticketKey: 'RKZ-101',
        spaceId: 'space-core',
        title: '等待你的审阅：任务详情弹窗升级已完成构建验证',
        summary: '架构研发官将任务标记为“等你审阅”，包含 3 项子任务与 1 份验收产物。',
        actorName: '架构研发官',
        kind: 'review',
        importance: 'important',
        read: false,
        tab: 'inbox',
        createdAt: '10 分钟前',
      },
      {
        id: 'inb-2',
        ticketId: 'tkt-203',
        ticketKey: 'OPS-203',
        spaceId: 'space-ops',
        title: '企微 / 钉钉 / 微信 / QQ 接入配置已就绪',
        summary: '渠道协同专员完成了 4 个国内 IM 渠道适配器并请求你确认测试消息。',
        actorName: '渠道协同专员',
        kind: 'review',
        importance: 'important',
        read: false,
        tab: 'inbox',
        createdAt: '48 分钟前',
      },
      {
        id: 'inb-3',
        ticketId: 'tkt-104',
        ticketKey: 'RKZ-104',
        spaceId: 'space-core',
        title: 'GitLab Issue #45 同步状态更新',
        summary: '拉取到最新评论与标签映射，11 项核心单测全部通过。',
        actorName: 'GitLab 双向同步',
        kind: 'gitlab_sync',
        importance: 'other',
        read: true,
        tab: 'inbox',
        createdAt: '1 小时前',
      },
      {
        id: 'inb-4',
        ticketId: 'tkt-208',
        ticketKey: 'OPS-208',
        spaceId: 'space-ops',
        title: '稍后处理：收件箱快捷键与批量归档体验优化',
        summary: '已延后至明日 09:30 再次提醒。',
        actorName: '陈宇轩',
        kind: 'assign',
        importance: 'other',
        read: true,
        tab: 'snoozed',
        snoozedUntil: '明天 09:30',
        createdAt: '昨天 18:10',
      },
      {
        id: 'inb-5',
        ticketId: 'tkt-107',
        ticketKey: 'RKZ-107',
        spaceId: 'space-core',
        title: '市场 8 Agent + 8 Skill 模板上线完成',
        summary: '已确认数量上限与零第三方品牌残留。',
        actorName: '架构研发官',
        kind: 'agent_done',
        importance: 'other',
        read: true,
        tab: 'cleared',
        createdAt: '2 天前',
      },
    ],
    gitlabConnections: [
      {
        id: 'gl-conn-1',
        spaceId: 'space-core',
        name: 'Rakazo 主仓 GitLab 同步',
        baseUrl: 'https://gitlab.com',
        projectId: 'xinghen91/rakazo',
        accessTokenMasked: 'glpat-••••••8f2a',
        syncDirection: 'bidirectional',
        autoCreateTicket: true,
        webhookSecret: 'rkz_gl_wh_9d2a1c4e',
        enabled: true,
        lastSyncAt: '今天 14:10',
        lastSyncStatus: 'ok',
        lastSyncMessage: '已准备好接入实时 GitLab Token 进行双向 Issue 同步',
        syncedCount: 14,
      },
    ],
    imChannels: [
      {
        id: 'im-wecom-1',
        spaceId: 'space-core',
        provider: 'wecom',
        name: '研发核心群 · 企业微信机器人',
        enabled: true,
        webhookUrl: 'https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=YOUR_KEY',
        corpId: 'ww_demo_corp',
        agentId: '1000002',
        secretMasked: '••••••wcom',
        targetBotId: 'bot-architect',
        notifyOnTicketUpdate: true,
        notifyOnReview: true,
        lastTestAt: '未测试',
        lastTestStatus: 'never',
        lastTestMessage: '替换为真实企微 Webhook Key 后即可点击“发送测试消息”',
      },
      {
        id: 'im-dingtalk-1',
        spaceId: 'space-ops',
        provider: 'dingtalk',
        name: '交付值班群 · 钉钉机器人',
        enabled: true,
        webhookUrl: 'https://oapi.dingtalk.com/robot/send?access_token=YOUR_TOKEN',
        secretMasked: 'SEC••••••ding',
        targetBotId: 'bot-im-bridge',
        notifyOnTicketUpdate: true,
        notifyOnReview: true,
        lastTestAt: '未测试',
        lastTestStatus: 'never',
        lastTestMessage: '支持 HMAC-SHA256 加签推送',
      },
    ],
    chatSessions: [
      {
        id: 'chat-main-1',
        title: 'Sprint 14 架构升级与云端发布协同',
        spaceId: 'space-core',
        status: 'active',
        botId: 'bot-architect',
        runtimeProvider: 'claude-code',
        permissionMode: 'auto',
        thinkingLevel: 'medium',
        tokenUsed: 18400,
        tokenBudget: 128000,
        updatedAt: '刚刚',
        messages: [
          {
            id: 'msg-1',
            role: 'user',
            authorName: '陈宇轩',
            content: '请核对本次 feat/workspace-parity-v2 分支里市场模块和外部平台同步是否严格满足边界要求。',
            timestamp: '14:05',
          },
          {
            id: 'msg-2',
            role: 'agent',
            authorName: '架构研发官',
            runtime: 'claude-code',
            durationSec: 3.4,
            content:
              '已全部复核通过：\n1. 市场模块内置 8 个精选 Agent 模板与 8 个核心 Skill 技能包（均 ≤ 10），均支持一键添加到当前工程空间。\n2. 外部平台同步仅保留 GitLab REST v4 双向同步，以及企业微信、钉钉、微信、QQ 四个通讯渠道接入，未引入其他冗余平台。\n3. 全部代码、样式、契约和界面文案均已做品牌清洗，保持 Rakazo 独立品牌。',
            timestamp: '14:05',
            steps: [
              '扫描 MARKETPLACE_AGENTS (8) 与 MARKETPLACE_SKILLS (8)',
              '检查 GitLab 同步引擎与 4 通道 IM 适配器',
              '运行 11 项纯函数单测并校验零品牌泄漏',
            ],
            artifactTitle: 'parity-verification-report.md',
            artifactContent:
              '# Rakazo Parity 核对报告\n\n| 模块 | 规格要求 | 当前实现 | 状态 |\n| --- | --- | --- | --- |\n| 市场 Agent | ≤ 10 个且可安装 | 8 个模板，支持一键安装 | 通过 |\n| 市场 Skill | ≤ 10 个且可安装 | 8 个技能包，支持一键安装 | 通过 |\n| 外部同步 | 仅 GitLab + 企微/钉钉/微信/QQ | GitLab v4 双向 + 4 IM 通道 | 通过 |\n| 品牌独立性 | 无第三方品牌/Logo | 全量静态校验 0 残留 | 通过 |',
            rawPayload: {
              sessionId: 'chat-main-1',
              runtime: 'claude-code',
              model: 'claude-sonnet-4-5',
              usage: { promptTokens: 1240, completionTokens: 392 },
            },
          },
        ],
      },
      {
        id: 'chat-ops-2',
        title: '企微与钉钉群聊消息转任务调试',
        spaceId: 'space-ops',
        status: 'active',
        botId: 'bot-im-bridge',
        runtimeProvider: 'hermes',
        permissionMode: 'default',
        thinkingLevel: 'low',
        tokenUsed: 6200,
        tokenBudget: 128000,
        updatedAt: '35 分钟前',
        messages: [
          {
            id: 'msg-3',
            role: 'user',
            authorName: '陈宇轩',
            content: '如果企业微信群里有人 @机器人 汇报线上缺陷，应该怎么映射成工作台任务？',
            timestamp: '13:30',
          },
          {
            id: 'msg-4',
            role: 'agent',
            authorName: '渠道协同专员',
            runtime: 'hermes',
            durationSec: 2.1,
            content:
              '回调接口 /api/webhooks/im/wecom 会解析发信人、群聊 ID 与消息正文，自动在关联空间创建高优先级任务，同时把任务编号和直达链接回复到原群聊中。',
            timestamp: '13:30',
            steps: ['解析企微 XML/JSON 回调结构', '匹配空间默认分诊策略', '生成任务并构造 Markdown 回复卡片'],
            rawPayload: {
              sessionId: 'chat-ops-2',
              runtime: 'hermes',
              channel: 'wecom',
            },
          },
        ],
      },
    ],
    gitDelivery: {
      branch: 'feat/workspace-parity-v2',
      commit: '1105576',
      repoUrl: 'https://github.com/xinghen91/rakazo',
      patchAvailable,
      patchSizeKb,
    },
  };
}
