# 第一阶段 API — 后端开发说明

> **用途**：给后端 Agent 实现「入队申请审核 / 任务审核 / 退出团队」闭环。  
> **前端状态**：`src/api/index.js` 已封装，管理页 / 任务页 / 我的团队页已对接。  
> **Base URL**：`/v1`（与 `docs/API.md` 一致）  
> **响应格式**：`{ "code": 0, "message": "ok", "data": {} }`

---

## 一、本阶段需实现的接口（4 个）

| 优先级 | 方法 | 路径 | 说明 |
|--------|------|------|------|
| P0 | **GET** | `/teams/{teamId}/applications` | 入队申请列表（**新增**，原 `API.md` 未收录） |
| P0 | **PUT** | `/teams/{teamId}/applications/{appId}` | 审核入队申请（通过 / 拒绝） |
| P0 | **PUT** | `/tasks/{taskId}/review` | 审核任务（通过 / 驳回） |
| P0 | **DELETE** | `/teams/{teamId}/members/me` | 当前用户退出团队 |

**认证**：以上均需 `Authorization: Bearer <token>`。

---

## 二、通用约定（必读）

### 2.1 错误码

| code | 含义 | 场景示例 |
|------|------|----------|
| `0` | 成功 | — |
| `1001` | 未登录 / Token 失效 | 无 token 或过期 |
| `2001` | 24h 工时超限 | 通过入队、申请入队时申请人配额不足 |
| `403` 或业务码 | 无权限 | 非队长审核申请、非队长/策划审核任务 |
| `404` | 资源不存在 | 团队/申请/任务不存在 |
| `409` 或业务码 | 状态冲突 | 申请已处理、任务非待审核状态 |

### 2.2 命名兼容

前端同时兼容 **camelCase** 与 **snake_case**（任选一种实现，建议统一 camelCase）：

| camelCase | snake_case |
|-----------|------------|
| `userId` | `user_id` |
| `userName` | `user_name` |
| `roleId` | `role_id` |
| `roleName` | `role_name` |

### 2.3 24h 能量预算（核心业务）

- 每位用户在各团队的 **每日承诺工时 `hours`** 之和 ≤ **24**。
- `GET /users/me` 需返回：
  - `totalCommittedHours`：已承诺总和
  - `timeRemaining`：`24 - totalCommittedHours`（或由服务端计算）
- **通过入队申请**、**退出团队** 后必须更新该用户的成员关系与工时汇总，前端会调用 `GET /users/me` + `GET /users/me/teams` 刷新。

---

## 三、接口详细规格

### 3.1 入队申请列表

```
GET /teams/{teamId}/applications
```

**权限**：仅团队 **队长**（`captainId === 当前用户 id` 或成员角色为 `队长`/`captain`）可访问。

**Query（可选）**

| 参数 | 类型 | 说明 |
|------|------|------|
| `status` | string | 默认 `pending`；可选 `pending` \| `approved` \| `rejected` \| `all` |

**响应 `data`**

```json
{
  "items": [
    {
      "id": "app1",
      "userId": "u2",
      "userName": "李四",
      "roleId": "",
      "roleName": "执行",
      "hours": 6,
      "message": "希望加入负责前端模块",
      "status": "pending",
      "createdAt": "2026-06-01T10:00:00Z"
    }
  ],
  "total": 1
}
```

| 字段 | 说明 |
|------|------|
| `id` | 申请 ID，审核 URL 中的 `{appId}` |
| `userId` | 申请人 |
| `roleId` | 申请时选择的目标角色 ID（广场申请可能为空字符串） |
| `roleName` | 展示用角色名 |
| `hours` | 通过后该成员在本团队的每日承诺工时（可与角色配额或团队默认 `hours` 一致） |
| `status` | `pending` \| `approved` \| `rejected` |

**前端使用位置**：`pages/management/index` → Tab「入队申请」。

---

### 3.2 审核入队申请

```
PUT /teams/{teamId}/applications/{appId}
```

**权限**：队长。

**请求体**

```json
{
  "action": "approve",
  "roleId": "role1"
}
```

| 字段 | 必填 | 说明 |
|------|------|------|
| `action` | 是 | `approve` \| `reject` |
| `roleId` | 通过时建议必填 | 批准时分配的角色 ID；若申请时已有 `roleId` 可沿用；空字符串时服务端按默认角色处理 |

**业务规则 — `approve`**

1. 申请状态必须为 `pending`。
2. 团队未满员：`members < maxMembers`（通常 maxMembers = 8）。
3. 申请人 **24h 校验**：`申请人当前 totalCommittedHours + 本申请 hours ≤ 24`，否则 `code: 2001`。
4. 创建/更新团队成员记录，写入 `roleName`、`hours`。
5. 申请状态 → `approved`；`members` +1。
6. （建议）发送通知给申请人。

**业务规则 — `reject`**

1. 申请状态 → `rejected`，不创建成员、不占配额。

**响应 `data`（建议）**

```json
{
  "application": { "id": "app1", "status": "approved" },
  "team": { "id": "team1", "members": 6, "maxMembers": 8 }
}
```

**前端请求示例**（`src/api/index.js`）：

```js
teamApi.reviewApplication(teamId, appId, {
  action: 'approve', // 或 'reject'
  roleId: app.roleId || app.role_id || '',
})
```

---

### 3.3 审核任务

```
PUT /tasks/{taskId}/review
```

**权限**：团队 **队长** 或角色为 **策划** 的成员（与前端 `isCaptain` / `role === '策划'` 一致）。

**请求体**

```json
{
  "action": "approve",
  "comment": ""
}
```

| 字段 | 必填 | 说明 |
|------|------|------|
| `action` | 是 | `approve` \| `reject` |
| `comment` | 否 | 驳回原因（前端当前传空字符串，预留扩展） |

**前置状态**：任务 `status` 必须为 `SUBMITTED`（待审核）。

**状态流转**

| action | 目标 status | 说明 |
|--------|-------------|------|
| `approve` | `FINISHED` | 任务完成 |
| `reject` | `EXECUTING` | 退回执行中，执行人可再次上报（推荐） |

> 若产品要求驳回到 `POOLED`，需与前端同步改文案；当前前端提示为「执行人将需重新上报」。

**响应 `data`**：更新后的 Task 对象（至少含 `id`, `status`, `progress`, `title`）。

```json
{
  "id": "t1",
  "teamId": "team1",
  "title": "实现用户模块",
  "status": "FINISHED",
  "progress": 100,
  "priority": "P2",
  "deadline": "2026-06-01"
}
```

**任务 status 枚举**（全链路一致）：

```
POOLED → EXECUTING → BLOCKING → SUBMITTED → FINISHED
                              ↘ (reject) EXECUTING
```

**前端使用位置**：`pages/tasks/index`，筛选「待审核」时对 `SUBMITTED` 任务展示「通过 / 驳回」。

---

### 3.4 退出团队

```
DELETE /teams/{teamId}/members/me
```

**权限**：当前登录用户必须是该团队成员。

**业务规则**

1. **队长不可退出**（前端已隐藏按钮，后端仍需校验并返回明确错误）。
2. 删除当前用户在该团队的成员关系。
3. **释放配额**：从该用户的 `totalCommittedHours` 中减去该团队的 `hours`。
4. 团队 `members` -1。
5. （建议）通知队长。

**请求体**：无。

**响应 `data`（建议）**

```json
{
  "releasedHours": 6,
  "user": {
    "totalCommittedHours": 6,
    "timeRemaining": 18
  }
}
```

**前端成功后调用**：

1. `DELETE /teams/{teamId}/members/me`
2. `GET /users/me/teams` — 刷新团队列表
3. `GET /users/me` — 刷新 24h 余额（`timeRemaining`）

---

## 四、关联接口（需行为一致，非本阶段新建）

实现第一阶段时，请保证与下列已有接口数据一致：

| 方法 | 路径 | 与本阶段关系 |
|------|------|----------------|
| POST | `/teams/{teamId}/apply` | 产生 `pending` 申请；需 24h 预检、满员拒绝 |
| GET | `/teams/{teamId}/members` | 审核通过后成员应出现在列表 |
| GET | `/teams/{teamId}` | `members` / `maxMembers` 与成员表一致 |
| GET | `/users/me/teams` | 退出/通过后 items 中 hours、members 正确 |
| GET | `/users/me` | `totalCommittedHours` / `timeRemaining` 实时 |
| GET | `/teams/{teamId}/tasks` | 含 `SUBMITTED` 状态任务供审核 |
| POST | `/tasks/{taskId}/reports` | 上报后任务进入 `SUBMITTED` |

### 4.1 申请入队（上游）

```
POST /teams/{teamId}/apply
```

```json
{ "roleId": "", "message": "申请留言" }
```

- 满员拒绝申请。
- `当前用户 totalCommittedHours + 团队默认 hours ≤ 24`，否则 `code: 2001`。
- 响应建议返回 `{ "id": "app1", "status": "pending" }` 供后续审核。

### 4.2 我的团队列表（退出后刷新）

```
GET /users/me/teams
```

```json
{
  "items": [
    {
      "id": "team1",
      "name": "极光小队",
      "domain": "AI/ML",
      "role": "执行",
      "hours": 6,
      "members": 5,
      "maxMembers": 8,
      "status": "正常",
      "captainId": "u1"
    }
  ]
}
```

### 4.3 当前用户（配额刷新）

```
GET /users/me
```

```json
{
  "id": "u1",
  "totalCommittedHours": 12,
  "timeRemaining": 12
}
```

---

## 五、权限矩阵

| 接口 | 队长 | 策划 | 普通成员 | 非成员 |
|------|:----:|:----:|:--------:|:------:|
| GET applications | ✅ | ❌ | ❌ | ❌ |
| PUT application review | ✅ | ❌ | ❌ | ❌ |
| PUT task review | ✅ | ✅ | ❌ | ❌ |
| DELETE members/me | ❌* | ✅ | ✅ | ❌ |

\* 队长不应能退出自己创建的团队。

---

## 六、建议验收用例

1. **申请列表**：队长登录 → `GET applications` 仅见本团队 `pending` 项。
2. **通过申请**：申请人原 18h 已承诺，申请 6h 团队 → 通过成功；`GET /users/me` 为 24h；第 25h 申请应 `2001`。
3. **拒绝申请**：状态变 `rejected`，成员数不变，配额不变。
4. **任务通过**：`SUBMITTED` → `approve` → `FINISHED`。
5. **任务驳回**：`SUBMITTED` → `reject` → `EXECUTING`，可再次 `POST reports`。
6. **退出团队**：成员 6h 退出后 `totalCommittedHours` 减 6；`GET /users/me/teams` 无该团队。
7. **队长退出**：`DELETE members/me` 返回业务错误。

---

## 七、前端调用速查（复制给联调）

```text
# 入队申请
GET    /v1/teams/{teamId}/applications
PUT    /v1/teams/{teamId}/applications/{appId}
       Body: { "action": "approve"|"reject", "roleId": "..." }

# 任务审核
PUT    /v1/tasks/{taskId}/review
       Body: { "action": "approve"|"reject", "comment": "" }

# 退出团队
DELETE /v1/teams/{teamId}/members/me

# 操作后前端会刷新
GET    /v1/users/me
GET    /v1/users/me/teams
```

---

## 八、与主文档关系

- 完整 API 目录见 [`docs/API.md`](./API.md)。
- 本文件仅覆盖 **第一阶段闭环**；`GET /teams/{id}/applications` 实现后请同步写入 `API.md` §4.6 之前一节。
