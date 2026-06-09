<template>
  <view class="page-wrap page-with-tab">
    <page-background />
    <view class="container">
    <scroll-view scroll-x class="status-tabs" :show-scrollbar="false">
      <view class="status-tabs-inner">
        <text
          v-for="tab in TASK_TAB_FILTERS"
          :key="tab.key"
          class="status-tab"
          :class="{ active: activeFilter === tab.key }"
          @click="onTabChange(tab.key)"
        >{{ tab.label }}{{ tabCount(tab.key) }}</text>
      </view>
    </scroll-view>

    <view v-if="loading" class="loading text-muted">加载中…</view>

    <view v-for="task in filteredTasks" :key="task.id + task.teamId" class="card task-card" @click="openTask(task)">
      <view class="flex-between">
        <text class="title">{{ task.title }}</text>
        <text :style="{ color: priorityColor(task.priority) }">{{ task.priority }}</text>
      </view>
      <text class="team-name text-muted">{{ task.teamName }}</text>
      <view class="flex-between meta">
        <TaskStatusTag :status="task.status" />
        <text class="text-muted">进度 {{ task.progress ?? 0 }}%</text>
      </view>
      <text v-if="task.deadline" class="deadline text-muted">截止 {{ task.deadline }}</text>
    </view>

    <EmptyState
      v-if="!loading && !filteredTasks.length"
      :title="emptyTitle"
      :desc="userStore.myTeams.length ? '' : '请先加入或创建团队'"
      :action-text="userStore.myTeams.length ? '' : '去招募广场'"
      @action="goSquare"
    />
    </view>
    <GlassTabBar />
  </view>
</template>

<script setup>
import { ref, computed } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { useUserStore } from '@/store/user'
import { teamApi } from '@/api'
import { TASK_TAB_FILTERS, priorityColor } from '@/utils/constants'
import TaskStatusTag from '@/components/TaskStatusTag.vue'
import EmptyState from '@/components/EmptyState.vue'

const userStore = useUserStore()
const tasks = ref([])
const loading = ref(false)
const activeFilter = ref('inProgress')

function matchTab(task, tabKey) {
  const tab = TASK_TAB_FILTERS.find((t) => t.key === tabKey)
  if (!tab || tab.statuses === null) return true
  return tab.statuses.includes(task.status)
}

function tabCount(tabKey) {
  const n = tasks.value.filter((t) => matchTab(t, tabKey)).length
  return n > 0 ? ` ${n}` : ''
}

function onTabChange(key) {
  activeFilter.value = key
}

const filteredTasks = computed(() => tasks.value.filter((t) => matchTab(t, activeFilter.value)))

const emptyTitle = computed(() => {
  const tab = TASK_TAB_FILTERS.find((t) => t.key === activeFilter.value)
  return tab ? `暂无「${tab.label}」任务` : '暂无任务'
})

onShow(async () => {
  if (!userStore.isLoggedIn) {
    uni.reLaunch({ url: '/pages/login/index' })
    return
  }
  await loadAllTasks()
})

async function loadAllTasks() {
  loading.value = true
  try {
    await userStore.fetchMyTeams()
    const all = []
    const teams = userStore.myTeams
    await Promise.all(
      teams.map(async (team) => {
        try {
          const data = await teamApi.tasks(team.id)
          const items = data?.items || []
          items.forEach((t) => {
            all.push({
              ...t,
              teamId: team.id,
              teamName: team.name,
            })
          })
        } catch {
          /* 单团队失败不影响其他 */
        }
      }),
    )
    tasks.value = all
  } finally {
    loading.value = false
  }
}

function openTask(task) {
  if (task.status === 'POOLED') {
    uni.navigateTo({ url: `/pages/tasks/index?teamId=${task.teamId}` })
    return
  }
  uni.navigateTo({ url: `/pages/report/index?taskId=${task.id}` })
}

function goSquare() {
  uni.reLaunch({ url: '/pages/square/index' })
}
</script>

<style lang="scss" scoped>
.status-tabs {
  width: 100%;
  white-space: nowrap;
  margin-bottom: $space-lg;
}
.status-tabs-inner {
  display: inline-flex;
  gap: $space-sm;
  padding: 4rpx 0;
}
.status-tab {
  display: inline-block;
  padding: 14rpx 28rpx;
  border-radius: 40rpx;
  font-size: $font-sm;
  line-height: $line-height-tight;
  background: rgba(255, 255, 255, 0.2);
  color: rgba(255, 255, 255, 0.85);
  flex-shrink: 0;
  &.active {
    background: rgba(255, 255, 255, 0.45);
    color: #fff;
    font-weight: 600;
  }
}
.loading {
  text-align: center;
  padding: $space-xl;
  font-size: $font-sm;
}
.task-card {
  margin-bottom: $space-md;
}
.title {
  font-size: $font-md;
  font-weight: 600;
  line-height: $line-height-tight;
  flex: 1;
  margin-right: $space-sm;
}
.team-name {
  display: block;
  margin: $space-sm 0;
  font-size: $font-sm;
}
.meta {
  margin-top: $space-xs;
}
.deadline {
  display: block;
  margin-top: $space-sm;
  font-size: $font-xs;
}
</style>
