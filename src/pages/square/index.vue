<template>
  <view class="page-wrap page-with-tab">
    <page-background />
    <view class="container">
    <view class="search-bar card">
      <input v-model="keyword" class="search-input" placeholder="搜索团队名称、方向" @confirm="load" />
      <picker :range="domains" :value="domainIdx" @change="onDomainChange">
        <view class="picker">{{ domains[domainIdx] || '全部领域' }}</view>
      </picker>
      <picker :range="sortLabels" :value="sortIdx" @change="onSortChange">
        <view class="picker">{{ sortLabels[sortIdx] }}</view>
      </picker>
    </view>

    <view v-for="item in items" :key="item.id" class="card square-card">
      <view class="flex-between">
        <text class="domain-tag">{{ item.domain }}</text>
        <text class="slots">剩 {{ item.slots }}/{{ item.maxSlots }} 席</text>
      </view>
      <text class="name">{{ item.name }}</text>
      <text class="desc text-muted">{{ item.desc }}</text>
      <view class="flex-between footer">
        <text class="text-muted">每日 {{ item.hours }}h</text>
        <button
          size="mini"
          class="btn-primary mini"
          :disabled="item.slots === 0"
          @click="openApply(item)"
        >申请加入</button>
      </view>
    </view>
    <EmptyState v-if="!loading && !items.length" title="暂无招募团队" />
    </view>

    <view v-if="showApply" class="modal-mask modal-mask--sheet" @click="showApply = false">
      <view class="modal card modal-sheet" @click.stop>
        <text class="modal-title">申请加入 · {{ applyTeam?.name }}</text>
        <TimeQuotaBar :teams="userStore.myTeams" :extra-hours="applyTeam?.hours || 0" />
        <textarea v-model="applyMessage" class="textarea" placeholder="自我介绍留言" />
        <view class="modal-actions flex-row gap-sm">
          <button class="btn-outline flex-1" @click="showApply = false">取消</button>
          <button class="btn-primary flex-1" @click="submitApply">提交申请</button>
        </view>
      </view>
    </view>
    <GlassTabBar />
  </view>
</template>

<script setup>
import { ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { useUserStore } from '@/store/user'
import { teamApi } from '@/api'
import { DOMAIN_OPTIONS } from '@/utils/constants'
import TimeQuotaBar from '@/components/TimeQuotaBar.vue'
import EmptyState from '@/components/EmptyState.vue'
const userStore = useUserStore()
const items = ref([])
const loading = ref(false)
const keyword = ref('')
const domains = ['全部', ...DOMAIN_OPTIONS]
const domainIdx = ref(0)
const sortKeys = ['new', 'slots', 'hours']
const sortLabels = ['最新', '席位多', '工时少']
const sortIdx = ref(0)
const showApply = ref(false)
const applyTeam = ref(null)
const applyMessage = ref('')

onShow(() => {
  if (!userStore.isLoggedIn) {
    uni.reLaunch({ url: '/pages/login/index' })
    return
  }
  load()
})

async function load() {
  loading.value = true
  try {
    const domain = domainIdx.value === 0 ? '' : domains[domainIdx.value]
    const data = await teamApi.square({
      keyword: keyword.value,
      domain,
      sort: sortKeys[sortIdx.value],
      page: 1,
      pageSize: 20,
    })
    items.value = data?.items || []
  } finally {
    loading.value = false
  }
}

function onDomainChange(e) {
  domainIdx.value = Number(e.detail.value)
  load()
}
function onSortChange(e) {
  sortIdx.value = Number(e.detail.value)
  load()
}

function openApply(team) {
  const q = userStore.checkQuota(team.hours || 0)
  if (!q.allowed) {
    uni.showToast({ title: '24h 工时已满，无法加入', icon: 'none' })
    return
  }
  applyTeam.value = team
  applyMessage.value = ''
  showApply.value = true
}

async function submitApply() {
  const team = applyTeam.value
  if (!team) return
  try {
    await teamApi.apply(team.id, { roleId: '', message: applyMessage.value })
    uni.showToast({ title: '申请已提交', icon: 'success' })
    showApply.value = false
  } catch (e) {
    if (e.code === 2001) {
      uni.showModal({ title: '工时超限', content: e.message || '24h 配额不足', showCancel: false })
    }
  }
}
</script>

<style lang="scss" scoped>
.search-bar { display: flex; flex-direction: column; gap: $space-md; }
.search-input {
  height: $input-height;
  line-height: $input-height;
  padding: 0 $space-md;
  font-size: $font-base;
  border: 2rpx solid $border;
  border-radius: $radius-md;
  color: #fff;
  background: rgba(255, 255, 255, 0.2);
  box-sizing: border-box;
}
.picker {
  padding: $space-md;
  color: #fff;
  background: rgba(255, 255, 255, 0.2);
  border-radius: $radius-md;
  font-size: $font-sm;
  line-height: $line-height-base;
}
.square-card .name { font-size: $font-md; font-weight: 600; display: block; margin: $space-sm 0; line-height: $line-height-tight; }
.domain-tag {
  font-size: $font-xs;
  color: #fff;
  background: rgba(255, 255, 255, 0.25);
  padding: 8rpx 16rpx;
  border-radius: 10rpx;
}
.desc { line-height: $line-height-loose; display: block; margin: $space-sm 0; }
.footer { margin-top: $space-md; }
.mini { margin: 0; height: $btn-height-sm; line-height: $btn-height-sm; font-size: $font-sm; }
.textarea {
  width: 100%;
  min-height: 200rpx;
  padding: $space-md;
  font-size: $font-base;
  line-height: $line-height-loose;
  box-sizing: border-box;
  border: 2rpx solid $border;
  border-radius: $radius-md;
  color: #fff;
  background: rgba(255, 255, 255, 0.2);
  margin: $space-md 0;
}
.modal-actions .flex-1 { flex: 1; }
</style>
