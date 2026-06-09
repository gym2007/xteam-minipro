<template>
  <view class="page-wrap">
    <page-background />
    <view class="container">
    <view class="card">
      <view class="field">
        <text class="field-label">姓名</text>
        <input v-model="form.name" class="form-input" placeholder="2~30 字符" />
      </view>
      <view class="field">
        <text class="field-label">邮箱</text>
        <input v-model="form.email" class="form-input" type="text" placeholder="user@example.com" />
      </view>
      <view class="field">
        <text class="field-label">密码</text>
        <input v-model="form.password" class="form-input" password placeholder="至少 8 位" />
      </view>
      <view class="field">
        <text class="field-label">个人简介</text>
        <textarea v-model="form.bio" class="form-textarea" placeholder="选填" />
      </view>
      <button class="btn-primary" :loading="loading" @click="handleRegister">注册并登录</button>
    </view>
    </view>
  </view>
</template>

<script setup>
import { reactive, ref } from 'vue'
import { useUserStore } from '@/store/user'
import { useAppStore } from '@/store/app'
const userStore = useUserStore()
const appStore = useAppStore()
const loading = ref(false)
const form = reactive({
  name: '',
  email: '',
  password: '',
  bio: '',
})

function validateForm() {
  const name = form.name.trim()
  const email = form.email.trim()
  if (!name) return '请填写姓名'
  if (name.length < 2 || name.length > 30) return '姓名需 2~30 个字符'
  if (!email) return '请填写邮箱'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return '邮箱格式不正确'
  if (!form.password) return '请填写密码'
  if (form.password.length < 8) return '密码至少 8 位'
  return ''
}

async function handleRegister() {
  const err = validateForm()
  if (err) {
    uni.showToast({ title: err, icon: 'none' })
    return
  }
  loading.value = true
  try {
    await userStore.register({
      name: form.name.trim(),
      email: form.email.trim(),
      password: form.password,
      bio: form.bio.trim(),
    })
    appStore.startNotificationPoll()
    appStore.connectWebSocket()
    uni.reLaunch({ url: '/pages/task-center/index' })
  } finally {
    loading.value = false
  }
}
</script>

<style lang="scss" scoped>
.field { margin-bottom: $space-lg; }
.btn-primary { margin-top: $space-lg; width: 100%; }
</style>
