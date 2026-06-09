<script setup>
import { onLaunch, onShow, onHide } from '@dcloudio/uni-app'
import { useUserStore } from '@/store/user'
import { useAppStore } from '@/store/app'

const userStore = useUserStore()
const appStore = useAppStore()

onLaunch(() => {
  userStore.restoreSession().then(() => {
    if (userStore.isLoggedIn) {
      appStore.startNotificationPoll()
      appStore.connectWebSocket()
    }
  })
})

onShow(() => {
  if (userStore.isLoggedIn) {
    appStore.connectWebSocket()
  }
})

onHide(() => {
  appStore.disconnectWebSocket()
})
</script>

<style lang="scss">
@import './uni.scss';

page,
uni-page,
uni-page-wrapper,
uni-page-body {
  min-height: 100%;
  /* 渐变只由 PageBackground 绘制一层，避免与 page / 窗口色叠加偏红 */
  background-color: $page-gradient-bottom !important;
  background-image: none !important;
  color: $text-primary;
  font-size: $font-base;
  line-height: $line-height-base;
  box-sizing: border-box;
}

/* #ifdef H5 */
html,
body,
#app {
  background-color: $page-gradient-bottom;
  background-image: none;
}

uni-page-body {
  min-height: 100vh;
  background: transparent !important;
}
/* #endif */

scroll-view {
  background: transparent !important;
}

.page-wrap {
  position: relative;
  min-height: 100vh;
  width: 100%;
}

.container {
  position: relative;
  z-index: 1;
  min-height: 100vh;
  padding: $container-padding-y $container-padding-x;
  padding-bottom: calc(#{$container-padding-y} + env(safe-area-inset-bottom));
  background: transparent;
}

/* 带底部导航的页面：内容区止于导航栏上沿 */
.page-with-tab .container {
  padding-bottom: calc(#{$container-padding-y} + #{$tab-bar-height});
}

/* 弹窗层级高于固定导航，底部留出导航高度 */
.modal-mask {
  position: fixed;
  left: 0;
  right: 0;
  top: 0;
  bottom: 0;
  z-index: 10050;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  box-sizing: border-box;
  padding-bottom: $tab-bar-height;
}

.modal-mask--center {
  align-items: center;
  justify-content: center;
  padding: $space-lg;
  padding-bottom: calc(#{$space-lg} + #{$tab-bar-height});
}

.modal-mask--sheet {
  align-items: flex-end;
  padding-left: 0;
  padding-right: 0;
}

.modal-sheet {
  width: 100%;
  max-height: calc(88vh - #{$tab-bar-height});
  overflow-y: auto;
  border-radius: 24rpx 24rpx 0 0;
}

.modal-panel {
  width: 100%;
  max-height: calc(80vh - #{$tab-bar-height});
  overflow-y: auto;
}

.modal-title {
  font-size: $font-lg;
  font-weight: 600;
  display: block;
  margin-bottom: $space-md;
}

.modal-actions {
  margin-top: $space-md;
}

/* #ifdef H5 */
.page-with-tab .container {
  padding-bottom: calc(#{$container-padding-y} + #{$tab-bar-height-h5});
}

.modal-mask {
  padding-bottom: $tab-bar-height-h5;
}

.modal-mask--center {
  padding-bottom: calc(16px + #{$tab-bar-height-h5});
}

.modal-sheet,
.modal-panel {
  max-height: calc(88vh - #{$tab-bar-height-h5});
}

.modal-sheet {
  border-radius: 16px 16px 0 0;
}
/* #endif */

.card {
  background: $bg-card;
  backdrop-filter: blur(16rpx) saturate(140%);
  -webkit-backdrop-filter: blur(16rpx) saturate(140%);
  border: 1rpx solid $bg-card-border;
  border-radius: $radius-lg;
  padding: $card-padding;
  margin-bottom: $card-gap;
  box-shadow: $shadow-card;
}

.page-title {
  font-size: $font-title;
  font-weight: 700;
  line-height: $line-height-tight;
  display: block;
}

.section-title {
  font-size: $font-lg;
  font-weight: 600;
  line-height: $line-height-tight;
  margin: $space-lg 0 $space-md;
  display: block;
}

.field-label {
  font-size: $font-sm;
  color: $text-secondary;
  line-height: $line-height-base;
  display: block;
  margin-bottom: $space-sm;
}

.btn-primary {
  background: linear-gradient(135deg, $primary, $primary-dark);
  color: #fff;
  border: none;
  border-radius: $radius-md;
  font-size: $btn-font-size;
  height: $btn-height;
  line-height: $btn-height;
  padding: 0 $space-lg;
}

.btn-primary[disabled] {
  opacity: 0.5;
}

.btn-outline {
  background: rgba(255, 255, 255, 0.15);
  color: #fff;
  border: 2rpx solid rgba(255, 255, 255, 0.55);
  border-radius: $radius-md;
  font-size: $font-base;
  height: $btn-height-sm;
  line-height: $btn-height-sm;
  padding: 0 $space-md;
}

.text-muted {
  color: $text-muted;
  font-size: $font-sm;
  line-height: $line-height-base;
}

.text-secondary {
  color: $text-secondary;
  font-size: $font-sm;
  line-height: $line-height-base;
}

.text-danger {
  color: $danger;
}

.text-warning {
  color: $warning;
}

.flex-row {
  display: flex;
  flex-direction: row;
  align-items: center;
}

.flex-between {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.gap-sm {
  gap: $space-sm;
}

.gap-md {
  gap: $space-md;
}

/* 小程序 input：固定高度 + 行高，避免裁切 */
.form-input {
  width: 100%;
  height: $input-height;
  line-height: $input-height;
  padding: 0 $space-md;
  font-size: $input-font-size;
  color: #fff;
  box-sizing: border-box;
  border: 2rpx solid rgba(255, 255, 255, 0.45);
  border-radius: $radius-md;
  background: rgba(255, 255, 255, 0.2);
}

.form-textarea {
  width: 100%;
  min-height: 200rpx;
  padding: $space-md;
  font-size: $input-font-size;
  line-height: $line-height-loose;
  color: #fff;
  box-sizing: border-box;
  border: 2rpx solid rgba(255, 255, 255, 0.45);
  border-radius: $radius-md;
  background: rgba(255, 255, 255, 0.2);
}

/* 筛选 / Tab 胶囊 */
.chip {
  padding: 12rpx 28rpx;
  border-radius: 40rpx;
  font-size: $font-sm;
  line-height: $line-height-tight;
  color: #fff;
  background: rgba(255, 255, 255, 0.2);

  &.active {
    background: rgba(255, 255, 255, 0.45);
    color: #fff;
    font-weight: 600;
  }
}
</style>
