<template>
  <view class="page-wrap page-with-tab">
    <page-background />
    <view class="container">
    <view v-if="team" class="header card">
      <text class="team-name">{{ team.name }}</text>
      <text class="text-muted">{{ team.domain }} · {{ team.members }}/{{ team.maxMembers }}</text>
      <view class="quick flex-row gap-sm">
        <button size="mini" @click="goCollab">集结室</button>
        <button size="mini" @click="goTasks">任务池</button>
      </view>
    </view>

    <view class="tabs flex-row">
      <text
        v-for="t in tabList"
        :key="t.key"
        class="tab"
        :class="{ active: tab === t.key }"
        @click="switchTab(t.key)"
      >{{ t.label }}</text>
    </view>

    <view v-if="tab === 'applications'">
      <view v-for="app in applications" :key="app.id" class="card application">
        <text class="name">{{ app.userName || app.user_name }}</text>
        <text v-if="app.roleName || app.role_name" class="text-muted">
          申请角色：{{ app.roleName || app.role_name }}
        </text>
        <text class="message text-muted">{{ app.message || '（无留言）' }}</text>
        <view class="actions flex-row gap-sm">
          <button size="mini" class="btn-primary mini" @click="reviewApp(app, 'approve')">通过</button>
          <button size="mini" class="warn mini" @click="reviewApp(app, 'reject')">拒绝</button>
        </view>
      </view>
      <EmptyState v-if="!applications.length" title="暂无入队申请" />
    </view>

    <view v-if="tab === 'members'">
      <view v-for="m in members" :key="m.userId" class="card member">
        <text class="name">{{ m.userName || m.user_name }}</text>
        <text class="text-muted">{{ m.roleName || m.role_name }} · {{ m.hours }}h/天</text>
      </view>
      <view v-for="n in emptySlotList" :key="'e' + n" class="card empty-slot">
        <text class="text-muted">虚位以待</text>
      </view>
    </view>

    <view v-if="tab === 'tasks'" class="kanban">
      <view v-for="col in columns" :key="col.status" class="kanban-col">
        <text class="col-title">{{ col.label }}</text>
        <view
          v-for="task in tasksByStatus(col.status)"
          :key="task.id"
          class="card task-mini"
          @click="goReport(task.id)"
        >
          <text>{{ task.title }}</text>
          <TaskStatusTag :status="task.status" />
        </view>
      </view>
    </view>

    <view v-if="tab === 'analytics' && analytics" class="card">
      <view class="metrics flex-row" style="flex-wrap: wrap">
        <view class="metric"><text class="num">{{ analytics.weekFinishedTasks }}</text><text>本周完成</text></view>
        <view class="metric"><text class="num">{{ analytics.avgProgress }}%</text><text>平均进度</text></view>
        <view class="metric"><text class="num">{{ analytics.blockerResolveRate }}%</text><text>卡点解决率</text></view>
        <view class="metric"><text class="num">{{ analytics.onlineMembers }}</text><text>在线成员</text></view>
      </view>
      <text class="section">燃尽趋势</text>
      <view class="burndown">
        <view
          v-for="(v, i) in analytics.burndown"
          :key="i"
          class="bar"
          :style="{ height: v + '%' }"
        />
      </view>
    </view>
    </view>
    <GlassTabBar />
  </view>
</template>

<script setup>
import { ref, computed } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { teamApi } from '@/api'
import { TASK_STATUS_LABEL } from '@/utils/constants'
import TaskStatusTag from '@/components/TaskStatusTag.vue'
import EmptyState from '@/components/EmptyState.vue'

const teamId = ref('')
const team = ref(null)
const members = ref([])
const applications = ref([])
const tasks = ref([])
const analytics = ref(null)
const tab = ref('members')

const tabList = [
  { key: 'members', label: '成员' },
  { key: 'applications', label: '入队申请' },
  { key: 'tasks', label: '任务' },
  { key: 'analytics', label: '分析' },
]

const columns = [
  { status: 'POOLED', label: TASK_STATUS_LABEL.POOLED },
  { status: 'EXECUTING', label: TASK_STATUS_LABEL.EXECUTING },
  { status: 'BLOCKING', label: TASK_STATUS_LABEL.BLOCKING },
  { status: 'SUBMITTED', label: TASK_STATUS_LABEL.SUBMITTED },
]

const emptySlotList = computed(() => {
  const max = team.value?.maxMembers || 8
  const cur = team.value?.members || members.value.length
  const n = Math.max(0, max - cur)
  return Array.from({ length: n }, (_, i) => i)
})

onLoad((q) => {
  teamId.value = q.id || q.teamId || ''
  load()
})

async function load() {
  if (!teamId.value) return
  team.value = await teamApi.detail(teamId.value)
  const mem = await teamApi.members(teamId.value)
  members.value = mem?.members || []
  const taskData = await teamApi.tasks(teamId.value)
  tasks.value = taskData?.items || []
}

function switchTab(key) {
  tab.value = key
  if (key === 'analytics' && !analytics.value) {
    teamApi.analytics(teamId.value).then((d) => { analytics.value = d })
  }
  if (key === 'applications') {
    loadApplications()
  }
}

async function loadApplications() {
  if (!teamId.value) return
  try {
    const data = await teamApi.applications(teamId.value)
    applications.value = data?.items || []
  } catch {
    applications.value = []
  }
}

async function reviewApp(app, action) {
  const title = action === 'approve' ? '通过入队申请' : '拒绝入队申请'
  const content = action === 'approve'
    ? `确认通过「${app.userName || app.user_name}」的申请？`
    : `确认拒绝「${app.userName || app.user_name}」的申请？`
  uni.showModal({
    title,
    content,
    success: async (res) => {
      if (!res.confirm) return
      try {
        await teamApi.reviewApplication(teamId.value, app.id, {
          action,
          roleId: app.roleId || app.role_id || '',
        })
        uni.showToast({ title: action === 'approve' ? '已通过' : '已拒绝', icon: 'success' })
        await loadApplications()
        await load()
      } catch {
        /* toast from request */
      }
    },
  })
}

function tasksByStatus(status) {
  return tasks.value.filter((t) => t.status === status)
}

function goCollab() {
  uni.navigateTo({ url: `/pages/collaboration/index?teamId=${teamId.value}` })
}
function goTasks() {
  uni.navigateTo({ url: `/pages/tasks/index?teamId=${teamId.value}` })
}
function goReport(id) {
  uni.navigateTo({ url: `/pages/report/index?taskId=${id}` })
}
</script>

<style lang="scss" scoped>
.team-name { font-size: $font-title; font-weight: 700; line-height: $line-height-tight; display: block; }
.quick { margin-top: $space-md; gap: $space-sm; }
.tabs { gap: $space-lg; margin: $space-lg 0; }
.tab { font-size: $font-base; color: rgba(255, 255, 255, 0.78); padding-bottom: $space-sm; &.active { color: #fff; font-weight: 600; } }
.application .name { font-size: $font-md; font-weight: 600; display: block; margin-bottom: $space-xs; }
.application .message { display: block; margin: $space-sm 0; font-size: $font-sm; line-height: $line-height-base; }
.application .actions { margin-top: $space-md; }
.application .warn { color: $danger; }
.member .name { font-size: $font-md; font-weight: 600; display: block; margin-bottom: $space-xs; }
.empty-slot { border: 2rpx dashed $border; text-align: center; padding: $space-lg; font-size: $font-sm; }
.kanban { display: flex; overflow-x: auto; gap: $space-md; padding-bottom: $space-sm; }
.kanban-col { min-width: 240rpx; flex-shrink: 0; }
.col-title { font-size: $font-sm; font-weight: 600; display: block; margin-bottom: $space-sm; }
.task-mini { margin-bottom: $space-sm; font-size: $font-sm; line-height: $line-height-base; padding: $space-sm; }
.metrics { gap: $space-md; }
.metric { width: 45%; text-align: center; margin-bottom: $space-md; font-size: $font-sm; }
.num { font-size: $font-xl; font-weight: 700; color: #fff; display: block; margin-bottom: $space-xs; }
.burndown { display: flex; align-items: flex-end; height: 220rpx; gap: $space-sm; margin-top: $space-md; }
.bar { flex: 1; background: $primary; border-radius: 6rpx 6rpx 0 0; min-height: 12rpx; }
.section { font-size: $font-md; font-weight: 600; margin-top: $space-lg; display: block; }
</style>
