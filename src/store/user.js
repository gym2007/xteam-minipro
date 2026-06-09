import { defineStore } from 'pinia'
import { authApi, userApi } from '@/api'
import { setToken, clearToken } from '@/utils/request'

export const useUserStore = defineStore('user', {
  state: () => ({
    user: null,
    myTeams: [],
    loading: false,
  }),

  getters: {
    isLoggedIn: (s) => !!s.user,
    timeRemaining: (s) => s.user?.timeRemaining ?? 24,
    totalCommittedHours: (s) => s.user?.totalCommittedHours ?? 0,
    userId: (s) => s.user?.id,
  },

  actions: {
    async restoreSession() {
      const token = uni.getStorageSync('xteam_token')
      if (!token) return false
      try {
        await this.fetchMe()
        await this.fetchMyTeams()
        return true
      } catch {
        clearToken()
        this.user = null
        return false
      }
    },

    async fetchMe() {
      const user = await userApi.me()
      this.user = user
      return user
    },

    async fetchMyTeams() {
      const data = await userApi.teams()
      this.myTeams = data?.items || data || []
      return this.myTeams
    },

    async login(email, password, remember = false) {
      this.loading = true
      try {
        const data = await authApi.login({ email, password, remember })
        setToken(data.token)
        this.user = data.user
        await this.fetchMyTeams()
        return data
      } finally {
        this.loading = false
      }
    },

    async register(form) {
      this.loading = true
      try {
        const data = await authApi.register(form)
        setToken(data.token)
        this.user = data.user
        await this.fetchMyTeams()
        return data
      } finally {
        this.loading = false
      }
    },

    async logout() {
      try {
        await authApi.logout()
      } catch {
        /* ignore */
      }
      clearToken()
      this.user = null
      this.myTeams = []
    },

    async updateProfile(payload) {
      const user = await userApi.update(payload)
      this.user = user
      return user
    },

    checkQuota(additionalHours) {
      const used = this.myTeams.reduce((sum, t) => sum + (t.hours || 0), 0)
      return {
        used,
        remaining: 24 - used,
        allowed: used + additionalHours <= 24,
      }
    },
  },
})
