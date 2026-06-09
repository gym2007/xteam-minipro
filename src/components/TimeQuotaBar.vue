<template>
  <view class="quota-bar">
    <view class="quota-header flex-between">
      <text class="quota-title">{{ title }}</text>
      <text class="quota-value" :class="{ danger: remaining < 4 }">
        剩余 {{ remaining }}h / 24h
      </text>
    </view>
    <view class="quota-track">
      <view
        v-for="(seg, i) in segments"
        :key="i"
        class="quota-seg"
        :style="{ width: seg.percent + '%', background: seg.color }"
      />
    </view>
    <view v-if="showLegend && segments.length" class="quota-legend">
      <text v-for="(seg, i) in segments" :key="i" class="legend-item">
        {{ seg.label }} {{ seg.hours }}h
      </text>
    </view>
  </view>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  teams: { type: Array, default: () => [] },
  extraHours: { type: Number, default: 0 },
  title: { type: String, default: '24h 能量预算' },
  showLegend: { type: Boolean, default: true },
})

const colors = ['#4f6ef7', '#12b886', '#f59f00', '#845ef7', '#22b8cf', '#ff6b6b']

const used = computed(() =>
  props.teams.reduce((s, t) => s + (t.hours || 0), 0) + (props.extraHours || 0),
)

const remaining = computed(() => Math.max(0, 24 - used.value))

const segments = computed(() => {
  const list = props.teams.map((t, i) => ({
    label: t.name,
    hours: t.hours || 0,
    percent: ((t.hours || 0) / 24) * 100,
    color: colors[i % colors.length],
  }))
  if (props.extraHours > 0) {
    list.push({
      label: '本次申请',
      hours: props.extraHours,
      percent: (props.extraHours / 24) * 100,
      color: '#fa5252',
    })
  }
  const free = 24 - used.value
  if (free > 0) {
    list.push({
      label: '可用',
      hours: free,
      percent: (free / 24) * 100,
      color: '#e8ecf4',
    })
  }
  return list
})
</script>

<style lang="scss" scoped>
.quota-bar {
  margin: $space-md 0;
}
.quota-title {
  font-size: $font-md;
  font-weight: 600;
  line-height: $line-height-tight;
}
.quota-value {
  font-size: $font-sm;
  color: #fff;
  &.danger {
    color: #ffb3b3;
  }
}
.quota-track {
  display: flex;
  height: 20rpx;
  border-radius: 10rpx;
  overflow: hidden;
  margin-top: $space-sm;
  background: $border;
}
.quota-seg {
  height: 100%;
}
.quota-legend {
  margin-top: $space-sm;
  display: flex;
  flex-wrap: wrap;
  gap: $space-sm;
}
.legend-item {
  font-size: $font-xs;
  color: rgba(255, 255, 255, 0.78);
  line-height: $line-height-base;
}
</style>
