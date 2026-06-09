<template>
  <view class="empty">
    <text class="empty-icon">{{ icon }}</text>
    <text class="empty-title">{{ title }}</text>
    <text v-if="desc" class="empty-desc">{{ desc }}</text>
    <button v-if="actionText" class="btn-primary empty-btn" @click="$emit('action')">
      {{ actionText }}
    </button>
  </view>
</template>

<script setup>
defineProps({
  icon: { type: String, default: '📭' },
  title: { type: String, default: '暂无数据' },
  desc: { type: String, default: '' },
  actionText: { type: String, default: '' },
})
defineEmits(['action'])
</script>

<style lang="scss" scoped>
.empty {
  padding: 100rpx $space-xl;
  text-align: center;
}
.empty-icon {
  font-size: 96rpx;
  display: block;
  margin-bottom: $space-md;
}
.empty-title {
  font-size: $font-lg;
  font-weight: 600;
  line-height: $line-height-tight;
  color: #fff;
  display: block;
}
.empty-desc {
  font-size: $font-sm;
  color: rgba(255, 255, 255, 0.78);
  line-height: $line-height-loose;
  margin-top: $space-sm;
  display: block;
}
.empty-btn {
  margin-top: $space-lg;
  width: 60%;
}
</style>
