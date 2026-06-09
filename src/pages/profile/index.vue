<template>
  <view class="page-wrap page-with-tab">
    <page-background />
    <view class="container">
    <view class="tabs flex-row">
      <text
        v-for="t in tabs"
        :key="t.key"
        class="tab"
        :class="{ active: activeTab === t.key }"
        @click="activeTab = t.key"
      >{{ t.label }}</text>
    </view>

    <view v-if="activeTab === 'basic'" class="card">
      <view class="field">
        <text class="field-label">姓名</text>
        <input v-model="form.name" class="form-input" />
      </view>
      <view class="field">
        <text class="field-label">邮箱</text>
        <input v-model="form.email" class="form-input" type="text" />
      </view>
      <view class="field">
        <text class="field-label">手机</text>
        <input v-model="form.phone" class="form-input" type="number" />
      </view>
      <view class="field">
        <text class="field-label">简介</text>
        <textarea v-model="form.bio" class="form-textarea" />
      </view>
      <button class="btn-primary" @click="saveProfile">保存资料</button>
    </view>

    <view v-if="activeTab === 'teams'">
      <TimeQuotaBar :teams="userStore.myTeams" title="24h 分布" />
      <view v-for="t in userStore.myTeams" :key="t.id" class="card" @click="goMgmt(t.id)">
        <text class="name">{{ t.name }}</text>
        <text class="text-muted">{{ t.role }} · {{ t.hours }}h/天</text>
      </view>
      <button class="btn-outline" @click="goSquare">去招募广场</button>
    </view>

    <view v-if="activeTab === 'ability'" class="card">
      <view v-for="item in abilities" :key="item.label" class="ability-row">
        <text class="ability-label">{{ item.label }}</text>
        <view class="ability-bar">
          <view class="ability-fill" :style="{ width: item.val + '%' }" />
        </view>
        <text class="ability-val">{{ item.val }}</text>
      </view>
      <EmptyState v-if="!abilities.length" title="暂无能力数据" />
    </view>

    <view v-if="activeTab === 'security'" class="card">
      <text class="text-muted">改密 / 两步验证等功能为占位，暂未接 API</text>
      <button class="btn-outline logout" @click="handleLogout">退出登录</button>
    </view>

    <view class="footer-bar card">
      <text>{{ userStore.user?.name }}</text>
      <text class="text-muted">{{ userStore.totalCommittedHours }}h / 24h</text>
    </view>
    </view>
    <GlassTabBar />
  </view>
</template>

<script setup>
import { ref, reactive, watch } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { useUserStore } from '@/store/user'
import { useAppStore } from '@/store/app'
import { userApi } from '@/api'
import TimeQuotaBar from '@/components/TimeQuotaBar.vue'
import EmptyState from '@/components/EmptyState.vue'

const userStore = useUserStore()
const appStore = useAppStore()
const activeTab = ref('basic')
const abilities = ref([])
const tabs = [
  { key: 'basic', label: '资料' },
  { key: 'teams', label: '团队' },
  { key: 'ability', label: '能力' },
  { key: 'security', label: '安全' },
]

const form = reactive({
  name: '',
  email: '',
  phone: '',
  bio: '',
})

onShow(async () => {
  if (!userStore.isLoggedIn) {
    uni.reLaunch({ url: '/pages/login/index' })
    return
  }
  await userStore.fetchMe()
  syncForm()
  if (activeTab.value === 'ability') loadAbilities()
})

watch(activeTab, (v) => {
  if (v === 'ability') loadAbilities()
})

function syncForm() {
  const u = userStore.user || {}
  form.name = u.name || ''
  form.email = u.email || ''
  form.phone = u.phone || ''
  form.bio = u.bio || ''
}

async function saveProfile() {
  await userStore.updateProfile({
    name: form.name,
    email: form.email,
    phone: form.phone,
    bio: form.bio,
  })
  uni.showToast({ title: '已保存', icon: 'success' })
}

async function loadAbilities() {
  try {
    const data = await userApi.abilities()
    abilities.value = data?.items || []
  } catch {
    abilities.value = []
  }
}

async function handleLogout() {
  appStore.stopNotificationPoll()
  appStore.disconnectWebSocket()
  await userStore.logout()
  uni.reLaunch({ url: '/pages/login/index' })
}

function goMgmt(id) {
  uni.navigateTo({ url: `/pages/management/index?id=${id}` })
}
function goSquare() {
  uni.reLaunch({ url: '/pages/square/index' })
}
</script>

<style lang="scss" scoped>
.tabs { flex-wrap: wrap; gap: $space-sm; margin-bottom: $space-lg; }
.tab {
  padding: 12rpx 28rpx;
  border-radius: 40rpx;
  font-size: $font-sm;
  line-height: $line-height-tight;
  background: rgba(255, 255, 255, 0.2);
  color: #fff;
  &.active { background: rgba(255, 255, 255, 0.45); color: #fff; font-weight: 600; }
}
.field { margin-bottom: $space-lg; }
.ability-row { display: flex; align-items: center; margin-bottom: $space-md; gap: $space-sm; }
.ability-label { width: 160rpx; font-size: $font-sm; }
.ability-bar { flex: 1; height: 20rpx; background: $border; border-radius: 10rpx; overflow: hidden; }
.ability-fill { height: 100%; background: $primary; }
.ability-val { width: 72rpx; text-align: right; font-size: $font-sm; }
.logout { margin-top: $space-lg; width: 100%; }
.footer-bar { margin-top: $space-lg; }
.name { font-size: $font-md; font-weight: 600; display: block; margin-bottom: $space-xs; }
.btn-outline { width: 100%; margin-top: $space-md; }
</style>
