<template>
  <view class="wool-page contact">
    <view class="wool-card contact__card">
      <image class="contact__qr" :src="qrcode" mode="widthFix" />
      <text class="contact__tip">长按识别二维码，添加客服微信</text>
    </view>

    <view class="wool-btn contact__btn" @click="handleService">联系客服</view>
  </view>
</template>

<script setup>
// 占位二维码（内容：羊毛小本客服），可在 src/static/contact/qrcode.png 替换为真实客服码
const qrcode = '/static/contact/qrcode.png'

function handleService() {
  // 按钮功能留空：后续接入客服会话 / 复制微信号等
}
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
}
</style>
