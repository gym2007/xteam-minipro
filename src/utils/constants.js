export const TASK_STATUS = {
  POOLED: 'POOLED',
  EXECUTING: 'EXECUTING',
  BLOCKING: 'BLOCKING',
  SUBMITTED: 'SUBMITTED',
  FINISHED: 'FINISHED',
}

export const TASK_STATUS_LABEL = {
  POOLED: '任务池',
  EXECUTING: '执行中',
  BLOCKING: '卡点中',
  SUBMITTED: '待审核',
  FINISHED: '已完成',
  CANCELLED: '已取消',
}

/** 任务 Tab 页顶部筛选（展示顺序） */
export const TASK_TAB_FILTERS = [
  { key: 'notStarted', label: '未开始', statuses: ['POOLED'] },
  { key: 'inProgress', label: '进行中', statuses: ['EXECUTING', 'BLOCKING'] },
  { key: 'done', label: '已完成', statuses: ['FINISHED', 'SUBMITTED'] },
  { key: 'cancelled', label: '已取消', statuses: ['CANCELLED'] },
  { key: 'all', label: '全部', statuses: null },
]

export const PRIORITY_OPTIONS = ['P1', 'P2', 'P3']

export const TEAM_TYPES = [
  { value: 'opensource', label: '开源' },
  { value: 'product', label: '商业' },
  { value: 'research', label: '学术' },
  { value: 'hobby', label: '兴趣' },
]

export const DOMAIN_OPTIONS = ['AI/ML', 'Web', '移动', '游戏', '数据', '其他']

export const SKILL_PRESETS = [
  'Vue', 'React', 'Node.js', 'Python', 'Go', 'Java',
  'UI/UX', '产品', '测试', '运维', 'ML', '小程序',
]

export function isCaptain(team, userId) {
  if (!team) return false
  return team.role === '队长'
    || team.role === 'captain'
    || team.captainId === userId
}

export function priorityColor(p) {
  if (p === 'P1') return '#fa5252'
  if (p === 'P2') return '#f59f00'
  return '#868e96'
}
