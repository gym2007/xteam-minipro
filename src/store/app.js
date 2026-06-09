import { defineStore } from 'pinia'
import { notificationApi } from '@/api'
import { connectWebSocket, disconnectWebSocket, onWsEvent } from '@/utils/ws'

export const useAppStore = defineStore('app', {
  state: () => ({
    notifications: [],
    unreadCount: 0,
    p1Alert: null,
    wsTeamId: null,
    pollTimer: null,
    wsUnsubs: [],
  }),

  actions: {
    async fetchNotifications() {
      try {
        const data = await notificationApi.list()
        this.notifications = data?.items || []
        this.unreadCount = data?.unreadCount ?? this.notifications.filter((n) => !n.read).length
      } catch {
        /* ignore */
      }
    },

    startNotificationPoll() {
      this.fetchNotifications()
      if (this.pollTimer) return
      this.pollTimer = setInterval(() => this.fetchNotifications(), 60000)
    },

    stopNotificationPoll() {
      if (this.pollTimer) {
        clearInterval(this.pollTimer)
        this.pollTimer = null
      }
    },

    connectWebSocket(teamId) {
      this.wsTeamId = teamId || null
      disconnectWebSocket()
      this.wsUnsubs.forEach((fn) => fn())
      this.wsUnsubs = []

      connectWebSocket(teamId)

      this.wsUnsubs.push(
        onWsEvent('blocker:p1', (data) => {
          this.p1Alert = data
          uni.showModal({
            title: 'P1 紧急卡点',
            content: data?.title || '需要全员集结',
            confirmText: '进入集结室',
            cancelText: '稍后',
            success: (res) => {
              if (res.confirm && data?.teamId) {
                uni.navigateTo({ url: `/pages/collaboration/index?teamId=${data.teamId}` })
              }
            },
          })
        }),
        onWsEvent('blocker:p2', (data) => {
          uni.showToast({ title: `P2 卡点: ${data?.title || ''}`, icon: 'none', duration: 3000 })
        }),
        onWsEvent('blocker:solved', () => {
          this.p1Alert = null
        }),
        onWsEvent('team:member_joined', async () => {
          const { useUserStore } = await import('@/store/user')
          useUserStore().fetchMyTeams()
        }),
      )
    },

    disconnectWebSocket() {
      disconnectWebSocket()
      this.wsUnsubs.forEach((fn) => fn())
      this.wsUnsubs = []
    },

    dismissP1() {
      this.p1Alert = null
    },

    async markAllRead() {
      await notificationApi.read({ all: true })
      this.notifications = this.notifications.map((n) => ({ ...n, read: true }))
      this.unreadCount = 0
    },

    async markRead(ids) {
      await notificationApi.read({ ids })
      this.notifications = this.notifications.map((n) =>
        ids.includes(n.id) ? { ...n, read: true } : n,
      )
      this.unreadCount = Math.max(0, this.unreadCount - ids.length)
    },
  },
})
