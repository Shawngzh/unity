<template>
  <view class="page">
    <view class="header">
      <text class="title">消消乐基础框架</text>
      <text class="subtitle">uni-app + Vue3 + SCSS</text>
    </view>

    <!-- <view class="panel">
      <text class="panel-title">下一步建议</text>
      <text class="item">1. 建立棋盘状态模块（grid / level / score）</text>
      <text class="item">2. 完成交换与三消检测算法</text>
      <text class="item">3. 接入下落补位与连锁结算</text>
    </view> -->

    <button class="start-btn" @tap="goGame">进入游戏</button>
  </view>
</template>

<script setup>
function goGame() {
  const targetUrl = "/pages/game/game";

  try {
    uni.navigateTo({
      url: targetUrl,
      fail() {
        // #ifdef H5
        window.location.hash = targetUrl;
        // #endif
      },
    });
  } catch (error) {
    // #ifdef H5
    window.location.hash = targetUrl;
    // #endif
  }
}
</script>

<style lang="scss" scoped>
.page {
  min-height: 100vh;
  padding: 32rpx;
  background: radial-gradient(circle at top right, #fff6cf 0%, #f7f5ee 55%);
}

.header {
  margin-bottom: 32rpx;
}

.title {
  display: block;
  font-size: 48rpx;
  font-weight: 700;
  color: #3b2f2f;
}

.subtitle {
  display: block;
  margin-top: 8rpx;
  font-size: 28rpx;
  color: #6f5f5f;
}

.panel {
  padding: 24rpx;
  border-radius: 20rpx;
  background: #fff9e6;
  box-shadow: 0 8rpx 24rpx rgba(82, 53, 19, 0.12);
}

.panel-title {
  display: block;
  font-size: 30rpx;
  font-weight: 600;
  margin-bottom: 16rpx;
}

.item {
  display: block;
  font-size: 26rpx;
  line-height: 1.8;
}

.start-btn {
  margin-top: 28rpx;
  border-radius: 14rpx;
  background: #bf7c3c;
  color: #fff;
  font-size: 30rpx;
}
</style>
