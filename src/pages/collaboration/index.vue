<template>
  <view class="page-wrap page-with-tab">
    <page-background />
    <view class="collab-page">
    <view v-if="hasP1" class="p1-bar">⚠️ P1 紧急卡点待处理</view>

    <view class="main">
      <scroll-view scroll-y class="chat-panel" :scroll-top="scrollTop" scroll-with-animation>
        <view v-for="msg in messages" :key="msg.id" class="msg" :class="{ system: msg.isSystem }">
          <text class="sender">{{ msg.senderName || '系统' }}</text>
          <text class="content">{{ stripHtml(msg.content) }}</text>
          <text class="time text-muted">{{ formatTime(msg.createdAt) }}</text>
        </view>
      </scroll-view>

      <view class="side-panel">
        <text class="side-title">卡点列表</text>
        <scroll-view scroll-y class="blocker-list">
          <view
            v-for="b in blockers"
            :key="b.id"
            class="blocker-item"
            :class="{ active: currentBlocker?.id === b.id }"
            @click="currentBlocker = b"
          >
            <text :style="{ color: priorityColor(b.priority) }">{{ b.priority }}</text>
            <text class="b-title">{{ b.title }}</text>
          </view>
          <EmptyState v-if="!blockers.length" title="暂无未解决卡点" icon="✅" />
        </scroll-view>
        <view v-if="currentBlocker" class="blocker-actions">
          <button size="mini" @click="showSolve = true">标记解决</button>
          <button size="mini" @click="convertBlocker">转协助任务</button>
        </view>

        <text class="side-title">成员</text>
        <view v-for="m in members" :key="m.userId" class="member-row">
          <text>{{ m.userName || m.user_name }}</text>
          <text class="dot">●</text>
        </view>
      </view>
    </view>

    <view class="input-bar">
      <input v-model="inputText" class="chat-input" placeholder="输入消息…" confirm-type="send" @confirm="sendMsg" />
      <button size="mini" class="btn-primary send-btn" @click="sendMsg">发送</button>
    </view>

    </view>

    <view v-if="showSolve" class="modal-mask modal-mask--center" @click="showSolve = false">
      <view class="modal card modal-panel" @click.stop>
        <text class="modal-title">解决卡点</text>
        <textarea v-model="solution" class="textarea" placeholder="解决方案描述" />
        <label class="flex-row gap-sm">
          <switch :checked="saveToWiki" @change="saveToWiki = $event.detail.value" />
          <text>同步知识库</text>
        </label>
        <button class="btn-primary" @click="solveBlocker">确认解决</button>
      </view>
    </view>
    <GlassTabBar />
  </view>
</template>

<script setup>
import { ref, computed, onUnmounted } from 'vue'
import { onLoad, onShow, onHide } from '@dcloudio/uni-app'
import { teamApi, blockerApi } from '@/api'
import { useAppStore } from '@/store/app'
import { onWsEvent } from '@/utils/ws'
import { priorityColor } from '@/utils/constants'
import EmptyState from '@/components/EmptyState.vue'

const appStore = useAppStore()
const teamId = ref('')
const messages = ref([])
const blockers = ref([])
const members = ref([])
const currentBlocker = ref(null)
const inputText = ref('')
const scrollTop = ref(0)
const showSolve = ref(false)
const solution = ref('')
const saveToWiki = ref(true)
let pollTimer = null
let unsubChat = null

const hasP1 = computed(() => blockers.value.some((b) => b.priority === 'P1'))

onLoad((q) => {
  teamId.value = q.teamId || ''
})

onShow(() => {
  if (!teamId.value) return
  appStore.connectWebSocket(teamId.value)
  loadAll()
  startPoll()
  unsubChat = onWsEvent('chat:message', (msg) => {
    if (!messages.value.find((m) => m.id === msg.id)) {
      messages.value.push(msg)
      scrollTop.value = 99999
    }
  })
})

onHide(() => {
  stopPoll()
  unsubChat?.()
})

onUnmounted(() => {
  stopPoll()
  unsubChat?.()
})

async function loadAll() {
  await Promise.all([loadChat(), loadBlockers(), loadMembers()])
}

async function loadChat() {
  try {
    const data = await teamApi.chat(teamId.value, { limit: 50 })
    messages.value = data?.messages || []
    scrollTop.value = 99999
  } catch {
    /* ignore */
  }
}

async function loadBlockers() {
  const data = await teamApi.blockers(teamId.value, { solved: false })
  blockers.value = data?.items || []
  if (!currentBlocker.value && blockers.value.length) {
    currentBlocker.value = blockers.value[0]
  }
}

async function loadMembers() {
  const data = await teamApi.members(teamId.value)
  members.value = data?.members || []
}

function startPoll() {
  stopPoll()
  pollTimer = setInterval(loadChat, 5000)
}

function stopPoll() {
  if (pollTimer) {
    clearInterval(pollTimer)
    pollTimer = null
  }
}

function stripHtml(html) {
  return String(html || '').replace(/<[^>]+>/g, '')
}

function formatTime(s) {
  if (!s) return ''
  return String(s).slice(11, 16) || String(s).slice(0, 16)
}

async function sendMsg() {
  const content = inputText.value.trim()
  if (!content) return
  await teamApi.sendChat(teamId.value, {
    content,
    blockerId: currentBlocker.value?.id,
  })
  inputText.value = ''
}

async function solveBlocker() {
  if (!currentBlocker.value || !solution.value) {
    uni.showToast({ title: '请填写解决方案', icon: 'none' })
    return
  }
  await blockerApi.solve(currentBlocker.value.id, {
    solution: solution.value,
    saveToWiki: saveToWiki.value,
  })
  showSolve.value = false
  solution.value = ''
  currentBlocker.value = null
  await loadBlockers()
  uni.showToast({ title: '卡点已解决', icon: 'success' })
}

async function convertBlocker() {
  if (!currentBlocker.value) return
  const d = new Date()
  d.setDate(d.getDate() + 1)
  const deadline = d.toISOString().slice(0, 10)
  await blockerApi.convert(currentBlocker.value.id, { assigneeId: '', deadline })
  uni.showToast({ title: '已转为任务池任务', icon: 'success' })
  await loadBlockers()
}
</script>

<style lang="scss" scoped>
.collab-page {
  display: flex;
  flex-direction: column;
  height: calc(100vh - 120rpx - env(safe-area-inset-bottom));
  min-height: 0;
  background: transparent;
}
.p1-bar {
  background: $danger;
  color: #fff;
  text-align: center;
  padding: $space-md;
  font-size: $font-sm;
  line-height: $line-height-base;
}
.main {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  padding: $space-md;
  gap: $space-md;
}
.chat-panel {
  flex: 1;
  background: $bg-card;
  backdrop-filter: blur(16rpx) saturate(140%);
  -webkit-backdrop-filter: blur(16rpx) saturate(140%);
  border: 1rpx solid $bg-card-border;
  border-radius: $radius-lg;
  padding: $space-md;
  min-height: 320rpx;
}
.msg {
  margin-bottom: $space-md;
  &.system .content { color: $text-muted; font-style: italic; }
}
.sender { font-size: $font-xs; color: rgba(255, 255, 255, 0.92); display: block; margin-bottom: $space-xs; }
.content { font-size: $font-base; line-height: $line-height-loose; display: block; margin: $space-xs 0; }
.time { font-size: $font-xs; }
.side-panel {
  background: $bg-card;
  backdrop-filter: blur(16rpx) saturate(140%);
  -webkit-backdrop-filter: blur(16rpx) saturate(140%);
  border: 1rpx solid $bg-card-border;
  border-radius: $radius-lg;
  padding: $space-md;
  max-height: 400rpx;
}
.side-title { font-size: $font-md; font-weight: 600; display: block; margin: $space-sm 0; }
.blocker-list { max-height: 180rpx; }
.blocker-item {
  padding: $space-md;
  border-radius: $radius-md;
  margin-bottom: $space-sm;
  background: rgba(255, 255, 255, 0.15);
  &.active { border: 2rpx solid rgba(255, 255, 255, 0.7); }
}
.b-title { font-size: $font-sm; margin-left: $space-sm; line-height: $line-height-base; }
.blocker-actions { margin: $space-md 0; display: flex; gap: $space-sm; }
.member-row {
  display: flex;
  justify-content: space-between;
  padding: $space-sm 0;
  font-size: $font-sm;
  line-height: $line-height-base;
}
.dot { color: $success; font-size: $font-xs; }
.input-bar {
  display: flex;
  padding: $space-md;
  gap: $space-sm;
  background: $bg-card;
  backdrop-filter: blur(16rpx) saturate(140%);
  -webkit-backdrop-filter: blur(16rpx) saturate(140%);
  border-top: 1rpx solid $bg-card-border;
}
.chat-input {
  flex: 1;
  height: $input-height;
  line-height: $input-height;
  border: 2rpx solid $border;
  border-radius: $radius-md;
  padding: 0 $space-md;
  font-size: $font-base;
  box-sizing: border-box;
}
.send-btn { margin: 0; height: $btn-height-sm; line-height: $btn-height-sm; font-size: $font-sm; }
.textarea {
  width: 100%;
  min-height: 200rpx;
  padding: $space-md;
  font-size: $font-base;
  line-height: $line-height-loose;
  border: 2rpx solid $border;
  border-radius: $radius-md;
  box-sizing: border-box;
  margin-bottom: $space-md;
}
</style>
