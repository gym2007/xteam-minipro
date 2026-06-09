/** 底部主导航页（与 pages.json 原 tabBar 一致） */
export const TAB_PATHS = [
  '/pages/dashboard/index',
  '/pages/square/index',
  '/pages/task-center/index',
  '/pages/my-teams/index',
  '/pages/profile/index',
]

/** 子页面对应高亮的 Tab 下标 */
const SUB_PAGE_TAB = {
  'pages/create-team/index': 3,
  'pages/management/index': 3,
  'pages/collaboration/index': 3,
  'pages/tasks/index': 2,
  'pages/create-task/index': 2,
  'pages/report/index': 2,
  'pages/notifications/index': 0,
}

export function resolveTabIndex(route) {
  const key = (route || '').replace(/^\//, '')
  const full = `/${key}`
  const idx = TAB_PATHS.indexOf(full)
  if (idx >= 0) return idx
  return SUB_PAGE_TAB[key] ?? 0
}

export function isTabPath(path) {
  const url = path.startsWith('/') ? path : `/${path}`
  return TAB_PATHS.includes(url.split('?')[0])
}

/** 切换主导航；Tab 页用 reLaunch，子页用 navigateTo */
export function goTab(path) {
  const url = path.startsWith('/') ? path : `/${path}`
  const base = url.split('?')[0]
  if (TAB_PATHS.includes(base)) {
    uni.reLaunch({ url: base })
  } else {
    uni.navigateTo({ url })
  }
}
