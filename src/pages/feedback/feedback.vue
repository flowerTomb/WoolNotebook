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

    <!-- 历史反馈信息 -->
    <view class="history">
      <text class="history__title">历史反馈信息</text>

      <view v-if="loading" class="history__tip">
        <text class="wool-muted">加载中…</text>
      </view>

      <template v-else-if="records.length">
        <view v-for="r in records" :key="r.id" class="wool-card history-item">
          <text class="history-item__content">{{ r.content }}</text>
          <text class="history-item__time">{{ r.time }}</text>
        </view>
      </template>

      <view v-else class="history__tip">
        <text class="wool-muted">还没有历史反馈</text>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref, computed } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { isCloudSupported, callFunction } from '@/utils/cloud'

const content = ref('')
const submitting = ref(false)
const canSubmit = computed(() => content.value.trim().length > 0 && !submitting.value)

const records = ref([])
const loading = ref(false)

function pad2(n) {
  return n < 10 ? `0${n}` : `${n}`
}

function formatTime(v) {
  if (!v) return ''
  const d = new Date(v)
  if (Number.isNaN(d.getTime())) return ''
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`
}

// 读取当前用户的历史反馈
async function loadHistory() {
  if (!isCloudSupported()) return
  loading.value = true
  try {
    const res = await callFunction('feedback', { action: 'list' })
    const list = (res && res.records) || []
    records.value = list.map((r) => ({
      id: r._id,
      content: r.content || '',
      time: formatTime(r.createdAt)
    }))
  } catch (e) {
    console.warn('[feedback] 读取历史反馈失败', e)
  } finally {
    loading.value = false
  }
}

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
    await loadHistory()
  } catch (e) {
    console.warn('[feedback] 提交失败', e)
    uni.showToast({ title: '提交失败，请稍后重试', icon: 'none' })
  } finally {
    submitting.value = false
  }
}

onShow(() => {
  loadHistory()
})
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

/* 历史反馈信息 */
.history {
  margin-top: $wool-gap * 2;
}

.history__title {
  display: block;
  margin-bottom: 16rpx;
  font-size: 30rpx;
  font-weight: 600;
  color: $wool-text;
}

.history__tip {
  padding: 48rpx 0;
  text-align: center;
}

.history-item__content {
  display: block;
  font-size: 28rpx;
  line-height: 1.6;
  color: $wool-text;
  word-break: break-all;
}

.history-item__time {
  display: block;
  margin-top: 12rpx;
  font-size: 24rpx;
  color: $wool-text-placeholder;
}
</style>
