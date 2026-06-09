# X-team 功能文档（uni-app 小程序 / H5）

> 基于当前代码库 `src/` 梳理，供产品规划与功能扩展参考。  
> 接口细节见 [API.md](./API.md)。

**最后更新**：2026-06-01（含任务拆解与发布规划 §4.7A）

---

## 1. 产品定位

**X-team** 是面向 **最多 8 人精英小队** 的协作管理平台，核心差异点：

| 概念 | 说明 |
|------|------|
| **24h 时间预算** | 每位成员每日在各团队的「承诺工时」之和不得超过 24 小时 |
| **任务闭环** | 拆解与发布分离 → 发布后进入任务池 → 领取 → 上报 → 审核完成 |
| **拆解与发布** | 任务先保存（仅创建者可见），确认后再发布，团队才可见并可领取 |
| **卡点分级** | P1/P2/P3 不同通知强度，P1 触发「集结室」全员协同 |
| **招募广场** | 公开招募、入队审核、角色配额 |

---

## 2. 技术形态

| 项 | 说明 |
|----|------|
| 框架 | uni-app（Vue 3 + Pinia） |
| 目标端 | 微信小程序（主）、H5（Nginx 同源反代） |
| 导航 | 自定义玻璃态底部 Tab（`GlassTabBar`），非原生 `tabBar` |
| 后端 | REST `/v1` + WebSocket `/v1/ws` |
| 演示账号 | `demo@xteam.io` / `12345678` |

---

## 3. 信息架构

### 3.1 底部主导航（5 Tab）

| Tab | 页面路径 | 功能摘要 |
|-----|----------|----------|
| 首页 | `pages/dashboard/index` | 仪表盘、24h 余额、活跃小队、活跃任务 |
| 广场 | `pages/square/index` | 招募广场、搜索筛选、申请入队 |
| 任务 | `pages/task-center/index` | 跨团队任务聚合视图 |
| 团队 | `pages/my-teams/index` | 我创建 / 我加入的团队列表 |
| 我的 | `pages/profile/index` | 个人资料、团队、能力、账号安全 |

### 3.2 子页面（从 Tab 或业务入口进入）

| 路径 | 标题 | 归属 Tab 高亮 |
|------|------|---------------|
| `pages/login/index` | 登录 | — |
| `pages/register/index` | 注册 | — |
| `pages/create-team/index` | 创建团队 | 团队 |
| `pages/management/index` | 团队管理 | 团队 |
| `pages/tasks/index` | 任务管理（单团队） | 任务 |
| `pages/create-task/index` | 创建任务（待改造为工作台） | 任务 |
| `pages/task-workbench/index` | 任务工作台：拆解 + 发布 | 任务 |
| `pages/task-ai-decompose/index` | AI 多轮讨论拆解 | 任务 |
| `pages/report/index` | 进度上报 | 任务 |
| `pages/collaboration/index` | 集结室 | 团队 |
| `pages/notifications/index` | 消息通知 | 首页 |

### 3.3 用户流程总览

```mermaid
flowchart TB
  subgraph auth [认证]
    Login[登录/注册]
    Profile[个人中心]
  end
  subgraph team [团队]
    Create[创建团队]
    Square[招募广场]
    MyTeams[我的团队]
    Mgmt[团队管理]
  end
  subgraph work [协作]
    Workbench[任务工作台]
    AIDecompose[AI 拆解讨论]
    TaskCenter[任务 Tab 聚合]
    Tasks[单团队任务池]
    Report[进度上报]
    Collab[集结室]
  end
  subgraph sys [系统]
    Dash[仪表盘]
    Notify[消息通知]
    WS[WebSocket 实时]
  end
  Login --> TaskCenter
  Login --> Dash
  Dash --> Workbench
  Workbench --> AIDecompose
  Workbench -->|批量发布| Tasks
  Dash --> MyTeams
  TaskCenter --> Report
  Tasks --> Report
  Report --> Collab
  Square --> MyTeams
  Create --> Mgmt
```

---

## 4. 功能模块详述

图例：**✅ 已对接 API** · **⚠️ 部分实现** · **❌ 未实现 / 占位**

### 4.1 认证与会话

| 功能 | 状态 | 说明 |
|------|------|------|
| 邮箱密码登录 | ✅ | `POST /auth/login`，支持「记住我」 |
| 注册 | ✅ | `POST /auth/register`，注册后自动登录 |
| 登出 | ✅ | `POST /auth/logout`，清 token、断 WS |
| 会话恢复 | ✅ | 启动时读 `xteam_token` → `GET /users/me` |
| 未登录拦截 | ✅ | 各业务页 `onShow` 跳转登录页 |
| 登录后默认页 | ✅ | 跳转 **任务 Tab**（非仪表盘） |

**页面**：`pages/login/index`、`pages/register/index`

---

### 4.2 仪表盘（首页 Tab）

| 功能 | 状态 | 说明 |
|------|------|------|
| 问候语 + 紧急卡点计数 | ✅ | `GET /dashboard` → `activeBlockersCount` |
| 24h 能量余额 | ✅ | 用户 `timeRemaining`，<4h 红色警示 |
| 24h 分布条 | ✅ | `TimeQuotaBar` 按各团队 `hours` 可视化 |
| P1 横幅 | ✅ | 团队 `status` 含 P1 时展示，跳转集结室 |
| 活跃小队列表 | ✅ | 点击进团队管理；快捷「创建任务」 |
| 我的活跃任务 | ✅ | 快捷「上报」；「全部」跳转任务 Tab |
| 通知入口 | ✅ | 铃铛 + 未读角标 → 通知页 |

**页面**：`pages/dashboard/index`

---

### 4.3 招募广场（广场 Tab）

| 功能 | 状态 | 说明 |
|------|------|------|
| 团队列表 | ✅ | `GET /teams/square` |
| 关键词搜索 | ✅ | `keyword` 参数 |
| 领域筛选 | ✅ | AI/ML、Web、移动等预设 |
| 排序 | ✅ | 最新 / 席位多 / 工时少 |
| 申请入队 | ✅ | 弹窗 + 24h 配额预检 + `POST /teams/{id}/apply` |
| 满员禁用 | ✅ | `slots === 0` 时按钮不可用 |
| 工时超限 | ✅ | 服务端 `code 2001` + 客户端 `checkQuota` |

**页面**：`pages/square/index`

---

### 4.4 我的团队（团队 Tab）

| 功能 | 状态 | 说明 |
|------|------|------|
| Tab：我创建的 / 我加入的 | ✅ | 按 `isCaptain` 区分 |
| 创建团队入口 | ✅ | → `pages/create-team/index` |
| 团队管理（队长） | ✅ | → 团队管理页 |
| 任务池 | ✅ | → 单团队任务页 |
| 集结室 | ✅ | → 集结室页 |
| 退出团队 | ❌ | 有按钮，弹窗提示「API 尚未对接」 |

**页面**：`pages/my-teams/index`

---

### 4.5 创建团队

| 功能 | 状态 | 说明 |
|------|------|------|
| 基本信息 | ✅ | 名称、领域、类型、简介 |
| 愿景规划 | ✅ | 3 个月规划（≥30 字校验）、技能标签 |
| 角色配额 | ✅ | 角色名 / 名额 / 每日工时，总席位 ≤8 |
| 招募设置 | ✅ | 公开广场 vs 仅邀请；入队需审核 |
| 提交创建 | ✅ | `POST /teams` → 跳转团队管理 |
| 保存草稿 | ❌ | 仅 toast 提示，无后端持久化 |

**页面**：`pages/create-team/index`

---

### 4.6 团队管理

| 功能 | 状态 | 说明 |
|------|------|------|
| 团队概览 | ✅ | `GET /teams/{id}` |
| Tab：成员看板 | ✅ | `GET /teams/{id}/members`，空席「虚位以待」 |
| Tab：任务总览 | ✅ | 四列看板（任务池/执行中/卡点中/待审核） |
| Tab：效能分析 | ✅ | `GET /teams/{id}/analytics`，含燃尽图 |
| 快捷：集结室 / 任务池 | ✅ | 顶栏按钮 |
| 入队申请审核 | ❌ | API 已定义，无 UI |
| 成员角色调整 / 移除 | ❌ | 无 |

**页面**：`pages/management/index`

---

### 4.7 任务（任务 Tab + 单团队页 + 工作台）

> **规划说明**：将现有「创建即进任务池」改为 **保存 → 拆解 → 选择性发布** 三阶段。  
> 当前代码仍为旧流程（`POST /teams/{id}/tasks` 直接可见），下表 **📋 规划** 为目标能力。

#### 4.7.1 概念：保存、拆解、发布

| 概念 | 含义 | 与旧版差异 |
|------|------|------------|
| **保存（Save）** | 任务写入后端，处于 **未发布** 状态 | 旧版创建后立即可被全队看见 |
| **拆解（Decompose）** | 将目标拆成多条子任务（手动或 AI） | 旧版「拆解新任务」= 单条直接创建 |
| **发布（Publish）** | 将选定任务变为 **已发布**，进入协作流程 | 发布后 `status = POOLED`，团队可见、可领取 |

**可见性规则（核心）**

| 发布状态 | 谁可见 | 能否领取 / 上报 / 进看板 |
|----------|--------|---------------------------|
| **未发布** `publishStatus = DRAFT` | **仅创建者** | 否 |
| **已发布** `publishStatus = PUBLISHED` | 全队（按角色） | 是，走既有任务状态机 |

- 列表、仪表盘、任务 Tab、团队看板、通知等 **默认只返回已发布任务**。
- 创建者通过 **「我的待发布」** 查看未发布任务（含 AI 拆解结果）。

#### 4.7.2 任务工作台（拆解 + 发布入口）📋 规划

**路由**：`pages/task-workbench/index`（可由仪表盘 / 任务页 / 原 `create-task` 跳转）

**权限**：队长、策划（与现有一致）。

**Tab / 区块**

| 区块 | 功能 |
|------|------|
| 母任务 / 目标 | 可选：填写本轮拆解的背景目标（标题、描述、优先级、截止日期） |
| 拆解方式 | **手动拆解** \| **AI 拆解** |
| 子任务列表 | 展示本轮所有 **未发布** 子任务，支持编辑、删除、勾选 |
| 待发布 | 已保存未发布的条数；支持全选 / 反选 |
| 操作栏 | **保存**、**发布选中**、**进入 AI 讨论** |

**手动拆解流程**

```mermaid
sequenceDiagram
  participant U as 策划/队长
  participant W as 任务工作台
  participant API as 后端
  U->>W: 填写子任务并保存
  W->>API: POST 子任务 publishStatus=DRAFT
  API-->>W: 仅创建者可见
  U->>W: 勾选若干条
  W->>API: POST /tasks/publish batch
  API-->>W: publishStatus=PUBLISHED status=POOLED
  Note over API: 全队任务池可见
```

1. 在工作台点击「添加子任务」，填写标题、优先级、截止日、描述等。  
2. **保存** → 单条或多条 `DRAFT`，仅自己可见。  
3. 可继续增删改，或从列表勾选。  
4. **发布选中** → 批量发布；发布后进入 **任务池（POOLED）**，他人可见可领取。  
5. **未勾选的不发布**，保持 `DRAFT`，仍仅自己可见。

**AI 拆解流程**

```mermaid
sequenceDiagram
  participant U as 策划/队长
  participant AI as AI 讨论页
  participant W as 任务工作台
  participant API as 后端
  U->>AI: 多轮输入需求/约束/验收标准
  AI->>U: 追问与建议
  U->>AI: 确认「按当前结论拆解」
  AI->>API: 生成拆解方案
  API->>W: 批量创建子任务 DRAFT
  Note over W: 默认全部未发布
  U->>W: 审阅/编辑/勾选要发布的项
  U->>W: 发布选中
  W->>API: batch publish
```

1. 进入 `pages/task-ai-decompose/index`，绑定 `teamId` 与可选 `sessionId`。  
2. **多轮对话**：描述目标、技术栈、排期、依赖；AI 可追问澄清（会话持久化，可继续上一轮）。  
3. 用户点击 **「生成拆解」**（或「按讨论结果拆解」）→ 服务端根据 **会话最终摘要 + 完整上下文** 输出子任务列表。  
4. 系统 **批量保存为 `DRAFT`**，**不自动发布**。  
5. 返回工作台：展示 AI 生成的子任务，允许逐条编辑、删除、合并。  
6. 用户 **手动勾选** 需要上线的任务 → **发布选中**；未勾选保持私有草稿。

**AI 拆解约束**

| 规则 | 说明 |
|------|------|
| 拆解结果默认未发布 | 避免 AI 误生成任务直接进入团队任务池 |
| 发布前可编辑 | 标题、优先级、截止日、描述、依赖关系 |
| 会话与拆解批次关联 | `decomposeSessionId` + `batchId`，便于追溯与重新生成 |
| 重新拆解 | 可基于同一会话再次生成（建议新版本批次，不覆盖已手动编辑的已发布任务） |

#### 4.7.3 任务 Tab（跨团队聚合）

| 功能 | 状态 | 说明 |
|------|------|------|
| 拉取全部团队 **已发布** 任务 | ✅ / 📋 | 规划：列表接口默认 `publishedOnly=true` |
| 状态筛选 Tab | ✅ | 未开始 / 进行中 / 已完成 / 已取消 / 全部 |
| **我的待发布** 入口 | 📋 | 仅创建者，聚合各团队 `DRAFT` |
| 点击任务 | ✅ | 任务池 → 单团队任务页；其他 → 进度上报 |
| 无团队空态 | ✅ | 引导去招募广场 |

**页面**：`pages/task-center/index`

#### 4.7.4 单团队任务管理

| 功能 | 状态 | 说明 |
|------|------|------|
| 统计卡片（已发布） | ✅ | 全部 / 执行中 / 卡点中 / 任务池 |
| 状态筛选 | ✅ | 含全部 **已发布** 状态 |
| 领取任务 | ✅ | 仅 **已发布** 且 `POOLED` |
| 进度上报入口 | ✅ | → 上报页 |
| 拆解新任务（弹窗单条创建） | ⚠️ 待改造 | 现逻辑等同「创建即发布」，应迁至工作台 |
| 任务审核 | ❌ | API `PUT /tasks/{id}/review` 未接 |
| 进入任务工作台 | 📋 | 顶栏 / FAB「拆解与发布」 |

**页面**：`pages/tasks/index`、`pages/create-task/index`（逐步由工作台替代）

#### 4.7.5 AI 多轮讨论页 📋 规划

**路由**：`pages/task-ai-decompose/index?teamId=&sessionId=`

| 功能 | 说明 |
|------|------|
| 会话列表 | 历史拆解讨论，可继续 |
| 消息流 | 用户 / AI 多轮；支持引用团队背景（领域、技能标签） |
| 会话摘要 | 每次 AI 回复可更新 `summary`，供最终拆解 prompt 使用 |
| 生成拆解 | 调用 `POST .../decompose/ai/generate`，结果写入工作台草稿区 |
| 中止 / 返回 | 未生成前离开不创建任务；已生成草稿保留在工作台 |

---

### 4.7A 任务拆解与发布 — 功能规格（产品定稿）

本节为 **4.7 的规划细化**，供前后端实现对齐。

#### 数据字段（Task 扩展）

| 字段 | 类型 | 说明 |
|------|------|------|
| `publishStatus` | `DRAFT` \| `PUBLISHED` | 未发布 / 已发布 |
| `publishedAt` | datetime? | 首次发布时间 |
| `creatorId` | string | 创建者；`DRAFT` 可见性校验用 |
| `parentTaskId` | string? | 母任务或拆解根节点 |
| `decomposeSessionId` | string? | AI 讨论会话 ID |
| `decomposeBatchId` | string? | 同一次拆解批次（手动/AI） |
| `source` | `manual` \| `ai` | 拆解来源 |

#### 发布状态 × 执行状态

- **未发布**：仅有 `publishStatus = DRAFT`，**无** `POOLED / EXECUTING` 等执行态（或执行态为空 `NONE`）。
- **已发布**：`publishStatus = PUBLISHED`，执行态从 `POOLED` 起，与现有状态机一致。

```mermaid
stateDiagram-v2
  direction LR
  state "拆解阶段（仅创建者）" as draft {
    [*] --> DRAFT: 保存/AI生成
    DRAFT --> DRAFT: 编辑
  }
  state "协作阶段（全队）" as published {
    POOLED --> EXECUTING: 领取
    EXECUTING --> BLOCKING: 卡点
    BLOCKING --> EXECUTING: 解决
    EXECUTING --> SUBMITTED: 提交
    SUBMITTED --> FINISHED: 审核
    SUBMITTED --> EXECUTING: 驳回
  }
  DRAFT --> POOLED: 发布
```

#### 页面与入口映射

| 入口 | 目标 | 说明 |
|------|------|------|
| 仪表盘 · 创建任务 | 任务工作台 | 不再直接 `POST` 单条进池 |
| 单团队任务 · 拆解与发布 | 任务工作台 | 带 `teamId` |
| 工作台 · AI 拆解 | AI 讨论页 | 多轮后再生成 |
| 任务 Tab · 我的待发布 | 工作台待发布列表 | 跨团队草稿 |

#### 权限与校验

| 操作 | 允许角色 | 校验 |
|------|----------|------|
| 保存 / 手动拆解 / AI 拆解 | 队长、策划 | 须为团队成员 |
| 查看 DRAFT | 创建者本人 | `creatorId === currentUser` |
| 发布 | 创建者本人 | 仅能将 **自己的** `DRAFT` 发布 |
| 领取 / 上报 | 全队 | 任务须 `PUBLISHED` |

#### 与现有能力的衔接

| 现有能力 | 改造要点 |
|----------|----------|
| `POST /teams/{id}/tasks` | 增加 `publishStatus`，默认 `DRAFT`；或拆为 `POST .../tasks/draft` + `POST .../publish` |
| `GET /teams/{id}/tasks` | 默认 `publishedOnly=true`；创建者可选 `includeMyDrafts=true` |
| 团队管理看板 | 仅展示已发布任务 |
| 进度上报 / 领取 | 接口拒绝 `DRAFT`（建议 `code 2002`） |
| 卡点转协助任务 | 生成任务默认 **已发布** `POOLED`（或配置项，默认发布以免阻塞协作） |

#### 异常与边界

| 场景 | 行为 |
|------|------|
| 发布 0 条 | 按钮禁用，提示「请至少选择一条任务」 |
| 发布已发布任务 | 幂等忽略或提示已发布 |
| 删除他人 DRAFT | 拒绝 |
| AI 生成 0 条 | 提示调整讨论内容后重试 |
| AI 生成过多（如 >30 条） | 截断或分页确认后保存 |
| 创建者退队 | `DRAFT` 可归档或转交队长（二期） |

---

### 4.8 进度上报

| 功能 | 状态 | 说明 |
|------|------|------|
| 任务详情 | ✅ | `GET /tasks/{id}` |
| 进度滑块 | ✅ | 最小值 = 当前 progress，最大 100 |
| 实际 / 承诺工时 | ✅ | 超出承诺时前端警告 |
| 进展描述 | ✅ | 最多 500 字 |
| 标记卡点 | ✅ | P1/P2/P3 优先级 + 协助任务开关 |
| 历史上报 | ✅ | 展示 `task.logs` |
| 保存草稿 | ✅ | `PUT /tasks/{id}/reports/draft` |
| 正式提交 | ✅ | `POST /tasks/{id}/reports` |

**页面**：`pages/report/index`

---

### 4.9 集结室

| 功能 | 状态 | 说明 |
|------|------|------|
| 聊天历史 | ✅ | `GET /teams/{id}/chat` |
| 发送消息 | ✅ | `POST /teams/{id}/chat`，可关联 `blockerId` |
| 实时消息 | ✅ | WS `chat:message` |
| 轮询降级 | ✅ | WS 不可用时每 5s 拉历史 |
| 卡点列表 | ✅ | `GET /teams/{id}/blockers` |
| 标记解决 | ✅ | `PUT /blockers/{id}/solve` |
| 转协助任务 | ✅ | `POST /blockers/{id}/convert` |
| P1 顶栏警报 | ✅ | 存在未解决 P1 时展示 |
| 成员在线状态 | ⚠️ | 展示成员列表，在线点为占位 |

**页面**：`pages/collaboration/index`

---

### 4.10 个人中心（我的 Tab）

| Tab | 功能 | 状态 |
|-----|------|------|
| 资料 | 修改姓名、邮箱、手机、简介 | ✅ `PUT /users/me` |
| 团队 | 24h 分布 + 团队列表 | ✅ |
| 能力 | 六维能力条 | ✅ `GET /users/me/abilities` |
| 安全 | 改密 / 2FA | ❌ 占位文案 |
| 安全 | 退出登录 | ✅ |
| — | 技能标签编辑 | ⚠️ 注册页无技能多选；资料页未展示 skills 编辑 |

**页面**：`pages/profile/index`

---

### 4.11 消息通知

| 功能 | 状态 | 说明 |
|------|------|------|
| 通知列表 | ✅ | `GET /notifications` |
| 未读角标 | ✅ | 首页铃铛 + 列表高亮 |
| 全部已读 | ✅ | `PUT /notifications/read { all: true }` |
| 单条已读 | ✅ | 点击时 `{ ids: [...] }` |
| 跳转业务页 | ✅ | Web 路由 `/app/*` 自动映射小程序路径 |
| 轮询 | ✅ | 启动后每 60s 拉取 |
| 推送订阅 | ❌ | 无微信订阅消息 |

**页面**：`pages/notifications/index`

---

### 4.12 实时能力（WebSocket）

| 事件 | 状态 | 客户端行为 |
|------|------|------------|
| `blocker:p1` | ✅ | Modal 弹窗，可进集结室 |
| `blocker:p2` | ✅ | Toast 提示 |
| `blocker:solved` | ✅ | 清除 P1 告警态 |
| `chat:message` | ✅ | 集结室 append 消息 |
| `team:member_joined` | ✅ | 刷新我的团队 |
| `task:progress_updated` | ⚠️ | 协议支持，未全局监听刷新 |
| 心跳 ping/pong | ✅ | 30s 间隔 |
| 断线重连 | ✅ | 5s 后自动重连 |

**实现**：`src/utils/ws.js`、`src/store/app.js`

---

## 5. 核心业务规则

### 5.1 24 小时时间预算

```
∑(用户在各团队的每日承诺工时) ≤ 24
```

- 用户字段：`totalCommittedHours`、`timeRemaining`
- 广场申请前：`TimeQuotaBar` + `userStore.checkQuota()`
- 服务端双保险：`code 2001`

### 5.2 团队人数上限

- 单团队总角色席位 ≤ 8（创建时前端校验）
- 广场 `slots === 0` 不可申请

### 5.3 任务：发布状态 + 执行状态

**两维模型**：先 **发布**（是否对团队可见），再 **执行**（领取与流转）。

| 维度 | 枚举 | 说明 |
|------|------|------|
| 发布态 | `DRAFT` / `PUBLISHED` | 未发布仅创建者可见；发布后全队可见 |
| 执行态 | `POOLED` → … → `FINISHED` | 仅 **已发布** 任务适用，规则不变 |

完整流转见 **§4.7A** 状态图。要点：

- 保存、手动拆解、AI 拆解 → 一律先落在 `DRAFT`。
- **发布** → `PUBLISHED` + `POOLED`，此后才可被领取、上报、出现在看板。

### 5.4 角色权限（客户端逻辑）

| 角色 | 能力 |
|------|------|
| 队长 | 创建团队、团队管理、任务工作台（手动/AI 拆解、发布） |
| 策划 | 任务工作台（手动/AI 拆解、发布） |
| 执行/队员 | 领取 **已发布** 任务、上报、集结室；**不可** 查看他人未发布任务 |
| 判定 | `role === '队长' \| 'captain'` 或 `captainId === userId` |

---

## 6. API 对接矩阵

| 接口 | 前端 API 封装 | 页面使用 |
|------|---------------|----------|
| POST /auth/login | ✅ | 登录 |
| POST /auth/register | ✅ | 注册 |
| POST /auth/logout | ✅ | 退出 |
| PUT /auth/password | ❌ | — |
| GET /users/me | ✅ | 会话、资料 |
| PUT /users/me | ✅ | 资料 |
| GET /users/me/abilities | ✅ | 能力 Tab |
| GET /users/me/teams | ✅ | 全局 |
| POST /users/me/time-quota/check | ✅ | 封装存在，广场用本地预检为主 |
| GET /dashboard | ✅ | 仪表盘 |
| POST /teams | ✅ | 创建团队 |
| GET /teams/square | ✅ | 广场 |
| GET /teams/{id} | ✅ | 团队管理 |
| POST /teams/{id}/apply | ✅ | 广场申请 |
| PUT /teams/{id}/applications/{appId} | ❌ | — |
| GET /teams/{id}/members | ✅ | 管理、集结室 |
| GET /teams/{id}/analytics | ✅ | 效能分析 |
| GET/POST /teams/{id}/tasks | ⚠️ | 待支持 `publishStatus`；列表默认仅已发布 |
| POST /teams/{id}/tasks/draft | 📋 | 保存未发布 |
| POST /tasks/publish | 📋 | 批量发布 |
| GET /teams/{id}/tasks/drafts | 📋 | 我的待发布 |
| POST /teams/{id}/decompose/sessions | 📋 | AI 拆解会话 |
| POST .../sessions/{id}/messages | 📋 | AI 多轮消息 |
| POST .../decompose/ai/generate | 📋 | 生成 DRAFT 子任务 |
| GET/POST /teams/{id}/chat | ✅ | 集结室 |
| GET /teams/{id}/blockers | ✅ | 集结室 |
| GET /tasks/{id} | ✅ | 上报（须已发布） |
| PUT /tasks/{id}/claim | ✅ | 仅已发布 POOLED |
| PUT /tasks/{id}/review | ❌ | — |
| POST/PUT /tasks/{id}/reports | ✅ | 上报 |
| PUT /blockers/{id}/solve | ✅ | 集结室 |
| POST /blockers/{id}/convert | ✅ | 集结室 |
| GET/PUT /notifications | ✅ | 通知 |
| DELETE leave team | ❌ | — |

---

## 7. 已知缺口汇总

| 优先级 | 缺口 | 影响 |
|--------|------|------|
| P0 | **任务拆解与发布分离** | 现「创建即进池」，无法满足草稿私有与选择性发布 |
| P0 | **任务工作台 + AI 多轮拆解** | 手动/AI 拆解、批量发布未实现 |
| P0 | **入队申请审核** UI 缺失 | 队长无法处理 pending 申请 |
| P0 | **任务审核** UI 缺失 | SUBMITTED 任务无法闭环到 FINISHED |
| P1 | **退出团队** API 未接 | 成员无法释放工时配额 |
| P1 | **改密** 未接 | 账号安全不完整 |
| P2 | **创建团队草稿** 无持久化 | 长表单易丢失 |
| P2 | **注册技能标签** | 文档有、页面无多选 |
| P2 | **资料页 skills 编辑** | 能力画像输入源不足 |
| P3 | **成员在线真实状态** | 集结室成员点为占位 |
| P3 | **微信订阅消息** | P1 仅应用内 WS/Modal |
| P3 | **task:progress_updated 全局刷新** | 多端进度可能不同步 |

---

## 8. 功能扩展建议（按价值排序）

### 8.1 补齐闭环（建议优先）

1. **任务拆解与发布（§4.7A）** — 后端 `publishStatus` + 批量发布 API；前端任务工作台、待发布列表；改造 `create-task` / 任务弹窗
2. **AI 多轮拆解** — 会话 API + `task-ai-decompose` 页；生成结果默认 DRAFT，工作台勾选发布
3. **入队审核页** — 团队管理「申请」Tab，接 `PUT /teams/{id}/applications/{appId}`
4. **任务审核** — 待审核任务「通过 / 驳回」，接 `PUT /tasks/{id}/review`
5. **退出团队** — 对接 `DELETE /teams/{id}/members/me`

### 8.2 体验增强

4. **待办聚合** — 任务 Tab 增加「待我审核 / 待我处理申请」入口（队长/策划）
5. **P1 深链** — 微信订阅消息 + 打开小程序直达集结室 `teamId`
6. **创建团队草稿** — 本地 Storage 或后端草稿 API
7. **注册 / 资料 skills** — 与能力画像数据闭环

### 8.3 协作深化

8. **集结室 @成员** — 扩展 WS 协议
9. **知识库** — `saveToWiki` 已有 UI 开关，可落地 wiki 列表页
10. **燃尽图增强** — 管理页 analytics 可切换周/月

### 8.4 平台能力

11. **分享邀请** — 仅邀请模式团队生成小程序码 / 分享卡片
12. **离线缓存** — 任务列表、草稿上报本地暂存
13. **H5 / 小程序行为统一** — 登录后默认页（任务 vs 首页）可配置

---

## 9. 领域词典

| 术语 | 含义 |
|------|------|
| 能量 / 工时 | 用户每日可承诺的工作小时数，上限 24h |
| 任务保存 | 任务持久化但未发布，仅创建者可见（`DRAFT`） |
| 任务发布 | 将选定任务变为全队可见并进入任务池（`PUBLISHED` → `POOLED`） |
| 任务拆解 | 将目标拆为多条子任务；方式：手动添加或 AI 根据讨论结果生成 |
| AI 拆解会话 | 多轮需求讨论，确认后一次性生成子任务草稿，不自动发布 |
| 任务池 | **已发布** 且未分配执行人的任务（`POOLED`） |
| 卡点 / Blocker | 执行阻碍，分 P1/P2/P3 |
| 集结室 | 团队围绕卡点的聊天协作空间 |
| 招募广场 | 公开招募中团队的发现与申请入口 |

---

**相关文档**：[API.md](./API.md) · [README](../README.md)
