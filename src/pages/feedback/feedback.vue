<template>
  <view class="wool-page feedback">
    <view class="wool-card">
      <textarea
        v-model="content"
        class="feedback__input"
        placeholder="欢迎留下你的意见或建议，我们会认真对待每一条反馈～"
        placeholder-class="feedback__placeholder"
        maxlength="500"
        :show-confirm-bar="false"
      />
      <view class="wool-between feedback__meta">
        <text class="wool-muted">意见反馈</text>
        <text class="wool-muted">{{ content.length }}/500</text>
      </view>
    </view>

    <view class="wool-btn feedback__submit" :class="{ 'is-disabled': !canSubmit }" @click="handleSubmit">
      {{ submitting ? '提交中…' : '提交' }}
    </view>
  </view>
</template>

<script setup>
import { ref, computed } from 'vue'
import { isCloudSupported, callFunction } from '@/utils/cloud'

const content = ref('')
const submitting = ref(false)
const canSubmit = computed(() => content.value.trim().length > 0 && !submitting.value)

async function handleSubmit() {
  if (submitting.value) return
  const text = content.value.trim()
  if (!text) {
    uni.showToast({ title: '请先填写反馈内容', icon: 'none' })
    return
  }
  if (!isCloudSupported()) {
    uni.showToast({ title: '当前环境暂不支持提交', icon: 'none' })
    return
  }
  submitting.value = true
  try {
    await callFunction('feedback', { action: 'submit', content: text })
    uni.showToast({ title: '提交成功，感谢反馈', icon: 'success' })
    content.value = ''
    setTimeout(() => uni.navigateBack(), 1200)
  } catch (e) {
    console.warn('[feedback] 提交失败', e)
    uni.showToast({ title: '提交失败，请稍后重试', icon: 'none' })
  } finally {
    submitting.value = false
  }
}
</script>

<style lang="scss" scoped>
.feedback__input {
  width: 100%;
  min-height: 320rpx;
  font-size: 28rpx;
  line-height: 1.6;
  color: $wool-text;
  box-sizing: border-box;
}

.feedback__placeholder {
  color: $wool-text-placeholder;
}

.feedback__meta {
  margin-top: 16rpx;
}

.feedback__submit {
  margin-top: $wool-gap;

  &.is-disabled {
    opacity: 0.5;
  }
}
</style>
