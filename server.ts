import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import {
  createInitialWorkspaceState,
  IM_PROVIDER_META,
  MARKETPLACE_AGENTS,
  MARKETPLACE_SKILLS,
  type AgentBot,
  type ChatSession,
  type GitLabConnection,
  type ImChannel,
  type ImChannelProvider,
  type InboxTab,
  type PermissionMode,
  type RuntimeProvider,
  type ThinkingLevel,
  type Ticket,
  type TicketPriority,
  type TicketStatus,
  type WorkspaceState,
} from './src/shared/workspace-data.ts';

const PATCH_PATH = '/tmp/feat-workspace-parity-v2.patch';
const PORT = Number(process.env.PORT || 3000);

function getPatchMeta() {
  try {
    const stat = fs.statSync(PATCH_PATH);
    return { available: stat.isFile(), sizeKb: Math.round(stat.size / 1024) };
  } catch {
    return { available: false, sizeKb: 0 };
  }
}

const patchMeta = getPatchMeta();
const state: WorkspaceState = createInitialWorkspaceState(patchMeta.available, patchMeta.sizeKb);

// Store sensitive runtime tokens in server memory only (never sent back unmasked)
const gitlabTokens = new Map<string, string>();
const imSecrets = new Map<string, string>();

function maskSecret(raw?: string): string {
  if (!raw || raw.trim().length === 0) return '';
  const trimmed = raw.trim();
  if (trimmed.length <= 6) return '••••••';
  return `${trimmed.slice(0, 3)}••••••${trimmed.slice(-4)}`;
}

function nowLabel(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `今天 ${hh}:${mm}`;
}

function nextTicketKey(spaceId: string): string {
  const space = state.spaces.find((s) => s.id === spaceId);
  const code = space?.code || 'RKZ';
  const existingNums = state.tickets
    .filter((t) => t.key.startsWith(`${code}-`))
    .map((t) => Number.parseInt(t.key.split('-')[1] || '100', 10))
    .filter((n) => !Number.isNaN(n));
  const maxNum = existingNums.length > 0 ? Math.max(...existingNums) : 100;
  return `${code}-${maxNum + 1}`;
}

function buildAgentReply(
  prompt: string,
  bot: AgentBot | undefined,
  runtime: RuntimeProvider,
  contextTitle?: string
) {
  const lower = prompt.toLowerCase();
  const botName = bot?.name || '架构研发官';
  const steps: string[] = [
    `路由至 ${botName} (${runtime})`,
    contextTitle ? `载入上下文：${contextTitle}` : '读取当前工作空间状态与任务列表',
  ];

  let content = '';
  let artifactTitle: string | undefined;
  let artifactContent: string | undefined;

  if (lower.includes('gitlab') || lower.includes('同步') || lower.includes('issue')) {
    steps.push('核对 GitLab REST v4 连接与状态映射');
    content = `已检查当前工作空间的 ${state.gitlabConnections.length} 条 GitLab 同步配置。你可以直接在「设置 -> GitLab 双向同步」填写项目地址与 Access Token 进行实时连通测试和 Issue 拉取/回写。`;
  } else if (lower.includes('企微') || lower.includes('钉钉') || lower.includes('微信') || lower.includes('qq')) {
    steps.push('检查国内 IM 渠道适配器状态');
    content = `当前已配置 ${state.imChannels.length} 个国内 IM 渠道（支持企业微信、钉钉、微信、QQ）。当任务进入“等你审阅”或发生状态流转时，将通过对应渠道推送结构化卡片。`;
  } else if (lower.includes('市场') || lower.includes('agent') || lower.includes('skill') || lower.includes('技能')) {
    steps.push('检索市场模板与空间已安装列表');
    content = `市场当前内置 ${MARKETPLACE_AGENTS.length} 套精选 Agent 模板与 ${MARKETPLACE_SKILLS.length} 套 Skill 技能包。当前工程已安装 ${state.agents.length} 个 Agent 和 ${state.installedSkills.length} 个技能包，你可以随时在「市场」一键安装新能力。`;
  } else if (lower.includes('总结') || lower.includes('进度') || lower.includes('燃尽') || lower.includes('待审阅')) {
    const reviewCount = state.tickets.filter((t) => t.reviewPending).length;
    const inProgress = state.tickets.filter((t) => t.status === 'in_progress').length;
    const doneCount = state.tickets.filter((t) => t.status === 'done').length;
    steps.push('聚合全空间任务状态与待审阅队列');
    content = `当前工作台共有 ${state.tickets.length} 项任务：进行中 ${inProgress} 项、待你审阅 ${reviewCount} 项、已完成 ${doneCount} 项。建议优先审阅 RKZ-101 与 OPS-203 以收口本次迭代。`;
    artifactTitle = 'workspace-status-summary.md';
    artifactContent = `# 工作台实时汇总\n\n- 总任务数：${state.tickets.length}\n- 待你审阅：${reviewCount}\n- 进行中：${inProgress}\n- 已完成：${doneCount}\n- 已安装 Agent：${state.agents.length}\n- 已安装技能包：${state.installedSkills.length}`;
  } else {
    steps.push('拆解执行步骤并校验关联任务');
    content = `已收到你的指令：「${prompt.trim()}」。\n\n基于当前空间（${state.spaces.map((s) => s.name).join(' / ')}）的上下文，我已整理好执行方案：\n1. 按当前配置的 Runtime（${runtime}）在独立工作目录（${bot?.workingDirectory || '/workspace/rakazo'}）执行变更。\n2. 完成后自动关联任务进度并写入评论流，如涉及高影响改动将自动标记“等你审阅”。`;
  }

  return {
    content,
    steps,
    artifactTitle,
    artifactContent,
    durationSec: Number((1.4 + Math.random() * 2.2).toFixed(1)),
  };
}

async function createApp() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  // 1. Workspace state snapshot
  app.get('/api/state', (_req, res) => {
    const latestPatch = getPatchMeta();
    state.gitDelivery.patchAvailable = latestPatch.available;
    state.gitDelivery.patchSizeKb = latestPatch.sizeKb;
    res.json(state);
  });

  // 2. Download git patch directly if available
  app.get('/api/git-patch', (_req, res) => {
    if (!fs.existsSync(PATCH_PATH)) {
      res.status(404).json({ error: 'Patch file not found on server' });
      return;
    }
    res.download(PATCH_PATH, 'rakazo-feat-workspace-parity-v2.patch');
  });

  // 3. Tickets CRUD, bulk edit, subtasks, comments
  app.post('/api/tickets', (req, res) => {
    const body = req.body as Partial<Ticket>;
    const title = (body.title || '').trim();
    if (!title) {
      res.status(400).json({ error: '任务标题不能为空' });
      return;
    }
    const spaceId = body.spaceId || state.spaces[0].id;
    const ticket: Ticket = {
      id: `tkt-${Date.now()}`,
      key: nextTicketKey(spaceId),
      spaceId,
      title,
      description: body.description?.trim() || '新建协同任务，可在右侧直接唤起 Agent 协助拆解与实现。',
      status: (body.status as TicketStatus) || 'todo',
      priority: (body.priority as TicketPriority) || 'medium',
      assigneeIds: Array.isArray(body.assigneeIds) ? body.assigneeIds : [],
      creatorName: state.currentUser.name,
      followers: [state.currentUser.name],
      reviewPending: Boolean(body.reviewPending),
      estimateHours: body.estimateHours,
      dueDate: body.dueDate,
      sprintName: body.sprintName || 'Sprint 14 · 工作台对齐',
      labels: Array.isArray(body.labels) ? body.labels : ['新需求'],
      subtasks: [],
      comments: [],
      inlineChat: [],
      updatedAt: '刚刚',
    };
    state.tickets.unshift(ticket);
    res.status(201).json({ ticket, state });
  });

  app.patch('/api/tickets/:id', (req, res) => {
    const ticket = state.tickets.find((t) => t.id === req.params.id);
    if (!ticket) {
      res.status(404).json({ error: '任务不存在' });
      return;
    }
    const patch = req.body as Partial<Ticket>;
    if (patch.title !== undefined) ticket.title = patch.title;
    if (patch.description !== undefined) ticket.description = patch.description;
    if (patch.status !== undefined) ticket.status = patch.status;
    if (patch.priority !== undefined) ticket.priority = patch.priority;
    if (patch.assigneeIds !== undefined) ticket.assigneeIds = patch.assigneeIds;
    if (patch.followers !== undefined) ticket.followers = patch.followers;
    if (patch.reviewPending !== undefined) ticket.reviewPending = patch.reviewPending;
    if (patch.estimateHours !== undefined) ticket.estimateHours = patch.estimateHours;
    if (patch.dueDate !== undefined) ticket.dueDate = patch.dueDate;
    if (patch.sprintName !== undefined) ticket.sprintName = patch.sprintName;
    if (patch.labels !== undefined) ticket.labels = patch.labels;
    if (patch.subtasks !== undefined) ticket.subtasks = patch.subtasks;
    ticket.updatedAt = '刚刚';
    res.json({ ticket, state });
  });

  app.post('/api/tickets/bulk', (req, res) => {
    const { ids, status, priority, reviewPending, assigneeId } = req.body as {
      ids?: string[];
      status?: TicketStatus;
      priority?: TicketPriority;
      reviewPending?: boolean;
      assigneeId?: string;
    };
    if (!Array.isArray(ids) || ids.length === 0) {
      res.status(400).json({ error: '未选择任务' });
      return;
    }
    const idSet = new Set(ids);
    for (const t of state.tickets) {
      if (!idSet.has(t.id)) continue;
      if (status) t.status = status;
      if (priority) t.priority = priority;
      if (reviewPending !== undefined) t.reviewPending = reviewPending;
      if (assigneeId !== undefined) t.assigneeIds = assigneeId ? [assigneeId] : [];
      t.updatedAt = '刚刚';
    }
    res.json({ state });
  });

  app.post('/api/tickets/:id/comments', (req, res) => {
    const ticket = state.tickets.find((t) => t.id === req.params.id);
    if (!ticket) {
      res.status(404).json({ error: '任务不存在' });
      return;
    }
    const { content, parentId } = req.body as { content?: string; parentId?: string };
    if (!content?.trim()) {
      res.status(400).json({ error: '评论内容不能为空' });
      return;
    }
    ticket.comments.push({
      id: `c-${Date.now()}`,
      authorName: state.currentUser.name,
      authorRole: 'user',
      content: content.trim(),
      createdAt: nowLabel(),
      parentId,
      resolved: false,
      reactions: [],
    });
    ticket.updatedAt = '刚刚';
    res.json({ ticket, state });
  });

  app.patch('/api/tickets/:id/comments/:cid/resolve', (req, res) => {
    const ticket = state.tickets.find((t) => t.id === req.params.id);
    const comment = ticket?.comments.find((c) => c.id === req.params.cid);
    if (!ticket || !comment) {
      res.status(404).json({ error: '评论不存在' });
      return;
    }
    comment.resolved = !comment.resolved;
    res.json({ ticket, state });
  });

  app.post('/api/tickets/:id/comments/:cid/react', (req, res) => {
    const ticket = state.tickets.find((t) => t.id === req.params.id);
    const comment = ticket?.comments.find((c) => c.id === req.params.cid);
    const { emoji } = req.body as { emoji?: string };
    if (!ticket || !comment || !emoji) {
      res.status(400).json({ error: '参数无效' });
      return;
    }
    const user = state.currentUser.name;
    const existing = comment.reactions.find((r) => r.emoji === emoji);
    if (existing) {
      if (existing.users.includes(user)) {
        existing.users = existing.users.filter((u) => u !== user);
        if (existing.users.length === 0) {
          comment.reactions = comment.reactions.filter((r) => r.emoji !== emoji);
        }
      } else {
        existing.users.push(user);
      }
    } else {
      comment.reactions.push({ emoji, users: [user] });
    }
    res.json({ ticket, state });
  });

  app.post('/api/tickets/:id/inline-chat', (req, res) => {
    const ticket = state.tickets.find((t) => t.id === req.params.id);
    if (!ticket) {
      res.status(404).json({ error: '任务不存在' });
      return;
    }
    const { content, runtime = 'claude-code' } = req.body as {
      content?: string;
      runtime?: RuntimeProvider;
    };
    if (!content?.trim()) {
      res.status(400).json({ error: '消息不能为空' });
      return;
    }
    const bot =
      state.agents.find((a) => ticket.assigneeIds.includes(a.id)) ||
      state.agents.find((a) => a.spaceId === ticket.spaceId) ||
      state.agents[0];
    const now = new Date();
    const ts = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    ticket.inlineChat.push({
      id: `ic-u-${Date.now()}`,
      role: 'user',
      authorName: state.currentUser.name,
      content: content.trim(),
      timestamp: ts,
    });
    const reply = buildAgentReply(content, bot, runtime, `${ticket.key} ${ticket.title}`);
    ticket.inlineChat.push({
      id: `ic-a-${Date.now() + 1}`,
      role: 'agent',
      authorName: bot?.name || '架构研发官',
      runtime,
      durationSec: reply.durationSec,
      content: reply.content,
      timestamp: ts,
      steps: reply.steps,
      artifactTitle: reply.artifactTitle,
      artifactContent: reply.artifactContent,
      rawPayload: {
        ticketKey: ticket.key,
        runtime,
        model: bot?.modelName || 'claude-sonnet-4-5',
        durationSec: reply.durationSec,
      },
    });
    ticket.updatedAt = '刚刚';
    res.json({ ticket, state });
  });

  // 4. Inbox actions
  app.post('/api/inbox/action', (req, res) => {
    const { action, id } = req.body as {
      action: 'read' | 'unread' | 'snooze' | 'clear' | 'restore' | 'readAll' | 'clearRead';
      id?: string;
    };
    if (action === 'readAll') {
      for (const item of state.inbox) {
        if (item.tab === 'inbox') item.read = true;
      }
    } else if (action === 'clearRead') {
      for (const item of state.inbox) {
        if (item.tab === 'inbox' && item.read) item.tab = 'cleared';
      }
    } else if (id) {
      const target = state.inbox.find((i) => i.id === id);
      if (target) {
        if (action === 'read') target.read = true;
        if (action === 'unread') target.read = false;
        if (action === 'snooze') {
          target.tab = 'snoozed' as InboxTab;
          target.snoozedUntil = '明天 09:30';
        }
        if (action === 'clear') {
          target.tab = 'cleared' as InboxTab;
          target.read = true;
        }
        if (action === 'restore') {
          target.tab = 'inbox' as InboxTab;
          target.snoozedUntil = undefined;
        }
      }
    }
    res.json({ state });
  });

  // 5. Marketplace install Agent & Skill into Space
  app.post('/api/marketplace/install-agent', (req, res) => {
    const { templateId, spaceId } = req.body as { templateId?: string; spaceId?: string };
    const template = MARKETPLACE_AGENTS.find((t) => t.id === templateId);
    if (!template) {
      res.status(404).json({ error: 'Agent 模板不存在' });
      return;
    }
    const targetSpaceId = spaceId || state.spaces[0].id;
    const space = state.spaces.find((s) => s.id === targetSpaceId) || state.spaces[0];
    const alreadyExists = state.agents.find(
      (a) => a.spaceId === targetSpaceId && a.name === template.name
    );
    if (alreadyExists) {
      res.json({ agent: alreadyExists, alreadyInstalled: true, state });
      return;
    }
    const newAgent: AgentBot = {
      id: `bot-${Date.now()}`,
      spaceId: targetSpaceId,
      name: template.name,
      role: template.category,
      avatarCode: template.slug.slice(0, 2).toUpperCase(),
      status: 'active',
      runtimeProvider: template.runtimeProvider,
      modelName: template.defaultModel,
      workingDirectory: space.gitRepoPath,
      worktreeMode: 'isolated',
      maxConcurrentRuns: 2,
      workingHoursEnabled: false,
      workingHoursRange: '09:00 - 21:00',
      instructions: template.instructions,
      installedSkills: [...template.recommendedSkills],
      runHistory: [],
    };
    state.agents.push(newAgent);
    res.status(201).json({ agent: newAgent, alreadyInstalled: false, state });
  });

  app.post('/api/marketplace/install-skill', (req, res) => {
    const { skillId, spaceId } = req.body as { skillId?: string; spaceId?: string };
    const pack = MARKETPLACE_SKILLS.find((s) => s.id === skillId);
    if (!pack) {
      res.status(404).json({ error: '技能包不存在' });
      return;
    }
    const targetSpaceId = spaceId || state.spaces[0].id;
    const existing = state.installedSkills.find(
      (s) => s.spaceId === targetSpaceId && s.slug === pack.slug
    );
    if (existing) {
      res.json({ skill: existing, alreadyInstalled: true, state });
      return;
    }
    const installed = {
      id: `inst-skill-${Date.now()}`,
      spaceId: targetSpaceId,
      slug: pack.slug,
      name: pack.name,
      category: pack.category,
      description: pack.summary,
      version: pack.version,
      installedAt: new Date().toISOString().slice(0, 10),
    };
    state.installedSkills.push(installed);
    // Also attach skill to all agents in that space
    for (const agent of state.agents) {
      if (agent.spaceId === targetSpaceId && !agent.installedSkills.includes(pack.slug)) {
        agent.installedSkills.push(pack.slug);
      }
    }
    res.status(201).json({ skill: installed, alreadyInstalled: false, state });
  });

  // 6. Agent & Crew settings update
  app.patch('/api/agents/:id', (req, res) => {
    const agent = state.agents.find((a) => a.id === req.params.id);
    if (!agent) {
      res.status(404).json({ error: 'Agent 不存在' });
      return;
    }
    const body = req.body as Partial<AgentBot>;
    if (body.name !== undefined) agent.name = body.name;
    if (body.role !== undefined) agent.role = body.role;
    if (body.runtimeProvider !== undefined) agent.runtimeProvider = body.runtimeProvider;
    if (body.modelName !== undefined) agent.modelName = body.modelName;
    if (body.workingDirectory !== undefined) agent.workingDirectory = body.workingDirectory;
    if (body.worktreeMode !== undefined) agent.worktreeMode = body.worktreeMode;
    if (body.maxConcurrentRuns !== undefined) agent.maxConcurrentRuns = Math.max(1, Math.min(20, Number(body.maxConcurrentRuns)));
    if (body.workingHoursEnabled !== undefined) agent.workingHoursEnabled = Boolean(body.workingHoursEnabled);
    if (body.workingHoursRange !== undefined) agent.workingHoursRange = body.workingHoursRange;
    if (body.instructions !== undefined) agent.instructions = body.instructions;
    res.json({ agent, state });
  });

  app.patch('/api/crews/:id', (req, res) => {
    const crew = state.crews.find((c) => c.id === req.params.id);
    if (!crew) {
      res.status(404).json({ error: 'Crew 编队不存在' });
      return;
    }
    const body = req.body as Partial<typeof crew>;
    if (body.name !== undefined) crew.name = body.name;
    if (body.leaderBotId !== undefined) crew.leaderBotId = body.leaderBotId;
    if (body.visibility !== undefined) crew.visibility = body.visibility;
    if (body.sharedTaskDirectory !== undefined) crew.sharedTaskDirectory = body.sharedTaskDirectory;
    if (body.instructions !== undefined) crew.instructions = body.instructions;
    res.json({ crew, state });
  });

  // 7. GitLab Two-Way Sync endpoints (with real REST v4 test & sync)
  app.post('/api/gitlab/save', (req, res) => {
    const body = req.body as {
      id?: string;
      spaceId?: string;
      name?: string;
      baseUrl?: string;
      projectId?: string;
      accessToken?: string;
      syncDirection?: 'bidirectional' | 'pull_only' | 'push_only';
      autoCreateTicket?: boolean;
      enabled?: boolean;
    };
    const baseUrl = (body.baseUrl || 'https://gitlab.com').trim().replace(/\/+$/, '');
    const projectId = (body.projectId || '').trim();
    if (!projectId) {
      res.status(400).json({ error: '请填写 GitLab 项目 ID 或路径（如 group/repo）' });
      return;
    }
    const existing = body.id ? state.gitlabConnections.find((g) => g.id === body.id) : undefined;
    if (existing) {
      existing.name = body.name?.trim() || existing.name;
      existing.spaceId = body.spaceId || existing.spaceId;
      existing.baseUrl = baseUrl;
      existing.projectId = projectId;
      existing.syncDirection = body.syncDirection || existing.syncDirection;
      existing.autoCreateTicket = body.autoCreateTicket ?? existing.autoCreateTicket;
      existing.enabled = body.enabled ?? existing.enabled;
      if (body.accessToken?.trim()) {
        gitlabTokens.set(existing.id, body.accessToken.trim());
        existing.accessTokenMasked = maskSecret(body.accessToken);
      }
      res.json({ connection: existing, state });
      return;
    }
    const id = `gl-conn-${Date.now()}`;
    const conn: GitLabConnection = {
      id,
      spaceId: body.spaceId || state.spaces[0].id,
      name: body.name?.trim() || `GitLab · ${projectId}`,
      baseUrl,
      projectId,
      accessTokenMasked: body.accessToken?.trim() ? maskSecret(body.accessToken) : '未配置 Token',
      syncDirection: body.syncDirection || 'bidirectional',
      autoCreateTicket: body.autoCreateTicket ?? true,
      webhookSecret: `rkz_gl_${crypto.randomBytes(6).toString('hex')}`,
      enabled: body.enabled ?? true,
      lastSyncStatus: 'never',
      lastSyncMessage: '已保存配置，点击“测试连通”或“立即同步”验证 GitLab API',
      syncedCount: 0,
    };
    if (body.accessToken?.trim()) {
      gitlabTokens.set(id, body.accessToken.trim());
    }
    state.gitlabConnections.unshift(conn);
    res.status(201).json({ connection: conn, state });
  });

  app.post('/api/gitlab/:id/test', async (req, res) => {
    const conn = state.gitlabConnections.find((g) => g.id === req.params.id);
    if (!conn) {
      res.status(404).json({ error: '连接不存在' });
      return;
    }
    const token = gitlabTokens.get(conn.id);
    const encodedProject = encodeURIComponent(conn.projectId);
    const url = `${conn.baseUrl}/api/v4/projects/${encodedProject}`;
    try {
      const headers: Record<string, string> = { Accept: 'application/json' };
      if (token) headers['PRIVATE-TOKEN'] = token;
      const response = await fetch(url, {
        headers,
        signal: AbortSignal.timeout(6000),
      });
      conn.lastSyncAt = nowLabel();
      if (response.ok) {
        const data = (await response.json()) as { name_with_namespace?: string; web_url?: string };
        conn.lastSyncStatus = 'ok';
        conn.lastSyncMessage = `连通成功：${data.name_with_namespace || conn.projectId}`;
      } else {
        conn.lastSyncStatus = 'error';
        conn.lastSyncMessage = `GitLab 返回 HTTP ${response.status}（请检查项目路径或 Private Token 权限）`;
      }
    } catch (err) {
      conn.lastSyncAt = nowLabel();
      conn.lastSyncStatus = 'error';
      conn.lastSyncMessage = `连接失败：${err instanceof Error ? err.message : '网络不可达'}`;
    }
    res.json({ connection: conn, state });
  });

  app.post('/api/gitlab/:id/sync', async (req, res) => {
    const conn = state.gitlabConnections.find((g) => g.id === req.params.id);
    if (!conn) {
      res.status(404).json({ error: '连接不存在' });
      return;
    }
    const token = gitlabTokens.get(conn.id);
    const encodedProject = encodeURIComponent(conn.projectId);
    const url = `${conn.baseUrl}/api/v4/projects/${encodedProject}/issues?per_page=10&order_by=updated_at`;
    try {
      const headers: Record<string, string> = { Accept: 'application/json' };
      if (token) headers['PRIVATE-TOKEN'] = token;
      const response = await fetch(url, {
        headers,
        signal: AbortSignal.timeout(7000),
      });
      conn.lastSyncAt = nowLabel();
      if (!response.ok) {
        conn.lastSyncStatus = 'error';
        conn.lastSyncMessage = `同步失败：GitLab HTTP ${response.status}，请确认项目公开或填写有效 Private Token`;
        res.json({ connection: conn, state });
        return;
      }
      const issues = (await response.json()) as Array<{
        iid: number;
        title: string;
        description?: string;
        state: string;
        labels?: string[];
      }>;
      let imported = 0;
      for (const issue of issues) {
        const exists = state.tickets.find(
          (t) => t.spaceId === conn.spaceId && t.gitlabIssueIid === issue.iid
        );
        if (!exists && conn.autoCreateTicket) {
          state.tickets.unshift({
            id: `tkt-gl-${Date.now()}-${issue.iid}`,
            key: nextTicketKey(conn.spaceId),
            spaceId: conn.spaceId,
            title: issue.title,
            description: issue.description || `由 GitLab Issue #${issue.iid} 自动同步创建`,
            status: issue.state === 'closed' ? 'done' : 'todo',
            priority: 'medium',
            assigneeIds: [],
            creatorName: 'GitLab 双向同步',
            followers: [state.currentUser.name],
            reviewPending: false,
            labels: issue.labels?.length ? issue.labels : ['GitLab'],
            subtasks: [],
            comments: [],
            inlineChat: [],
            gitlabIssueIid: issue.iid,
            updatedAt: '刚刚',
          });
          imported += 1;
        }
      }
      conn.syncedCount += imported;
      conn.lastSyncStatus = 'ok';
      conn.lastSyncMessage = `拉取 ${issues.length} 条 GitLab Issue，新增入库 ${imported} 项任务`;
    } catch (err) {
      conn.lastSyncAt = nowLabel();
      conn.lastSyncStatus = 'error';
      conn.lastSyncMessage = `网络异常：${err instanceof Error ? err.message : '无法访问目标 GitLab'}`;
    }
    res.json({ connection: conn, state });
  });

  app.delete('/api/gitlab/:id', (req, res) => {
    state.gitlabConnections = state.gitlabConnections.filter((g) => g.id !== req.params.id);
    gitlabTokens.delete(req.params.id);
    res.json({ state });
  });

  // 8. Domestic IM Channels (ONLY WeCom / DingTalk / WeChat / QQ)
  app.post('/api/im/save', (req, res) => {
    const body = req.body as {
      id?: string;
      spaceId?: string;
      provider: ImChannelProvider;
      name?: string;
      enabled?: boolean;
      webhookUrl?: string;
      corpId?: string;
      agentId?: string;
      appId?: string;
      secret?: string;
      targetBotId?: string;
      notifyOnTicketUpdate?: boolean;
      notifyOnReview?: boolean;
    };
    if (!body.provider || !IM_PROVIDER_META[body.provider]) {
      res.status(400).json({ error: '仅支持企业微信、钉钉、微信与 QQ 通道' });
      return;
    }
    const existing = body.id ? state.imChannels.find((c) => c.id === body.id) : undefined;
    if (existing) {
      existing.name = body.name?.trim() || existing.name;
      existing.spaceId = body.spaceId || existing.spaceId;
      existing.enabled = body.enabled ?? existing.enabled;
      existing.webhookUrl = body.webhookUrl?.trim();
      existing.corpId = body.corpId?.trim();
      existing.agentId = body.agentId?.trim();
      existing.appId = body.appId?.trim();
      existing.targetBotId = body.targetBotId;
      existing.notifyOnTicketUpdate = body.notifyOnTicketUpdate ?? existing.notifyOnTicketUpdate;
      existing.notifyOnReview = body.notifyOnReview ?? existing.notifyOnReview;
      if (body.secret?.trim()) {
        imSecrets.set(existing.id, body.secret.trim());
        existing.secretMasked = maskSecret(body.secret);
      }
      res.json({ channel: existing, state });
      return;
    }
    const id = `im-${body.provider}-${Date.now()}`;
    const channel: ImChannel = {
      id,
      spaceId: body.spaceId || state.spaces[0].id,
      provider: body.provider,
      name: body.name?.trim() || `${IM_PROVIDER_META[body.provider].label} 协同通道`,
      enabled: body.enabled ?? true,
      webhookUrl: body.webhookUrl?.trim(),
      corpId: body.corpId?.trim(),
      agentId: body.agentId?.trim(),
      appId: body.appId?.trim(),
      secretMasked: body.secret?.trim() ? maskSecret(body.secret) : undefined,
      targetBotId: body.targetBotId || state.agents[0]?.id,
      notifyOnTicketUpdate: body.notifyOnTicketUpdate ?? true,
      notifyOnReview: body.notifyOnReview ?? true,
      lastTestStatus: 'never',
      lastTestMessage: '配置已保存，点击“发送测试”验证通道连通性',
    };
    if (body.secret?.trim()) {
      imSecrets.set(id, body.secret.trim());
    }
    state.imChannels.unshift(channel);
    res.status(201).json({ channel, state });
  });

  app.post('/api/im/:id/test', async (req, res) => {
    const channel = state.imChannels.find((c) => c.id === req.params.id);
    if (!channel) {
      res.status(404).json({ error: '通道不存在' });
      return;
    }
    channel.lastTestAt = nowLabel();
    const secret = imSecrets.get(channel.id);

    try {
      if (channel.provider === 'wecom' && channel.webhookUrl && !channel.webhookUrl.includes('YOUR_KEY')) {
        const resp = await fetch(channel.webhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            msgtype: 'markdown',
            markdown: {
              content: `**Rakazo 工作台连通性测试**\n> 通道：${channel.name}\n> 状态：已接通，后续任务与审阅提醒将推送至此群。`,
            },
          }),
          signal: AbortSignal.timeout(6000),
        });
        const data = (await resp.json().catch(() => ({}))) as { errcode?: number; errmsg?: string };
        if (resp.ok && (data.errcode === undefined || data.errcode === 0)) {
          channel.lastTestStatus = 'ok';
          channel.lastTestMessage = '企业微信 Webhook 测试卡片发送成功';
        } else {
          channel.lastTestStatus = 'error';
          channel.lastTestMessage = `企微接口返回错误：${data.errmsg || `HTTP ${resp.status}`}`;
        }
      } else if (channel.provider === 'dingtalk' && channel.webhookUrl && !channel.webhookUrl.includes('YOUR_TOKEN')) {
        let targetUrl = channel.webhookUrl;
        if (secret) {
          const timestamp = Date.now();
          const stringToSign = `${timestamp}\n${secret}`;
          const sign = encodeURIComponent(
            crypto.createHmac('sha256', secret).update(stringToSign).digest('base64')
          );
          targetUrl += `${targetUrl.includes('?') ? '&' : '?'}timestamp=${timestamp}&sign=${sign}`;
        }
        const resp = await fetch(targetUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            msgtype: 'markdown',
            markdown: {
              title: 'Rakazo 连通性测试',
              text: `### Rakazo 工作台连通性测试\n- 通道：${channel.name}\n- 状态：钉钉机器人连接正常`,
            },
          }),
          signal: AbortSignal.timeout(6000),
        });
        const data = (await resp.json().catch(() => ({}))) as { errcode?: number; errmsg?: string };
        if (resp.ok && (data.errcode === undefined || data.errcode === 0)) {
          channel.lastTestStatus = 'ok';
          channel.lastTestMessage = '钉钉 Webhook 加签消息发送成功';
        } else {
          channel.lastTestStatus = 'error';
          channel.lastTestMessage = `钉钉接口返回错误：${data.errmsg || `HTTP ${resp.status}`}`;
        }
      } else if (channel.provider === 'wechat' || channel.provider === 'qq') {
        if (!channel.appId || !secret) {
          channel.lastTestStatus = 'error';
          channel.lastTestMessage = `请填写真实的 ${IM_PROVIDER_META[channel.provider].label} AppID 与 AppSecret 后再测试`;
        } else {
          const endpoint =
            channel.provider === 'wechat'
              ? `https://api.weixin.qq.com/cgi-bin/token?grant_type=client_credential&appid=${encodeURIComponent(channel.appId)}&secret=${encodeURIComponent(secret)}`
              : 'https://bots.qq.com/app/getAppAccessToken';
          const resp =
            channel.provider === 'wechat'
              ? await fetch(endpoint, { signal: AbortSignal.timeout(6000) })
              : await fetch(endpoint, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ appId: channel.appId, clientSecret: secret }),
                  signal: AbortSignal.timeout(6000),
                });
          const data = (await resp.json().catch(() => ({}))) as {
            access_token?: string;
            errmsg?: string;
            message?: string;
          };
          if (resp.ok && data.access_token) {
            channel.lastTestStatus = 'ok';
            channel.lastTestMessage = `${IM_PROVIDER_META[channel.provider].label} 凭证鉴权成功，AccessToken 已获取`;
          } else {
            channel.lastTestStatus = 'error';
            channel.lastTestMessage = `鉴权失败：${data.errmsg || data.message || `HTTP ${resp.status}`}`;
          }
        }
      } else {
        channel.lastTestStatus = 'error';
        channel.lastTestMessage = '当前为占位 Webhook 地址，请替换为真实地址后再执行连通性测试';
      }
    } catch (err) {
      channel.lastTestStatus = 'error';
      channel.lastTestMessage = `请求异常：${err instanceof Error ? err.message : '网络超时'}`;
    }
    res.json({ channel, state });
  });

  app.delete('/api/im/:id', (req, res) => {
    state.imChannels = state.imChannels.filter((c) => c.id !== req.params.id);
    imSecrets.delete(req.params.id);
    res.json({ state });
  });

  // 9. Multi-mode Chat & Global Workspace Assistant
  app.post('/api/chat/session', (req, res) => {
    const body = req.body as {
      title?: string;
      spaceId?: string;
      botId?: string;
      runtimeProvider?: RuntimeProvider;
      parentSessionId?: string;
    };
    const parent = body.parentSessionId
      ? state.chatSessions.find((s) => s.id === body.parentSessionId)
      : undefined;
    const session: ChatSession = {
      id: `chat-${Date.now()}`,
      title: body.title?.trim() || (parent ? `${parent.title}（派生分支）` : '新建协作会话'),
      spaceId: body.spaceId || parent?.spaceId || state.spaces[0].id,
      status: 'active',
      botId: body.botId || parent?.botId || state.agents[0]?.id || 'bot-architect',
      runtimeProvider: body.runtimeProvider || parent?.runtimeProvider || 'claude-code',
      permissionMode: parent?.permissionMode || 'auto',
      thinkingLevel: parent?.thinkingLevel || 'medium',
      tokenUsed: parent ? Math.round(parent.tokenUsed * 0.6) : 0,
      tokenBudget: 128000,
      parentSessionId: parent?.id,
      updatedAt: '刚刚',
      messages: parent ? parent.messages.slice(-4) : [],
    };
    state.chatSessions.unshift(session);
    res.status(201).json({ session, state });
  });

  app.patch('/api/chat/session/:id', (req, res) => {
    const session = state.chatSessions.find((s) => s.id === req.params.id);
    if (!session) {
      res.status(404).json({ error: '会话不存在' });
      return;
    }
    const body = req.body as {
      status?: ChatSession['status'];
      runtimeProvider?: RuntimeProvider;
      permissionMode?: PermissionMode;
      thinkingLevel?: ThinkingLevel;
      botId?: string;
    };
    if (body.status) session.status = body.status;
    if (body.runtimeProvider) session.runtimeProvider = body.runtimeProvider;
    if (body.permissionMode) session.permissionMode = body.permissionMode;
    if (body.thinkingLevel) session.thinkingLevel = body.thinkingLevel;
    if (body.botId) session.botId = body.botId;
    session.updatedAt = '刚刚';
    res.json({ session, state });
  });

  app.post('/api/chat/send', (req, res) => {
    const {
      sessionId,
      content,
      botId,
      runtimeProvider = 'claude-code',
      permissionMode = 'auto',
      thinkingLevel = 'medium',
    } = req.body as {
      sessionId?: string;
      content?: string;
      botId?: string;
      runtimeProvider?: RuntimeProvider;
      permissionMode?: PermissionMode;
      thinkingLevel?: ThinkingLevel;
    };
    if (!content?.trim()) {
      res.status(400).json({ error: '消息内容不能为空' });
      return;
    }

    let session = sessionId ? state.chatSessions.find((s) => s.id === sessionId) : undefined;
    if (!session) {
      session = {
        id: `chat-${Date.now()}`,
        title: content.trim().slice(0, 22),
        spaceId: state.spaces[0].id,
        status: 'active',
        botId: botId || state.agents[0]?.id || 'bot-architect',
        runtimeProvider,
        permissionMode,
        thinkingLevel,
        tokenUsed: 0,
        tokenBudget: 128000,
        updatedAt: '刚刚',
        messages: [],
      };
      state.chatSessions.unshift(session);
    }

    const bot = state.agents.find((a) => a.id === (botId || session!.botId)) || state.agents[0];
    const now = new Date();
    const ts = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    session.botId = bot?.id || session.botId;
    session.runtimeProvider = runtimeProvider;
    session.permissionMode = permissionMode;
    session.thinkingLevel = thinkingLevel;
    session.updatedAt = '刚刚';

    session.messages.push({
      id: `msg-u-${Date.now()}`,
      role: 'user',
      authorName: state.currentUser.name,
      content: content.trim(),
      timestamp: ts,
    });

    const reply = buildAgentReply(content, bot, runtimeProvider, session.title);
    session.messages.push({
      id: `msg-a-${Date.now() + 1}`,
      role: 'agent',
      authorName: bot?.name || '架构研发官',
      runtime: runtimeProvider,
      durationSec: reply.durationSec,
      content: reply.content,
      timestamp: ts,
      steps: reply.steps,
      artifactTitle: reply.artifactTitle,
      artifactContent: reply.artifactContent,
      rawPayload: {
        sessionId: session.id,
        runtime: runtimeProvider,
        permissionMode,
        thinkingLevel,
        durationSec: reply.durationSec,
      },
    });
    session.tokenUsed = Math.min(session.tokenBudget, session.tokenUsed + 1650);

    res.json({ session, state });
  });

  // Mount Vite in dev or serve dist in prod
  const isProd = process.env.NODE_ENV === 'production';
  if (isProd && fs.existsSync(path.resolve(process.cwd(), 'dist'))) {
    app.use(express.static(path.resolve(process.cwd(), 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(process.cwd(), 'dist/index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Rakazo Workspace server running on http://0.0.0.0:${PORT}`);
  });
}

createApp();
