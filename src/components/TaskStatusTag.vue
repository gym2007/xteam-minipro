<template>
  <text class="tag" :class="status">{{ label }}</text>
</template>

<script setup>
import { computed } from 'vue'
import { TASK_STATUS_LABEL } from '@/utils/constants'

const props = defineProps({
  status: { type: String, required: true },
})

const label = computed(() => TASK_STATUS_LABEL[props.status] || props.status)
</script>

<style lang="scss" scoped>
.tag {
  font-size: $font-xs;
  line-height: $line-height-tight;
  padding: 8rpx 16rpx;
  border-radius: 10rpx;
  &.POOLED { background: #e7f5ff; color: #1971c2; }
  &.EXECUTING { background: #e6fcf5; color: #099268; }
  &.BLOCKING { background: #fff4e6; color: #e67700; }
  &.SUBMITTED { background: #f3f0ff; color: #6741d9; }
  &.FINISHED { background: #f1f3f5; color: #495057; }
  &.CANCELLED { background: #fff5f5; color: #c92a2a; }
}
</style>
