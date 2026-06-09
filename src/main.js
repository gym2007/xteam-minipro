import { createSSRApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import GlassTabBar from '@/components/GlassTabBar.vue'
import PageBackground from '@/components/PageBackground.vue'

export function createApp() {
  const app = createSSRApp(App)
  app.use(createPinia())
  app.component('GlassTabBar', GlassTabBar)
  app.component('glass-tab-bar', GlassTabBar)
  app.component('page-background', PageBackground)
  return { app }
}
