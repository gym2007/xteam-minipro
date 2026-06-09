<template>
  <view class="page-wrap page-with-tab">
    <page-background />
    <view class="container">
    <view class="toolbar flex-between">
      <text class="title">消息通知</text>
      <text v-if="appStore.unreadCount" class="link" @click="markAll">全部已读</text>
    </view>

    <view
      v-for="n in appStore.notifications"
      :key="n.id"
      class="card notify-item"
      :class="{ unread: !n.read }"
      @click="openNotify(n)"
    >
      <view class="flex-between">
        <text class="notify-title">{{ n.title }}</text>
        <text v-if="!n.read" class="dot" />
      </view>
      <text class="content text-muted">{{ n.content }}</text>
      <text class="time text-muted">{{ formatDate(n.createdAt) }}</text>
    </view>

    <EmptyState v-if="!appStore.notifications.length" title="暂无通知" icon="🔔" />
    </view>
    <GlassTabBar />
  </view>
</template>

<script setup>
import { onShow } from '@dcloudio/uni-app'
import { useAppStore } from '@/store/app'
import { goTab, isTabPath } from '@/utils/tabBar'
import EmptyState from '@/components/EmptyState.vue'

const appStore = useAppStore()

onShow(() => {
  appStore.fetchNotifications()
})

function formatDate(s) {
  if (!s) return ''
  return String(s).replace('T', ' ').slice(0, 16)
}

async function markAll() {
  await appStore.markAllRead()
  uni.showToast({ title: '已全部标为已读', icon: 'success' })
}

async function openNotify(n) {
  if (!n.read) {
    await appStore.markRead([n.id])
  }
  if (n.link) {
    const path = mapLink(n.link)
    if (path.startsWith('/pages')) {
      if (isTabPath(path)) {
        goTab(path)
      } else {
        uni.navigateTo({ url: path })
      }
    }
  }
}

/** Web 路由转小程序路径 */
function mapLink(link) {
  const map = {
    '/app/dashboard': '/pages/dashboard/index',
    '/app/square': '/pages/square/index',
    '/app/my-teams': '/pages/my-teams/index',
    '/app/profile': '/pages/profile/index',
    '/app/create': '/pages/create-team/index',
  }
  if (map[link]) return map[link]
  const mgmt = link.match(/\/app\/management\/(.+)/)
  if (mgmt) return `/pages/management/index?id=${mgmt[1]}`
  const tasks = link.match(/\/app\/tasks\/(.+)/)
  if (tasks) return `/pages/tasks/index?teamId=${tasks[1]}`
  const collab = link.match(/\/app\/collaboration\/(.+)/)
  if (collab) return `/pages/collaboration/index?teamId=${collab[1]}`
  const report = link.match(/\/app\/report\/(.+)/)
  if (report) return `/pages/report/index?taskId=${report[1]}`
  return link
}
</script>

<style lang="scss" scoped>
.toolbar { margin-bottom: $space-lg; }
.title {
  color: #fff; font-size: $font-title; font-weight: 700; line-height: $line-height-tight; }
.link { color: #fff; font-size: $font-sm; text-decoration: underline; }
.notify-item.unread { border-left: 8rpx solid $primary; }
.notify-title { font-weight: 600; font-size: $font-md; line-height: $line-height-tight; }
.content { display: block; margin: $space-sm 0; font-size: $font-sm; line-height: $line-height-loose; }
.time { font-size: $font-xs; }
.dot {
  width: 16rpx;
  height: 16rpx;
  background: $danger;
  border-radius: 50%;
}
</style>
