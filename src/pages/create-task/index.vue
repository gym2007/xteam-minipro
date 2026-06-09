<template>
  <view class="page-wrap page-with-tab">
    <page-background />
    <view class="container">
      <view class="card">
        <view class="field">
          <text class="field-label">所属团队</text>
          <picker
            :range="teamNames"
            :value="teamIndex"
            :disabled="teams.length <= 1"
            @change="onTeamChange"
          >
            <view class="picker">{{ currentTeam?.name || '请选择团队' }}</view>
          </picker>
        </view>

        <view class="field">
          <text class="field-label">任务标题</text>
          <input v-model="form.title" class="form-input" placeholder="必填" />
        </view>

        <view class="field">
          <text class="field-label">优先级</text>
          <picker :range="PRIORITY_OPTIONS" @change="form.priority = PRIORITY_OPTIONS[$event.detail.value]">
            <view class="picker">当前：{{ form.priority }}</view>
          </picker>
        </view>

        <view class="field">
          <text class="field-label">截止日期</text>
          <picker mode="date" @change="form.deadline = $event.detail.value">
            <view class="picker">{{ form.deadline || '选择日期' }}</view>
          </picker>
        </view>

        <view class="field">
          <text class="field-label">任务详情</text>
          <textarea v-model="form.desc" class="form-textarea" placeholder="详情与验收标准" />
        </view>

        <button class="btn-primary" :loading="loading" @click="submit">创建任务</button>
      </view>
    </view>
    <GlassTabBar />
  </view>
</template>

<script setup>
import { ref, reactive, computed } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { useUserStore } from '@/store/user'
import { teamApi } from '@/api'
import { PRIORITY_OPTIONS } from '@/utils/constants'

const userStore = useUserStore()
const teams = ref([])
const teamIndex = ref(0)
const loading = ref(false)

const form = reactive({
  title: '',
  priority: 'P3',
  deadline: '',
  desc: '',
})

const teamNames = computed(() => teams.value.map((t) => t.name))
const currentTeam = computed(() => teams.value[teamIndex.value])

onLoad(async (q) => {
  await userStore.fetchMyTeams()
  teams.value = userStore.myTeams
  if (!teams.value.length) {
    uni.showToast({ title: '请先加入团队', icon: 'none' })
    setTimeout(() => uni.navigateBack(), 800)
    return
  }
  if (q.teamId) {
    const idx = teams.value.findIndex((t) => String(t.id) === String(q.teamId))
    if (idx >= 0) teamIndex.value = idx
  }
})

function onTeamChange(e) {
  teamIndex.value = Number(e.detail.value)
}

async function submit() {
  const team = currentTeam.value
  if (!team) {
    uni.showToast({ title: '请选择团队', icon: 'none' })
    return
  }
  if (!form.title.trim()) {
    uni.showToast({ title: '请填写任务标题', icon: 'none' })
    return
  }
  loading.value = true
  try {
    await teamApi.createTask(team.id, {
      title: form.title.trim(),
      priority: form.priority,
      deadline: form.deadline,
      desc: form.desc,
    })
    uni.showToast({ title: '已创建', icon: 'success' })
    setTimeout(() => {
      uni.navigateTo({ url: `/pages/tasks/index?teamId=${team.id}` })
    }, 600)
  } finally {
    loading.value = false
  }
}
</script>

<style lang="scss" scoped>
.field {
  margin-bottom: $space-lg;
}
.picker {
  padding: $space-md;
  border: 2rpx solid $border;
  border-radius: $radius-md;
  color: #fff;
  background: rgba(255, 255, 255, 0.2);
  font-size: $font-sm;
  line-height: $line-height-base;
}
.btn-primary {
  width: 100%;
  margin-top: $space-md;
}
</style>
