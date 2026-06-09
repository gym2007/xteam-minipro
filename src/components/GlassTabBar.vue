<template>
  <view class="tab-bar-root">
    <!-- #ifdef H5 -->
    <teleport to="body">
    <!-- #endif -->
      <view class="tab-bar-outer">
        <view class="tab-bar-glass">
          <view
            v-for="(item, index) in tabs"
            :key="item.path"
            class="tab-item"
            :class="{ active: current === index }"
            @click="onTap(index)"
          >
            <image
              class="tab-icon"
              :src="current === index ? item.selectedIcon : item.icon"
              mode="aspectFit"
            />
            <text class="tab-text">{{ item.text }}</text>
          </view>
        </view>
      </view>
    <!-- #ifdef H5 -->
    </teleport>
    <!-- #endif -->
  </view>
</template>

<script setup>
import { ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { TAB_PATHS, resolveTabIndex } from '@/utils/tabBar'

// #ifdef H5
import { onMounted, onUnmounted, watch } from 'vue'
// #endif

const props = defineProps({
  /** 可选：手动指定当前 Tab；不传则根据路由自动识别 */
  index: { type: Number, default: -1 },
})

const current = ref(0)

const tabs = [
  { path: TAB_PATHS[0], text: '首页', icon: '/static/tab/home.png', selectedIcon: '/static/tab/home-active.png' },
  { path: TAB_PATHS[1], text: '广场', icon: '/static/tab/square.png', selectedIcon: '/static/tab/square-active.png' },
  { path: TAB_PATHS[2], text: '任务', icon: '/static/tab/task.png', selectedIcon: '/static/tab/task-active.png' },
  { path: TAB_PATHS[3], text: '团队', icon: '/static/tab/team.png', selectedIcon: '/static/tab/team-active.png' },
  { path: TAB_PATHS[4], text: '我的', icon: '/static/tab/user.png', selectedIcon: '/static/tab/user-active.png' },
]

function getRouteKey() {
  const pages = getCurrentPages()
  const pageRoute = pages[pages.length - 1]?.route || ''
  if (pageRoute) return pageRoute.replace(/^\//, '')

  // #ifdef H5
  const hash = typeof window !== 'undefined' ? window.location.hash : ''
  const m = hash.match(/#\/(pages\/[^?]+)/)
  if (m) return m[1]
  const pathname = typeof window !== 'undefined' ? window.location.pathname : ''
  const pm = pathname.match(/\/(pages\/[^/]+\/index)/)
  if (pm) return pm[1]
  // #endif

  return ''
}

function syncCurrent() {
  if (props.index >= 0) {
    current.value = props.index
    return
  }
  current.value = resolveTabIndex(getRouteKey())
}

onShow(syncCurrent)
syncCurrent()

// #ifdef H5
function onHashChange() {
  syncCurrent()
}

onMounted(() => {
  window.addEventListener('hashchange', onHashChange)
  syncCurrent()
})

onUnmounted(() => {
  window.removeEventListener('hashchange', onHashChange)
})

watch(
  () => (typeof window !== 'undefined' ? window.location.hash : ''),
  () => syncCurrent(),
)
// #endif

function onTap(index) {
  if (index === current.value) return
  uni.reLaunch({ url: tabs[index].path })
}
</script>

<style lang="scss" scoped>
.tab-bar-root {
  width: 100%;
  height: 0;
  overflow: visible;
}

.tab-bar-outer {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  width: 100%;
  z-index: 9999;
  padding: 0;
  padding-bottom: env(safe-area-inset-bottom);
  pointer-events: none;
  box-sizing: border-box;
}

.tab-bar-glass {
  pointer-events: auto;
  display: flex;
  flex-direction: row;
  align-items: stretch;
  justify-content: stretch;
  width: 100%;
  padding: 20rpx 0 calc(12rpx + env(safe-area-inset-bottom));
  box-sizing: border-box;
  background: rgba(255, 255, 255, 0.92);
  backdrop-filter: blur(40rpx) saturate(160%);
  -webkit-backdrop-filter: blur(40rpx) saturate(160%);
  border-radius: 32rpx 32rpx 0 0;
  border: 1rpx solid rgba(255, 255, 255, 0.85);
  border-bottom: none;
  box-shadow: 0 -8rpx 40rpx rgba(0, 80, 90, 0.12);
}

.tab-item {
  flex: 1;
  flex-basis: 0;
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 12rpx 0;
  min-height: 96rpx;
  cursor: pointer;
}

.tab-icon {
  width: 48rpx;
  height: 48rpx;
  margin-bottom: 6rpx;
  opacity: 0.55;
}

.tab-text {
  font-size: 26rpx;
  line-height: 1.35;
  color: $tabbar-color;
}

.tab-item.active .tab-icon {
  opacity: 1;
}

.tab-item.active .tab-text {
  color: $tabbar-selected;
  font-weight: 600;
}

/* #ifdef H5 */
.tab-bar-glass {
  border-radius: 16px 16px 0 0;
  padding: 10px 0 calc(8px + env(safe-area-inset-bottom));
}

.tab-item {
  min-height: 48px;
}

.tab-icon {
  width: 24px;
  height: 24px;
}

.tab-text {
  font-size: 12px;
}
/* #endif */
</style>
