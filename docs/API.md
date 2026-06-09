# X-team API 接口文档

> 基于前端 `src/api/index.js` 与各页面调用整理，供 Web / 移动端 / 后端联调使用。  
> 版本：v1.0（与当前前端代码一致）

---

## 1. 通用约定

### 1.1 Base URL

| 环境 | REST Base | WebSocket |
|------|-----------|-----------|
| 开发 | `/v1`（由网关代理到 `http://localhost:8081`） | `ws://localhost:8081/v1/ws` |
| 生产 | `https://api.xteam.io/v1` | `wss://api.xteam.io/v1/ws` |

环境变量（前端）：

- `VUE_APP_API_BASE_URL`
- `VUE_APP_WS_BASE_URL`

### 1.2 认证

除公开接口外，所有请求需在 Header 携带：

```http
Authorization: Bearer <token>
Content-Type: application/json
```

- Token 登录/注册后由服务端返回，客户端存 `localStorage` 键名 `xteam_token`（其他端可自定存储）。
- 超时时间建议：15s（前端 axios `timeout: 15000`）。

### 1.3 统一响应格式

```json
{
  "code": 0,
  "message": "ok",
  "data": { }
}
```

| code | 含义 | 客户端建议 |
|------|------|------------|
| `0` | 成功 | 使用 `data` |
| `1001` | 未登录 / Token 失效 | 清 token，跳转登录 |
| `2001` | 24h 工时超限 | 展示 `message`，可附带 `data` 详情 |
| `2002` | 任务未发布 | 不可领取/上报，引导先发布或仅创建者编辑 |
| 其他 | 业务错误 | 展示 `message` |

**HTTP 层错误**（4xx/5xx、网络超时）由客户端单独处理，不经过上述 `code`。

### 1.4 分页约定（列表类）

查询参数常见字段：

| 参数 | 类型 | 说明 |
|------|------|------|
| `page` | number | 页码，从 1 开始 |
| `pageSize` | number | 每页条数 |

列表响应 `data` 常见结构：

```json
{
  "items": [],
  "total": 0
}
```

### 1.5 ID 与时间

- `id`：字符串或数字均可，前端按不透明 ID 使用。
- 时间字段：ISO 8601 字符串，如 `2026-05-26T10:00:00Z` 或 `2026-05-26`（截止日期）。

---

## 2. 认证与用户

### 2.1 注册

`POST /auth/register`

**请求体**

```json
{
  "name": "张三",
  "email": "user@example.com",
  "password": "12345678",
  "bio": "个人简介（可选）",
  "skills": ["Vue", "Node.js"]
}
```

| 字段 | 必填 | 说明 |
|------|------|------|
| name | 是 | 2~30 字符 |
| email | 是 | 合法邮箱 |
| password | 是 | 至少 8 位 |
| bio | 否 | |
| skills | 否 | 字符串数组 |

**响应 `data`**

```json
{
  "token": "jwt...",
  "user": { }
}
```

---

### 2.2 登录

`POST /auth/login`

**请求体**

```json
{
  "email": "demo@xteam.io",
  "password": "12345678",
  "remember": false
}
```

**响应 `data`**：同注册。

演示账号（前端内置）：`demo@xteam.io` / `12345678`

---

### 2.3 登出

`POST /auth/logout`

**请求体**：无  
**响应**：`code === 0` 即可；客户端应断开 WebSocket 并清除 token。

---

### 2.4 修改密码

`PUT /auth/password`

> API 已定义，前端个人中心暂未接入。

**请求体（建议）**

```json
{
  "oldPassword": "",
  "newPassword": ""
}
```

---

### 2.5 获取当前用户

`GET /users/me`

**响应 `data`（User）**

```json
{
  "id": "u1",
  "name": "张三",
  "email": "user@example.com",
  "phone": "",
  "bio": "",
  "skills": ["Vue"],
  "identityVerified": false,
  "totalCommittedHours": 12,
  "timeRemaining": 12
}
```

| 字段 | 说明 |
|------|------|
| totalCommittedHours | 各团队每日承诺工时之和 |
| timeRemaining | `24 - totalCommittedHours`（或由服务端计算） |
| skills | 数组；部分接口可能返回 JSON 字符串，客户端需兼容 |

---

### 2.6 更新当前用户

`PUT /users/me`

**请求体**

```json
{
  "name": "张三",
  "email": "user@example.com",
  "phone": "+8613800138000",
  "bio": "简介",
  "skills": ["Vue", "Go"]
}
```

**响应 `data`**：更新后的 User 对象。

---

### 2.7 能力画像

`GET /users/me/abilities`

**响应 `data`**

```json
{
  "items": [
    { "label": "工程实现", "val": 75 },
    { "label": "协同沟通", "val": 60 }
  ]
}
```

维度（前端展示顺序）：工程实现、协同沟通、任务完成、卡点贡献、规划拆解、知识沉淀。`val` 为 0~100。

---

### 2.8 工时配额校验

`POST /users/me/time-quota/check`

**请求体**

```json
{
  "additionalHours": 6
}
```

**成功 `data`（建议）**

```json
{
  "allowed": true,
  "totalAfter": 18,
  "remaining": 6
}
```

**失败**：`code === 2001`，`message` 说明超限原因。

---

## 3. 仪表盘

### 3.1 获取仪表盘

`GET /dashboard`

**响应 `data`**

```json
{
  "activeBlockersCount": 2,
  "myTeams": [ ],
  "recentTasks": [
    {
      "id": "t1",
      "title": "实现登录页",
      "priority": "P2",
      "progress": 45,
      "status": "EXECUTING"
    }
  ]
}
```

| 字段 | 说明 |
|------|------|
| activeBlockersCount | 待处理紧急卡点数量 |
| myTeams | 与「我的团队」列表结构一致，可冗余返回 |
| recentTasks | 当前用户进行中的任务摘要 |

---

## 4. 团队

### 4.1 创建团队

`POST /teams`

**请求体**

```json
{
  "name": "极光小队",
  "domain": "AI/ML",
  "type": "product",
  "desc": "团队简介",
  "plan": "3个月规划，至少30字…",
  "skillTags": ["Python", "ML"],
  "roles": [
    { "name": "策划", "slots": 1, "hours": 4 },
    { "name": "执行", "slots": 3, "hours": 6 }
  ],
  "recruitMode": "open",
  "requireReview": true
}
```

| 字段 | 说明 |
|------|------|
| type | `opensource` \| `product` \| `research` \| `hobby` |
| recruitMode | `open` 公开广场；`invite` 仅邀请 |
| requireReview | `true` 入队需队长审核 |
| roles[].slots | 该角色名额；**全团队总席位 ≤ 8** |
| roles[].hours | 该角色每日承诺工时（h/天） |

**响应 `data`**：Team 对象（含 `id`）。

---

### 4.2 招募广场列表

`GET /teams/square`

**Query**

| 参数 | 说明 |
|------|------|
| keyword | 搜索团队名、方向 |
| domain | 领域筛选 |
| sort | `new` 最新；`slots` 剩余席位多；`hours` 每日时长少 |
| page, pageSize | 分页 |

**响应 `data`**

```json
{
  "items": [
    {
      "id": "team1",
      "name": "极光小队",
      "domain": "AI/ML",
      "desc": "简介",
      "slots": 2,
      "maxSlots": 8,
      "hours": 6
    }
  ],
  "total": 42
}
```

| 字段 | 说明 |
|------|------|
| slots | 剩余空席 |
| maxSlots | 总席位上限（通常 8） |
| hours | 加入该团队默认每日承诺工时（用于 24h 校验） |

---

### 4.3 团队详情

`GET /teams/{teamId}`

**响应 `data`（TeamDetail）**

```json
{
  "id": "team1",
  "name": "极光小队",
  "domain": "AI/ML",
  "members": 5,
  "maxMembers": 8,
  "captainId": "u1"
}
```

---

### 4.4 我的团队列表

`GET /users/me/teams`

**响应 `data`**

```json
{
  "items": [
    {
      "id": "team1",
      "name": "极光小队",
      "domain": "AI/ML",
      "role": "队长",
      "hours": 6,
      "members": 5,
      "maxMembers": 8,
      "status": "正常",
      "captainId": "u1"
    }
  ]
}
```

| status | 示例：`正常`、`P1 卡点` |
| role | `队长` / `captain` / 角色名 |

**区分「我创建的」**：`role === '队长' || role === 'captain' || captainId === 当前用户 id`

---

### 4.5 申请加入团队

`POST /teams/{teamId}/apply`

**请求体**

```json
{
  "roleId": "",
  "message": "申请留言"
}
```

| 字段 | 说明 |
|------|------|
| roleId | 目标角色 ID；前端广场申请暂传空字符串 |
| message | 自我介绍 |

**业务规则**

- 加入前校验：`当前用户已承诺工时 + 团队 hours ≤ 24`，否则 `code: 2001`。
- 满员（`slots === 0`）应拒绝申请。

**响应 `data`**：申请记录（建议含 `applicationId`、状态 `pending`）。

---

### 4.6 审核入队申请

`PUT /teams/{teamId}/applications/{appId}`

> API 已定义，前端管理页暂未接入 UI。

**请求体（建议）**

```json
{
  "action": "approve",
  "roleId": "role1"
}
```

`action`: `approve` | `reject`

---

### 4.7 团队成员列表

`GET /teams/{teamId}/members`

**响应 `data`**

```json
{
  "members": [
    {
      "userId": "u1",
      "userName": "张三",
      "roleName": "策划",
      "hours": 6
    }
  ]
}
```

> 前端兼容 snake_case：`user_id`, `user_name`, `role_name`。

---

### 4.8 团队效能分析

`GET /teams/{teamId}/analytics`

**响应 `data`**

```json
{
  "weekFinishedTasks": 12,
  "avgProgress": 68,
  "blockerResolveRate": 85,
  "onlineMembers": 5,
  "burndown": [100, 90, 75, 60, 45, 30]
}
```

| burndown | 燃尽图数据点，数值表示剩余工作量百分比或 story points |

---

### 4.9 退出团队（待实现）

前端 `MyTeamsView` 有 UI，**尚未调用 API**。建议补充：

`DELETE /teams/{teamId}/members/me` 或 `POST /teams/{teamId}/leave`

成功后释放该团队占用的每日工时配额。

---

## 5. 任务

> **v1.1 规划**：任务拆为 **保存（DRAFT）** 与 **发布（PUBLISHED）**。未发布任务仅 `creatorId` 可见；发布后才进入 `POOLED` 协作流。详见 [FEATURES.md §4.7A](./FEATURES.md#47a-任务拆解与发布--功能规格产品定稿)。

### 5.0 任务对象扩展字段

| 字段 | 类型 | 说明 |
|------|------|------|
| `publishStatus` | `DRAFT` \| `PUBLISHED` | 未发布 / 已发布 |
| `publishedAt` | string? | ISO 8601，首次发布时间 |
| `creatorId` | string | 创建者用户 ID |
| `parentTaskId` | string? | 母任务或拆解根 |
| `decomposeSessionId` | string? | AI 讨论会话 |
| `decomposeBatchId` | string? | 同批次拆解 ID |
| `source` | `manual` \| `ai` | 拆解来源 |

**业务码（建议新增）**

| code | 含义 |
|------|------|
| `2002` | 任务未发布，不可领取/上报 |

---

### 5.1 保存任务（未发布）

`POST /teams/{teamId}/tasks/draft`

> 替代「创建即进任务池」的默认行为；亦可由 `POST /teams/{teamId}/tasks` 增加 `publishStatus: "DRAFT"` 实现。

**请求体**

```json
{
  "title": "实现用户模块",
  "priority": "P3",
  "deadline": "2026-06-01",
  "desc": "任务详情与验收标准",
  "parentTaskId": "",
  "decomposeBatchId": "batch_01",
  "source": "manual"
}
```

**响应 `data`**：Task，`publishStatus = DRAFT`，无执行态或 `status = NONE`。

**可见性**：仅 `creatorId` 可 `GET`；团队列表接口不返回。

---

### 5.2 批量发布任务

`POST /tasks/publish`

**请求体**

```json
{
  "taskIds": ["t1", "t2", "t3"]
}
```

**规则**

- 每条须为当前用户的 `DRAFT`，且属于同一 `teamId`（或允许跨团队批量时文档另行约定）。
- 成功后：`publishStatus = PUBLISHED`，`status = POOLED`，写入 `publishedAt`。

**响应 `data`**

```json
{
  "published": [{ "id": "t1", "status": "POOLED" }],
  "skipped": []
}
```

---

### 5.3 我的待发布列表

`GET /teams/{teamId}/tasks/drafts`

**Query**

| 参数 | 说明 |
|------|------|
| decomposeBatchId | 可选，按拆解批次筛选 |
| page, pageSize | 分页 |

**响应 `data`**：`items` 均为 `DRAFT`，仅创建者可调用。

---

### 5.4 创建任务（兼容 / 已发布直发）

`POST /teams/{teamId}/tasks`

**请求体**

```json
{
  "title": "实现用户模块",
  "priority": "P3",
  "deadline": "2026-06-01",
  "desc": "任务详情与验收标准",
  "publishStatus": "PUBLISHED"
}
```

| publishStatus | 默认建议 `DRAFT`；显式 `PUBLISHED` 时等同旧版「直接进任务池」 |
| priority | `P1` \| `P2` \| `P3` |

**响应 `data`**：Task 对象。

---

### 5.5 任务列表（仅已发布）

`GET /teams/{teamId}/tasks`

**Query**

| 参数 | 说明 |
|------|------|
| status | 可选：`POOLED` \| `EXECUTING` \| `BLOCKING` \| `SUBMITTED` \| `FINISHED` |
| publishedOnly | 默认 `true`；全队视图不返回 `DRAFT` |
| includeMyDrafts | 仅创建者传 `true` 时合并自己的草稿（可选，一般用 `/tasks/drafts`） |

**响应 `data`**

```json
{
  "items": [
    {
      "id": "t1",
      "teamId": "team1",
      "title": "任务标题",
      "priority": "P2",
      "publishStatus": "PUBLISHED",
      "status": "EXECUTING",
      "progress": 40,
      "executorId": "u2",
      "creatorId": "u1",
      "deadline": "2026-06-01"
    }
  ]
}
```

---

### 5.6 AI 拆解会话

#### 5.6.1 创建会话

`POST /teams/{teamId}/decompose/sessions`

**请求体**

```json
{
  "title": "V2 登录改版拆解",
  "context": "可选：母任务描述、约束"
}
```

**响应 `data`**

```json
{
  "sessionId": "sess_01",
  "teamId": "team1",
  "summary": ""
}
```

#### 5.6.2 发送消息（多轮讨论）

`POST /teams/{teamId}/decompose/sessions/{sessionId}/messages`

**请求体**

```json
{
  "role": "user",
  "content": "需要支持微信一键登录，两周内上线"
}
```

**响应 `data`**

```json
{
  "messageId": "m1",
  "reply": {
    "role": "assistant",
    "content": "是否必须兼容旧账号绑定？"
  },
  "summary": "更新后的会话摘要，供拆解使用"
}
```

#### 5.6.3 按会话生成拆解（不发布）

`POST /teams/{teamId}/decompose/sessions/{sessionId}/generate`

**请求体**

```json
{
  "parentTaskId": "",
  "maxTasks": 20
}
```

**行为**

- 根据会话 `summary` + 消息历史生成子任务列表。
- **批量写入 `DRAFT`**，同一 `decomposeBatchId`；**不** 调用发布接口。

**响应 `data`**

```json
{
  "batchId": "batch_01",
  "items": [
    {
      "id": "t10",
      "title": "调研微信登录 SDK",
      "priority": "P3",
      "publishStatus": "DRAFT",
      "source": "ai"
    }
  ]
}
```

---

### 5.7 更新 / 删除草稿（可选）

`PUT /tasks/{taskId}` — 仅 `DRAFT` 且 `creatorId` 为当前用户时可改。

`DELETE /tasks/{taskId}` — 仅未发布草稿可删。

---

### 5.8 任务详情

`GET /tasks/{taskId}`

**响应 `data`**

```json
{
  "id": "t1",
  "teamId": "team1",
  "title": "任务标题",
  "priority": "P2",
  "status": "EXECUTING",
  "progress": 40,
  "deadline": "2026-06-01",
  "logs": [
    {
      "id": "r1",
      "progress": 30,
      "description": "完成接口联调",
      "createdAt": "2026-05-25T18:00:00Z"
    }
  ]
}
```

`logs` 为历史上报记录（与 reports 列表可合并设计）。

---

### 5.9 领取任务

`PUT /tasks/{taskId}/claim`

将 **已发布** 且 `POOLED` 的任务转为 `EXECUTING`；`DRAFT` 返回 `code 2002`。

**响应 `data`**：更新后的 Task。

---

### 5.10 审核任务

`PUT /tasks/{taskId}/review`

> API 已定义，前端暂未接入。

**请求体（建议）**

```json
{
  "action": "approve",
  "comment": ""
}
```

用于 `SUBMITTED` → `FINISHED` 或驳回。

---

## 6. 进度上报

### 6.1 提交上报

`POST /tasks/{taskId}/reports`

**请求体**

```json
{
  "progress": 55,
  "actualHours": 3.5,
  "commitHours": 6,
  "description": "今日进展",
  "blockerFlag": true,
  "draft": false,
  "blocker": {
    "title": "卡点标题",
    "desc": "详细描述",
    "priority": "P1",
    "needCollab": false
  }
}
```

| 字段 | 说明 |
|------|------|
| progress | 0~100，应 ≥ 任务当前 progress |
| blockerFlag | 是否创建/更新卡点 |
| blocker.priority | `P1` 全员强提醒；`P2` 队长+策划；`P3` 站内提示 |
| needCollab | 是否申请将卡点转为协助任务 |
| draft | `false` 为正式提交 |

**副作用（建议）**

- 更新任务 `progress`、`status`（有卡点时 → `BLOCKING`）。
- P1 卡点触发 WebSocket `blocker:p1`。
- 推送通知给相关角色。

---

### 6.2 保存草稿

`PUT /tasks/{taskId}/reports/draft`

请求体与提交上报相同，`draft: true`。

---

### 6.3 上报历史

`GET /tasks/{taskId}/reports`

**响应 `data`**

```json
{
  "items": [
    {
      "id": "r1",
      "progress": 30,
      "description": "",
      "createdAt": "2026-05-25"
    }
  ]
}
```

---

## 7. 卡点（Blocker）

### 7.1 卡点列表

`GET /teams/{teamId}/blockers`

**Query**

| 参数 | 说明 |
|------|------|
| solved | `true` / `false`，不传则默认未解决 |

**响应 `data`**

```json
{
  "items": [
    {
      "id": "b1",
      "teamId": "team1",
      "title": "依赖服务不可用",
      "priority": "P1",
      "solved": false,
      "reporter": { "name": "张三" },
      "reportedAt": "2026-05-26T09:00:00Z"
    }
  ]
}
```

`reporter` 可为对象或字符串（前端兼容）。

---

### 7.2 解决卡点

`PUT /blockers/{blockerId}/solve`

**请求体**

```json
{
  "solution": "最终解决方案描述",
  "saveToWiki": true
}
```

**副作用**：WebSocket `blocker:solved`；清除 P1 全屏告警状态。

---

### 7.3 卡点转为协助任务

`POST /blockers/{blockerId}/convert`

**请求体**

```json
{
  "assigneeId": "",
  "deadline": "2026-05-27"
}
```

创建新任务并发布到任务池（`POOLED`）。`assigneeId` 空表示不指定执行人。

---

## 8. 集结室（Chat）

### 8.1 聊天历史

`GET /teams/{teamId}/chat`

**Query**

| 参数 | 说明 |
|------|------|
| limit | 默认 30 |
| beforeId | 游标分页，加载更早消息 |

**响应 `data`**

```json
{
  "messages": [
    {
      "id": "m1",
      "senderId": "u1",
      "senderName": "张三",
      "content": "消息内容，可含 HTML",
      "createdAt": "2026-05-26T10:00:00Z",
      "isSystem": false,
      "blockerId": "b1"
    }
  ]
}
```

---

### 8.2 发送消息

`POST /teams/{teamId}/chat`

**请求体**

```json
{
  "content": "讨论内容",
  "blockerId": "b1"
}
```

| blockerId | 可选，关联当前讨论的卡点 |

**说明**：前端发送后**不**手动 append 消息，依赖 WebSocket `chat:message` 广播。

---

## 9. 通知

### 9.1 通知列表

`GET /notifications`

**Query**：分页参数（可选）

**响应 `data`**

```json
{
  "items": [
    {
      "id": "n1",
      "title": "入队申请",
      "content": "李四申请加入你的团队",
      "read": false,
      "link": "/app/management/team1",
      "createdAt": "2026-05-26T08:00:00Z"
    }
  ],
  "unreadCount": 3
}
```

---

### 9.2 标记已读

`PUT /notifications/read`

**请求体**

```json
{
  "all": true
}
```

或

```json
{
  "ids": ["n1", "n2"]
}
```

---

## 10. WebSocket

### 10.1 连接

```
ws://{host}/v1/ws?token={jwt}&teamId={teamId}
```

| 参数 | 说明 |
|------|------|
| token | 必填 |
| teamId | 可选，订阅特定团队频道 |

**心跳**：客户端每 30s 发送 `{"event":"ping"}`，服务端回复 `{"event":"pong"}`。

**重连**：断线后 5s 自动重连（前端策略，其他端可自定）。

### 10.2 服务端 → 客户端事件

消息格式：

```json
{
  "event": "<event_name>",
  "data": { }
}
```

| event | data 字段（示例） | 说明 |
|-------|-------------------|------|
| `blocker:p1` | `title`, `reporter`, `teamId` | P1 紧急集结，触发全屏遮罩 + 持久通知 |
| `blocker:p2` | `title` | P2 卡点警告通知 |
| `blocker:solved` | `title` | 卡点已解决 |
| `chat:message` | 同 ChatMessage | 新聊天消息 |
| `task:progress_updated` | `taskId`, `progress` | 任务进度变更 |
| `team:member_joined` | — | 建议客户端刷新 dashboard / 团队列表 |
| `pong` | — | 心跳响应 |

### 10.3 客户端 → 服务端

当前前端仅发送 `ping`。扩展 @成员、已读回执等可在此协议上追加。

---

## 11. 枚举速查

### 任务发布状态 `PublishStatus`

| 值 | 含义 |
|----|------|
| DRAFT | 未发布，仅创建者可见 |
| PUBLISHED | 已发布，全队可见并进入协作流 |

### 任务状态 `TaskStatus`

| 值 | 含义 |
|----|------|
| POOLED | 任务池，待领取（须已发布） |
| EXECUTING | 执行中 |
| BLOCKING | 卡点中 |
| SUBMITTED | 已提交，待审核 |
| FINISHED | 已完成 |

### 卡点优先级 `BlockerPriority`

| 值 | 通知范围 |
|----|----------|
| P1 | 全员 + 全屏遮罩 + WS 广播 |
| P2 | 队长、策划 |
| P3 | 站内红点 |

### 团队类型 `TeamType`

`opensource` | `product` | `research` | `hobby`

### 招募方式 `RecruitMode`

`open` | `invite`

---

## 12. 接口清单（速查）

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | /auth/register | 注册 |
| POST | /auth/login | 登录 |
| POST | /auth/logout | 登出 |
| PUT | /auth/password | 改密 |
| GET | /users/me | 当前用户 |
| PUT | /users/me | 更新资料 |
| GET | /users/me/abilities | 能力画像 |
| POST | /users/me/time-quota/check | 工时校验 |
| GET | /users/me/teams | 我的团队 |
| GET | /dashboard | 仪表盘 |
| POST | /teams | 创建团队 |
| GET | /teams/square | 招募广场 |
| GET | /teams/{id} | 团队详情 |
| POST | /teams/{id}/apply | 申请加入 |
| PUT | /teams/{id}/applications/{appId} | 审核申请 |
| GET | /teams/{id}/members | 成员列表 |
| GET | /teams/{id}/analytics | 效能分析 |
| POST | /teams/{id}/tasks/draft | 保存未发布任务 |
| POST | /tasks/publish | 批量发布 |
| GET | /teams/{id}/tasks/drafts | 我的待发布 |
| GET | /teams/{id}/tasks | 任务列表（默认已发布） |
| POST | /teams/{id}/tasks | 创建任务（可带 publishStatus） |
| POST | /teams/{id}/decompose/sessions | 创建 AI 拆解会话 |
| POST | /teams/{id}/decompose/sessions/{sid}/messages | AI 多轮消息 |
| POST | /teams/{id}/decompose/sessions/{sid}/generate | AI 生成 DRAFT 子任务 |
| GET | /teams/{id}/blockers | 卡点列表 |
| GET | /teams/{id}/chat | 聊天历史 |
| POST | /teams/{id}/chat | 发送消息 |
| GET | /tasks/{id} | 任务详情 |
| PUT | /tasks/{id}/claim | 领取任务 |
| PUT | /tasks/{id}/review | 审核任务 |
| POST | /tasks/{id}/reports | 提交上报 |
| PUT | /tasks/{id}/reports/draft | 保存草稿 |
| GET | /tasks/{id}/reports | 上报历史 |
| PUT | /blockers/{id}/solve | 解决卡点 |
| POST | /blockers/{id}/convert | 转协助任务 |
| GET | /notifications | 通知列表 |
| PUT | /notifications/read | 标记已读 |
| WS | /v1/ws | 实时事件 |

---

## 13. 待后端/多端补齐项

以下在前端代码中存在缺口，实现其他端时建议与后端一并约定：

1. **任务拆解与发布** — `publishStatus`、批量发布、AI 会话（见 §5.0–5.7）
2. **退出团队** API（见 4.9）
3. **入队申请审核** UI 未接，但 API 已预留
4. **任务审核** `review` 未接
5. **创建团队草稿** 仅前端本地模拟，无持久化 API
6. **改密 / 两步验证** 等账号安全能力
