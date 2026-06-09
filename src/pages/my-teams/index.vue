<template>
  <view class="page-wrap page-with-tab">
    <page-background />
    <view class="container">
    <view class="tabs flex-row">
      <text class="tab" :class="{ active: tab === 'owned' }" @click="tab = 'owned'">我创建的</text>
      <text class="tab" :class="{ active: tab === 'joined' }" @click="tab = 'joined'">我加入的</text>
    </view>
    <button class="btn-primary create-btn" @click="goCreate">+ 创建团队</button>

    <view v-for="t in filteredTeams" :key="t.id" class="card team-item">
      <view class="flex-between">
        <text class="name">{{ t.name }}</text>
        <text class="role text-muted">{{ t.role }}</text>
      </view>
      <text class="text-muted">{{ t.domain }} · {{ t.members }}/{{ t.maxMembers }} · {{ t.hours }}h/天</text>
      <view class="actions flex-row gap-sm">
        <button v-if="isCaptain(t, userStore.userId)" size="mini" @click="goMgmt(t.id)">管理</button>
        <button size="mini" @click="goTasks(t.id)">任务池</button>
        <button size="mini" @click="goCollab(t.id)">集结室</button>
        <button v-if="!isCaptain(t, userStore.userId)" size="mini" class="warn" @click="leaveTeam(t)">退出</button>
      </view>
    </view>
    <EmptyState
      v-if="!filteredTeams.length"
      :title="tab === 'owned' ? '暂无创建的团队' : '暂无加入的团队'"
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
import { isCaptain } from '@/utils/constants'
import EmptyState from '@/components/EmptyState.vue'
const userStore = useUserStore()
const tab = ref('owned')

const filteredTeams = computed(() => {
  const list = userStore.myTeams
  return list.filter((t) => {
    const owned = isCaptain(t, userStore.userId)
    return tab.value === 'owned' ? owned : !owned
  })
})

onShow(async () => {
  if (!userStore.isLoggedIn) {
    uni.reLaunch({ url: '/pages/login/index' })
    return
  }
  await userStore.fetchMyTeams()
})

function goMgmt(id) {
  uni.navigateTo({ url: `/pages/management/index?id=${id}` })
}
function goTasks(id) {
  uni.navigateTo({ url: `/pages/tasks/index?teamId=${id}` })
}
function goCollab(id) {
  uni.navigateTo({ url: `/pages/collaboration/index?teamId=${id}` })
}
function goCreate() {
  uni.navigateTo({ url: '/pages/create-team/index' })
}

function leaveTeam(t) {
  uni.showModal({
    title: '退出团队',
    content: `确认退出「${t.name}」？将释放该团队占用的 ${t.hours || 0}h/天 配额。`,
    success: async (res) => {
      if (!res.confirm) return
      try {
        await teamApi.leave(t.id)
        uni.showToast({ title: '已退出团队', icon: 'success' })
        await userStore.fetchMyTeams()
        await userStore.fetchMe()
      } catch {
        /* toast from request */
      }
    },
  })
}
</script>

<style lang="scss" scoped>
.tabs { margin-bottom: $space-lg; gap: $space-lg; }
.tab {
  font-size: $font-md;
  color: rgba(255, 255, 255, 0.78);
  padding-bottom: $space-sm;
  &.active { color: #fff; border-bottom: 6rpx solid #fff; font-weight: 600; }
}
.name { font-size: $font-md; font-weight: 600; line-height: $line-height-tight; margin-bottom: $space-xs; display: block; }
.actions { margin-top: $space-md; flex-wrap: wrap; gap: $space-sm; }
.warn { color: $danger; }
.create-btn { margin-bottom: $space-lg; width: 100%; }
</style>
