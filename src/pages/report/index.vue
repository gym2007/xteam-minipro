<template>
  <view class="page-wrap page-with-tab">
    <page-background />
    <view class="container">
    <view v-if="task" class="card">
      <text class="task-title">{{ task.title }}</text>
      <view class="flex-row gap-sm">
        <text :style="{ color: priorityColor(task.priority) }">{{ task.priority }}</text>
        <TaskStatusTag :status="task.status" />
        <text class="text-muted">当前 {{ task.progress ?? 0 }}%</text>
      </view>
    </view>

    <view class="card section">
      <text class="field-label">今日进度 {{ form.progress }}%</text>
      <slider
        :min="minProgress"
        :max="100"
        :value="form.progress"
        activeColor="#4f6ef7"
        @change="form.progress = $event.detail.value"
      />
    </view>

    <view class="card section">
      <view class="field flex-between">
        <text class="field-label">实际工时</text>
        <input v-model.number="form.actualHours" class="num-input" type="digit" />
      </view>
      <view class="field flex-between">
        <text class="field-label">承诺工时</text>
        <input v-model.number="form.commitHours" class="num-input" type="digit" />
      </view>
      <text v-if="form.actualHours > form.commitHours" class="text-warning warn">
        实际工时大于承诺工时
      </text>
    </view>

    <view class="card section">
      <text class="field-label">进展描述</text>
      <textarea
        v-model="form.description"
        class="form-textarea"
        maxlength="500"
        placeholder="最多 500 字"
      />
      <text class="text-muted count">{{ form.description.length }}/500</text>
    </view>

    <view class="card section">
      <view class="flex-between">
        <text class="field-label">标记卡点</text>
        <switch :checked="form.blockerFlag" color="#4f6ef7" @change="form.blockerFlag = $event.detail.value" />
      </view>
      <template v-if="form.blockerFlag">
        <input v-model="form.blocker.title" class="form-input" placeholder="卡点标题" />
        <textarea v-model="form.blocker.desc" class="form-textarea" placeholder="详细描述" />
        <picker :range="PRIORITY_OPTIONS" @change="form.blocker.priority = PRIORITY_OPTIONS[$event.detail.value]">
          <view class="picker">优先级：{{ form.blocker.priority }} — {{ priorityHint }}</view>
        </picker>
        <label class="flex-row gap-sm">
          <switch :checked="form.blocker.needCollab" @change="form.blocker.needCollab = $event.detail.value" />
          <text>申请转为协助任务</text>
        </label>
      </template>
    </view>

    <view v-if="task?.logs?.length" class="card">
      <text class="section-title">历史上报</text>
      <view v-for="log in task.logs" :key="log.id" class="log-item">
        <text>{{ log.progress }}% · {{ formatDate(log.createdAt) }}</text>
        <text class="text-muted">{{ log.description }}</text>
      </view>
    </view>

    <view class="actions">
      <button class="btn-outline" @click="saveDraft">保存草稿</button>
      <button class="btn-primary" :loading="loading" @click="submit">正式提交</button>
    </view>
    </view>
    <GlassTabBar />
  </view>
</template>

<script setup>
import { ref, reactive, computed } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { taskApi } from '@/api'
import { PRIORITY_OPTIONS, priorityColor } from '@/utils/constants'
import TaskStatusTag from '@/components/TaskStatusTag.vue'

const taskId = ref('')
const task = ref(null)
const loading = ref(false)
const minProgress = ref(0)

const form = reactive({
  progress: 0,
  actualHours: 0,
  commitHours: 0,
  description: '',
  blockerFlag: false,
  blocker: {
    title: '',
    desc: '',
    priority: 'P3',
    needCollab: false,
  },
})

const priorityHint = computed(() => {
  const p = form.blocker.priority
  if (p === 'P1') return '全员强提醒，建议进集结室'
  if (p === 'P2') return '通知队长和策划'
  return '站内红点提示'
})

onLoad((q) => {
  taskId.value = q.taskId || ''
  load()
})

async function load() {
  if (!taskId.value) return
  task.value = await taskApi.detail(taskId.value)
  const p = task.value.progress ?? 0
  minProgress.value = p
  form.progress = p
}

function formatDate(s) {
  if (!s) return ''
  return String(s).slice(0, 10)
}

function buildPayload(draft) {
  return {
    progress: form.progress,
    actualHours: Number(form.actualHours) || 0,
    commitHours: Number(form.commitHours) || 0,
    description: form.description,
    blockerFlag: form.blockerFlag,
    draft,
    blocker: form.blockerFlag ? { ...form.blocker } : undefined,
  }
}

async function saveDraft() {
  loading.value = true
  try {
    await taskApi.saveDraft(taskId.value, buildPayload(true))
    uni.showToast({ title: '草稿已保存', icon: 'success' })
  } finally {
    loading.value = false
  }
}

async function submit() {
  if (form.progress < minProgress.value) {
    uni.showToast({ title: `进度不能低于 ${minProgress.value}%`, icon: 'none' })
    return
  }
  if (form.blockerFlag && !form.blocker.title) {
    uni.showToast({ title: '请填写卡点标题', icon: 'none' })
    return
  }
  loading.value = true
  try {
    await taskApi.submitReport(taskId.value, buildPayload(false))
    uni.showToast({ title: '提交成功', icon: 'success' })
    setTimeout(() => uni.reLaunch({ url: '/pages/task-center/index' }), 800)
  } finally {
    loading.value = false
  }
}
</script>

<style lang="scss" scoped>
.task-title { font-size: $font-lg; font-weight: 700; display: block; margin-bottom: $space-md; line-height: $line-height-tight; }
.section { margin-bottom: $space-lg; }
.num-input {
  width: 140rpx;
  height: 72rpx;
  line-height: 72rpx;
  text-align: right;
  font-size: $font-base;
  border-bottom: 2rpx solid $border;
}
.warn { font-size: $font-sm; display: block; margin-top: $space-sm; }
.count { text-align: right; display: block; margin-top: $space-sm; }
.picker {
  padding: $space-md;
  color: #fff;
  background: rgba(255, 255, 255, 0.2);
  border-radius: $radius-md;
  margin-top: $space-md;
  font-size: $font-sm;
}
.log-item { padding: $space-md 0; border-bottom: 1rpx solid $border; font-size: $font-sm; line-height: $line-height-loose; }
.actions { display: flex; gap: $space-md; margin-top: $space-lg; }
.actions button { flex: 1; }
</style>
