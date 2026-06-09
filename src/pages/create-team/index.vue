<template>
  <view class="page-wrap page-with-tab">
    <page-background />
    <view class="container">
    <view class="card">
      <text class="section">基本信息</text>
      <view class="field">
        <text class="label">团队名称</text>
        <input v-model="form.name" class="form-input" placeholder="必填" />
      </view>
      <picker :range="DOMAIN_OPTIONS" @change="form.domain = DOMAIN_OPTIONS[$event.detail.value]">
        <view class="picker">领域：{{ form.domain || '请选择' }}</view>
      </picker>
      <picker :range="typeLabels" @change="form.type = TEAM_TYPES[$event.detail.value].value">
        <view class="picker">类型：{{ typeLabel }}</view>
      </picker>
      <textarea v-model="form.desc" class="form-textarea" placeholder="团队简介" />
    </view>

    <view class="card">
      <text class="section">愿景规划</text>
      <textarea v-model="form.plan" class="form-textarea" placeholder="3个月规划（至少30字）" />
      <view class="tags">
        <text
          v-for="s in SKILL_PRESETS"
          :key="s"
          class="tag"
          :class="{ active: form.skillTags.includes(s) }"
          @click="toggleTag(s)"
        >{{ s }}</text>
      </view>
    </view>

    <view class="card">
      <view class="flex-between">
        <text class="section">角色配额（总席位≤8）</text>
        <text class="text-muted">已用 {{ totalSlots }}/8</text>
      </view>
      <view v-for="(r, i) in form.roles" :key="i" class="role-row">
        <input v-model="r.name" class="form-input sm" placeholder="角色名" />
        <input v-model.number="r.slots" class="form-input sm" type="number" placeholder="名额" />
        <input v-model.number="r.hours" class="form-input sm" type="digit" placeholder="工时/h" />
        <text class="del" @click="removeRole(i)">×</text>
      </view>
      <button size="mini" @click="addRole">+ 添加角色</button>
    </view>

    <view class="card">
      <text class="section">招募设置</text>
      <radio-group @change="form.recruitMode = $event.detail.value">
        <label><radio value="open" :checked="form.recruitMode === 'open'" /> 公开广场</label>
        <label><radio value="invite" :checked="form.recruitMode === 'invite'" /> 仅邀请</label>
      </radio-group>
      <label class="review">
        <switch :checked="form.requireReview" @change="form.requireReview = $event.detail.value" />
        入队需队长审核
      </label>
    </view>

    <button class="btn-outline" @click="saveDraft">保存草稿（仅本地提示）</button>
    <button class="btn-primary" :loading="loading" @click="submit">创建团队</button>
    </view>
    <GlassTabBar />
  </view>
</template>

<script setup>
import { reactive, computed, ref } from 'vue'
import { teamApi } from '@/api'
import { DOMAIN_OPTIONS, TEAM_TYPES, SKILL_PRESETS } from '@/utils/constants'
import { MAX_TEAM_SLOTS } from '@/utils/config'

const loading = ref(false)
const form = reactive({
  name: '',
  domain: DOMAIN_OPTIONS[0],
  type: 'product',
  desc: '',
  plan: '',
  skillTags: [],
  roles: [{ name: '策划', slots: 1, hours: 4 }, { name: '执行', slots: 2, hours: 6 }],
  recruitMode: 'open',
  requireReview: true,
})

const typeLabels = TEAM_TYPES.map((t) => t.label)
const typeLabel = computed(() => TEAM_TYPES.find((t) => t.value === form.type)?.label || '')
const totalSlots = computed(() => form.roles.reduce((s, r) => s + (Number(r.slots) || 0), 0))

function toggleTag(s) {
  const i = form.skillTags.indexOf(s)
  if (i >= 0) form.skillTags.splice(i, 1)
  else form.skillTags.push(s)
}
function addRole() {
  form.roles.push({ name: '', slots: 1, hours: 4 })
}
function removeRole(i) {
  if (form.roles.length > 1) form.roles.splice(i, 1)
}

function saveDraft() {
  uni.showToast({ title: '草稿已保存（仅前端模拟）', icon: 'none' })
}

async function submit() {
  if (!form.name) {
    uni.showToast({ title: '请填写团队名称', icon: 'none' })
    return
  }
  if ((form.plan || '').length < 30) {
    uni.showToast({ title: '规划至少30字', icon: 'none' })
    return
  }
  if (totalSlots.value > MAX_TEAM_SLOTS) {
    uni.showToast({ title: '总席位不能超过8', icon: 'none' })
    return
  }
  loading.value = true
  try {
    const team = await teamApi.create({ ...form })
    uni.showToast({ title: '创建成功', icon: 'success' })
    uni.redirectTo({ url: `/pages/management/index?id=${team.id}` })
  } finally {
    loading.value = false
  }
}
</script>

<style lang="scss" scoped>
.section { font-size: $font-lg; font-weight: 600; display: block; margin-bottom: $space-md; }
.field { margin-bottom: $space-md; }
.picker {
  padding: $space-md;
  margin-bottom: $space-sm;
  width: 100%;
  box-sizing: border-box;
  border: 2rpx solid $border;
  border-radius: $radius-md;
  color: #fff;
  background: rgba(255, 255, 255, 0.2);
  font-size: $font-sm;
  line-height: $line-height-base;
}
.role-row { display: flex; gap: $space-sm; align-items: center; margin-bottom: $space-md; }
.form-input.sm { flex: 1; margin: 0; height: 80rpx; line-height: 80rpx; font-size: $font-sm; }
.del { font-size: 40rpx; color: $danger; padding: 0 $space-sm; }
.tags { display: flex; flex-wrap: wrap; gap: $space-sm; margin-top: $space-sm; }
.tag {
  padding: 12rpx 24rpx;
  color: #fff;
  background: rgba(255, 255, 255, 0.2);
  border-radius: 32rpx;
  font-size: $font-sm;
  &.active { background: rgba(255, 255, 255, 0.45); color: #fff; }
}
.review { display: flex; align-items: center; gap: $space-sm; margin-top: $space-md; font-size: $font-sm; }
.btn-primary, .btn-outline { width: 100%; margin-top: $space-md; }
</style>
