<template>
  <view class="wool-page contact">
    <view class="wool-card contact__card">
      <image class="contact__qr" :src="qrcode" mode="widthFix" />
      <text class="contact__tip">长按识别二维码，添加客服微信</text>
    </view>

    <button class="wool-btn contact__btn" open-type="contact">联系客服</button>
  </view>
</template>

<script setup>
// 暂时放自己的，后面再补
const qrcode = '/static/contact/qrcode.png'
</script>

<style lang="scss" scoped>
.contact__card {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 48rpx $wool-gap;
}

.contact__qr {
  width: 420rpx;
  border-radius: $wool-radius;
}

.contact__tip {
  margin-top: 24rpx;
  font-size: 26rpx;
  color: $wool-text-secondary;
}

.contact__btn {
  margin-top: $wool-gap;
  /* 抹平原生 button 的默认样式，保持与全局 .wool-btn 一致 */
  width: 100%;
  padding: 0;
  border: none;
  line-height: 1;
  box-sizing: border-box;

  &::after {
    border: none;
  }
}
</style>
