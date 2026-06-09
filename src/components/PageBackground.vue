<template>
  <view class="page-bg" />
</template>

<style lang="scss" scoped>
/* 与参考图一致：左上红橙光晕 + 右下青蓝光晕 + 170deg 长过渡，无中间黑带 */
.page-bg {
  position: fixed;
  left: 0;
  top: 0;
  width: 100%;
  height: 100vh;
  z-index: 0;
  pointer-events: none;
  background-color: $page-gradient-bottom-deep;
  background-image:
    radial-gradient(
      ellipse 110% 65% at 18% 0%,
      rgba(255, 59, 48, 0.88) 0%,
      rgba(255, 69, 0, 0.35) 40%,
      transparent 62%
    ),
    radial-gradient(
      ellipse 105% 60% at 82% 100%,
      rgba(0, 191, 255, 0.82) 0%,
      rgba(0, 139, 139, 0.32) 36%,
      transparent 58%
    ),
    linear-gradient(
      $page-gradient-angle,
      $page-gradient-top 0%,
      $page-gradient-top-mid 45%,
      $page-gradient-bottom 100%
    );
  background-repeat: no-repeat;
  background-size: 100% 100vh, 100% 100vh, 100% 100vh;
  background-position: top center, bottom center, top center;
}
</style>
