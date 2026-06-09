<template>
  <view class="page-wrap page-with-tab">
    <page-background />
    <view class="container">
    <view class="stats flex-row">
      <view v-for="s in statCards" :key="s.key" class="stat card" @click="filterStatus = s.key">
        <text class="stat-num">{{ s.count }}</text>
        <text class="stat-label">{{ s.label }}</text>
      </view>
    </view>

    <view class="filters flex-row gap-sm">
      <text
        v-for="f in statusFilters"
        :key="f.value"
        class="filter-chip"
        :class="{ active: filterStatus === f.value }"
        @click="filterStatus = f.value"
      >{{ f.label }}</text>
    </view>

    <view v-for="task in filteredTasks" :key="task.id" class="card task-card">
      <view class="flex-between">
        <text class="title">{{ task.title }}</text>
        <text :style="{ color: priorityColor(task.priority) }">{{ task.priority }}</text>
      </view>
      <view class="flex-between meta">
        <TaskStatusTag :status="task.status" />
        <text class="text-muted">{{ task.progress ?? 0 }}%</text>
      </view>
      <view class="actions flex-row gap-sm">
        <button
          v-if="task.status === 'POOLED'"
          size="mini"
          class="btn-primary mini"
          @click="claimTask(task)"
        >领取</button>
        <template v-if="task.status === 'SUBMITTED' && canReview">
          <button size="mini" class="btn-primary mini" @click="reviewTask(task, 'approve')">通过</button>
          <button size="mini" class="warn mini" @click="reviewTask(task, 'reject')">驳回</button>
        </template>
        <button v-else size="mini" @click="goReport(task.id)">上报</button>
      </view>
    </view>
    <EmptyState v-if="!loading && !filteredTasks.length" title="暂无任务" />
    </view>

    <view v-if="canCreate" class="fab">
      <button class="btn-primary" @click="showCreate = true">拆解新任务</button>
    </view>

    <view v-if="showCreate" class="modal-mask modal-mask--center" @click="showCreate = false">
      <view class="modal card modal-panel" @click.stop>
        <text class="modal-title">拆解新任务</text>
        <input v-model="newTask.title" class="form-input" placeholder="任务标题" />
        <picker :range="PRIORITY_OPTIONS" @change="newTask.priority = PRIORITY_OPTIONS[$event.detail.value]">
          <view class="picker">优先级：{{ newTask.priority }}</view>
        </picker>
        <picker mode="date" @change="newTask.deadline = $event.detail.value">
          <view class="picker">截止：{{ newTask.deadline || '选择日期' }}</view>
        </picker>
        <textarea v-model="newTask.desc" class="form-textarea" placeholder="详情与验收标准" />
        <button class="btn-primary" @click="createTask">创建</button>
      </view>
    </view>
    <GlassTabBar />
  </view>
</template>

<script setup>
import { ref, reactive, computed } from 'vue'
import { onLoad, onShow } from '@dcloudio/uni-app'
import { teamApi } from '@/api'
import { taskApi } from '@/api'
import { TASK_STATUS, TASK_STATUS_LABEL, PRIORITY_OPTIONS, priorityColor, isCaptain } from '@/utils/constants'
import { useUserStore } from '@/store/user'
import TaskStatusTag from '@/components/TaskStatusTag.vue'
import EmptyState from '@/components/EmptyState.vue'

const userStore = useUserStore()
const teamId = ref('')
const tasks = ref([])
const loading = ref(false)
const filterStatus = ref('')
const showCreate = ref(false)
const newTask = reactive({
  title: '',
  priority: 'P3',
  deadline: '',
  desc: '',
})

const statusFilters = [
  { value: '', label: '全部' },
  ...Object.entries(TASK_STATUS_LABEL).map(([value, label]) => ({ value, label })),
]

const statCards = computed(() => [
  { key: '', label: '全部', count: tasks.value.length },
  { key: TASK_STATUS.EXECUTING, label: '执行中', count: countBy(TASK_STATUS.EXECUTING) },
  { key: TASK_STATUS.BLOCKING, label: '卡点中', count: countBy(TASK_STATUS.BLOCKING) },
  { key: TASK_STATUS.POOLED, label: '任务池', count: countBy(TASK_STATUS.POOLED) },
])

const filteredTasks = computed(() => {
  if (!filterStatus.value) return tasks.value
  return tasks.value.filter((t) => t.status === filterStatus.value)
})

const currentTeam = computed(() => userStore.myTeams.find((t) => t.id === teamId.value))

const canCreate = computed(() => {
  const team = currentTeam.value
  return team && (isCaptain(team, userStore.userId) || team.role === '策划')
})

const canReview = computed(() => {
  const team = currentTeam.value
  return team && (isCaptain(team, userStore.userId) || team.role === '策划')
})

function countBy(status) {
  return tasks.value.filter((t) => t.status === status).length
}

onLoad((q) => {
  teamId.value = q.teamId || ''
})

onShow(async () => {
  await userStore.fetchMyTeams()
  load()
})

async function load() {
  if (!teamId.value) {
    uni.showToast({ title: '缺少团队 ID', icon: 'none' })
    return
  }
  loading.value = true
  try {
    const data = await teamApi.tasks(teamId.value, filterStatus.value ? { status: filterStatus.value } : {})
    tasks.value = data?.items || []
  } finally {
    loading.value = false
  }
}

async function claimTask(task) {
  await taskApi.claim(task.id)
  uni.showToast({ title: '已领取', icon: 'success' })
  load()
}

async function reviewTask(task, action) {
  const title = action === 'approve' ? '通过任务' : '驳回任务'
  const content = action === 'approve'
    ? `确认通过「${task.title}」？`
    : `确认驳回「${task.title}」？执行人将需重新上报。`
  uni.showModal({
    title,
    content,
    success: async (res) => {
      if (!res.confirm) return
      try {
        await taskApi.review(task.id, { action, comment: '' })
        uni.showToast({ title: action === 'approve' ? '已通过' : '已驳回', icon: 'success' })
        load()
      } catch {
        /* toast from request */
      }
    },
  })
}

async function createTask() {
  if (!newTask.title) {
    uni.showToast({ title: '请填写标题', icon: 'none' })
    return
  }
  await teamApi.createTask(teamId.value, { ...newTask })
  showCreate.value = false
  newTask.title = ''
  newTask.desc = ''
  uni.showToast({ title: '已创建', icon: 'success' })
  load()
}

function goReport(id) {
  uni.navigateTo({ url: `/pages/report/index?taskId=${id}` })
}
</script>

<style lang="scss" scoped>
.stats { gap: $space-sm; margin-bottom: $space-lg; flex-wrap: wrap; }
.stat { flex: 1; min-width: 160rpx; text-align: center; padding: $space-md; }
.stat-num { font-size: $font-xl; font-weight: 700; color: #fff; display: block; margin-bottom: $space-xs; }
.stat-label { font-size: $font-xs; color: rgba(255, 255, 255, 0.78); }
.filter-chip {
  padding: 12rpx 28rpx;
  border-radius: 40rpx;
  background: rgba(255, 255, 255, 0.2);
  color: #fff;
  font-size: $font-sm;
  &.active { background: rgba(255, 255, 255, 0.45); color: #fff; font-weight: 600; }
}
.filters { flex-wrap: wrap; margin-bottom: $space-lg; gap: $space-sm; }
.title { font-size: $font-md; font-weight: 600; line-height: $line-height-tight; }
.meta { margin: $space-sm 0; }
.actions { margin-top: $space-md; }
.warn { color: $danger; }
.mini { margin: 0; height: $btn-height-sm; line-height: $btn-height-sm; font-size: $font-sm; }
.fab {
  position: fixed;
  bottom: calc(#{$tab-bar-height} + #{$space-lg});
  left: $container-padding-x;
  right: $container-padding-x;
  z-index: 100;
}
/* #ifdef H5 */
.fab {
  bottom: calc(#{$tab-bar-height-h5} + #{$space-lg});
}
/* #endif */
.picker {
  padding: $space-md;
  background: rgba(255, 255, 255, 0.2);
  color: #fff;
  border-radius: $radius-md;
  font-size: $font-sm;
  margin-bottom: $space-sm;
}
</style>
