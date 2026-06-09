<template>
  <view class="page-wrap page-with-tab">
    <page-background />
    <view class="container">
    <view class="header flex-between">
      <view>
        <text class="greeting">你好，{{ userStore.user?.name || '队员' }}</text>
        <text class="sub text-muted">今日紧急卡点 {{ dash?.activeBlockersCount ?? 0 }} 个</text>
      </view>
      <view class="notify-btn" @click="goNotify">
        🔔
        <text v-if="appStore.unreadCount" class="badge">{{ appStore.unreadCount }}</text>
      </view>
    </view>

    <view v-if="hasP1" class="p1-banner card" @click="goCollab">
      <text class="p1-text">⚠️ 存在 P1 紧急卡点，点击进入集结室</text>
    </view>

    <view class="card energy-card">
      <view class="flex-between">
        <text class="card-title">24h 能量余额</text>
        <text :class="['hours', { danger: timeRemaining < 4 }]">{{ timeRemaining }}h</text>
      </view>
      <TimeQuotaBar :teams="userStore.myTeams" :show-legend="true" />
    </view>

    <view class="section-title">活跃小队</view>
    <view v-if="teams.length" class="team-list">
      <view v-for="t in teams" :key="t.id" class="card team-card">
        <view class="flex-between team-card-head">
          <view class="team-info" @click="goManagement(t.id)">
            <view class="flex-between">
              <text class="team-name">{{ t.name }}</text>
              <text class="role text-muted">{{ t.role }}</text>
            </view>
            <text class="domain text-muted">{{ t.domain }} · {{ t.members }}/{{ t.maxMembers }}人</text>
          </view>
          <button size="mini" class="btn-outline mini create-task-btn" @click.stop="goCreateTask(t.id)">
            创建任务
          </button>
        </view>
        <view class="progress-row" @click="goManagement(t.id)">
          <text class="text-muted">每日 {{ t.hours }}h</text>
          <text v-if="t.status !== '正常'" class="text-danger">{{ t.status }}</text>
        </view>
      </view>
    </view>
    <EmptyState v-else title="暂无团队" action-text="去招募广场" @action="goSquare" />

    <view class="section-title flex-between">
      <text>我的活跃任务</text>
      <text class="link" @click="goTasks">全部</text>
    </view>
    <view v-if="tasks.length">
      <view v-for="task in tasks" :key="task.id" class="card task-row flex-between">
        <view>
          <text class="task-title">{{ task.title }}</text>
          <view class="flex-row gap-sm">
            <text :style="{ color: priorityColor(task.priority) }">{{ task.priority }}</text>
            <text class="text-muted">{{ task.progress }}%</text>
          </view>
        </view>
        <button size="mini" class="btn-outline mini" @click.stop="goReport(task.id)">上报</button>
      </view>
    </view>
    <EmptyState v-else title="暂无进行中任务" icon="✅" />

    </view>
    <GlassTabBar />
  </view>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { useUserStore } from '@/store/user'
import { useAppStore } from '@/store/app'
import { dashboardApi } from '@/api'
import { priorityColor } from '@/utils/constants'
import TimeQuotaBar from '@/components/TimeQuotaBar.vue'
import EmptyState from '@/components/EmptyState.vue'

const userStore = useUserStore()
const appStore = useAppStore()
const dash = ref(null)

const timeRemaining = computed(() => userStore.timeRemaining)
const teams = computed(() => dash.value?.myTeams || userStore.myTeams)
const tasks = computed(() => dash.value?.recentTasks || [])
const hasP1 = computed(() =>
  teams.value.some((t) => t.status?.includes('P1')),
)

onMounted(checkAuth)
onShow(load)

function checkAuth() {
  if (!userStore.isLoggedIn) {
    uni.reLaunch({ url: '/pages/login/index' })
  }
}

async function load() {
  if (!userStore.isLoggedIn) return
  try {
    await userStore.fetchMyTeams()
    dash.value = await dashboardApi.get()
  } catch {
    /* handled */
  }
}

function goNotify() {
  uni.navigateTo({ url: '/pages/notifications/index' })
}
function goSquare() {
  uni.reLaunch({ url: '/pages/square/index' })
}
function goCreateTask(teamId) {
  if (!teamId) return
  uni.navigateTo({ url: `/pages/create-task/index?teamId=${teamId}` })
}
function goManagement(id) {
  uni.navigateTo({ url: `/pages/management/index?id=${id}` })
}
function goTasks() {
  const id = userStore.myTeams[0]?.id
  if (!id) {
    uni.showToast({ title: '请先加入团队', icon: 'none' })
    return
  }
  uni.navigateTo({ url: `/pages/tasks/index?teamId=${id}` })
}
function goReport(taskId) {
  uni.navigateTo({ url: `/pages/report/index?taskId=${taskId}` })
}
function goCollab() {
  const t = teams.value.find((x) => x.status?.includes('P1')) || userStore.myTeams[0]
  if (t) uni.navigateTo({ url: `/pages/collaboration/index?teamId=${t.id}` })
}
</script>

<style lang="scss" scoped>
.greeting { font-size: $font-title; font-weight: 700; line-height: $line-height-tight; display: block; }
.sub { display: block; margin-top: $space-sm; font-size: $font-sm; }
.notify-btn { position: relative; font-size: 48rpx; padding: $space-sm; }
.badge {
  position: absolute;
  top: 0;
  right: -8rpx;
  background: $danger;
  color: #fff;
  font-size: 20rpx;
  min-width: 32rpx;
  height: 32rpx;
  line-height: 32rpx;
  text-align: center;
  border-radius: 16rpx;
}
.p1-banner {
  background: rgba(255, 255, 255, 0.2);
  backdrop-filter: blur(16rpx);
  -webkit-backdrop-filter: blur(16rpx);
  border: 2rpx solid rgba(255, 120, 120, 0.85);
}
.p1-text { color: #fff; font-weight: 600; }
.card-title { font-weight: 600; }
.hours { font-size: $font-xl; font-weight: 700; color: #fff; &.danger { color: #ffb3b3; } }
.team-card { margin-bottom: $space-sm; }
.team-card-head { align-items: flex-start; gap: $space-sm; }
.team-info { flex: 1; min-width: 0; }
.team-name { font-size: $font-md; font-weight: 600; line-height: $line-height-tight; }
.create-task-btn {
  flex-shrink: 0;
  margin: 0;
  padding: 0 16rpx;
  height: $btn-height-sm;
  line-height: $btn-height-sm;
  font-size: $font-xs;
}
.progress-row {
  display: flex;
  justify-content: space-between;
  margin-top: $space-sm;
}
.task-title { font-size: $font-base; display: block; margin-bottom: $space-sm; line-height: $line-height-base; }
.mini { padding: 0 $space-md; height: $btn-height-sm; line-height: $btn-height-sm; font-size: $font-sm; }
.link { color: #fff; font-size: $font-sm; text-decoration: underline; }
.section-title {
  font-size: $font-lg;
  font-weight: 600;
  margin: $space-lg 0 $space-md;
}
</style>
