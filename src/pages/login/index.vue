<template>
  <view class="page-wrap">
    <page-background />
    <view class="login-page">
    <view class="hero">
      <text class="logo">X-team</text>
      <text class="subtitle">精英小队 · 24h 能量协作</text>
    </view>
    <view class="form card">
      <view class="field">
        <text class="field-label">邮箱</text>
        <input v-model="email" class="form-input" type="text" placeholder="demo@xteam.io" />
      </view>
      <view class="field">
        <text class="field-label">密码</text>
        <input v-model="password" class="form-input" password placeholder="至少 8 位" />
      </view>
      <label class="remember flex-row gap-sm">
        <switch :checked="remember" color="#4f6ef7" @change="remember = $event.detail.value" />
        <text>记住我</text>
      </label>
      <button class="btn-primary submit" :loading="loading" @click="handleLogin">登录</button>
      <view class="links">
        <text class="link" @click="goRegister">注册账号</text>
      </view>
    </view>
    </view>
  </view>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useUserStore } from '@/store/user'
import { useAppStore } from '@/store/app'

const userStore = useUserStore()
const appStore = useAppStore()
const email = ref('')
const password = ref('')
const remember = ref(false)
const loading = ref(false)

onMounted(async () => {
  if (await userStore.restoreSession()) {
    uni.reLaunch({ url: '/pages/task-center/index' })
  }
})

async function handleLogin() {
  if (!email.value || !password.value) {
    uni.showToast({ title: '请填写邮箱和密码', icon: 'none' })
    return
  }
  loading.value = true
  try {
    await userStore.login(email.value, password.value, remember.value)
    appStore.startNotificationPoll()
    appStore.connectWebSocket()
    uni.reLaunch({ url: '/pages/task-center/index' })
  } catch {
    /* toast in request */
  } finally {
    loading.value = false
  }
}

function goRegister() {
  uni.navigateTo({ url: '/pages/register/index' })
}
</script>

<style lang="scss" scoped>
.login-page {
  position: relative;
  z-index: 1;
  min-height: 100vh;
  background: transparent;
  padding: 140rpx $container-padding-x 80rpx;
}
.hero {
  margin-bottom: $space-xl;
}
.logo {
  font-size: 64rpx;
  font-weight: 700;
  color: #fff;
  line-height: $line-height-tight;
  display: block;
}
.subtitle {
  font-size: $font-base;
  color: rgba(255, 255, 255, 0.85);
  margin-top: $space-sm;
  line-height: $line-height-base;
  display: block;
}
.form {
  margin: 0;
}
.field {
  margin-bottom: $space-lg;
}
.remember {
  margin-bottom: $space-lg;
  font-size: $font-sm;
}
.submit {
  width: 100%;
}
.links {
  display: flex;
  justify-content: flex-end;
  margin-top: $space-lg;
}
.link {
  color: #fff;
  font-size: $font-sm;
  text-decoration: underline;
}
</style>
