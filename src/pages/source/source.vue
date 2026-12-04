<template>
  <view class="wool-page source">
    <view class="wool-card source__card">
      <view v-for="item in sources" :key="item.id" class="source__item">
        <view class="source__icon" :style="{ backgroundColor: item.color }">
          <text class="source__icon-text" :style="{ color: textColor(item.color) }">{{ firstChar(item.name) }}</text>
        </view>
        <text class="source__name wool-flex-1 wool-ellipsis">{{ item.name }}</text>
        <view class="source__remove" hover-class="source__remove--hover" @click="handleRemove(item)">
          <uni-icons type="trash" size="18" color="#f5555d" />
        </view>
      </view>

      <view v-if="loading" class="source__empty">
        <text class="wool-muted">加载中…</text>
      </view>
      <view v-else-if="!sources.length" class="source__empty">
        <text class="wool-muted">暂无收益来源，点击下方按钮添加</text>
      </view>
    </view>

    <view class="source__bar">
      <view class="wool-btn" @click="handleAdd">添加来源</view>
    </view>
  </view>
</template>

<script setup>
import { ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { isCloudSupported, callFunction } from '@/utils/cloud'

// 添加来源时，用于生成圆形图标背景的备选色
const COLORS = ['#ff8a3d', '#1677ff', '#e1251b', '#23b585', '#8b5cf6', '#f2701a', '#00b8d9', '#ff5a1f']

// 默认展示的主流收益来源 App（名称 + 品牌色），仅当用户还没有自定义数据时展示
const DEFAULT_SOURCES = [
  { name: '淘宝', color: '#ff5a1f' },
  { name: '京东', color: '#e1251b' },
  { name: '拼多多', color: '#e02e24' },
  { name: '支付宝', color: '#1677ff' },
  { name: '美团', color: '#f5a623' },
  { name: '饿了么', color: '#0095ff' }
]

const cloudEnabled = isCloudSupported()
const sources = ref([])
const loading = ref(true)

// 取名称首字，作为圆形图标内容
function firstChar(name) {
  return (name || '').trim().charAt(0)
}

// 计算字符串 hash，用于稳定地按名称分配图标颜色
function hash(str) {
  let h = 0
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0
  return h
}

// 根据名称生成一个稳定的圆形图标背景色
function colorFor(name) {
  return COLORS[hash(name) % COLORS.length]
}

// 根据背景色亮度选择可读的文字颜色
function textColor(hex) {
  const c = (hex || '').replace('#', '')
  const r = parseInt(c.slice(0, 2), 16) || 0
  const g = parseInt(c.slice(2, 4), 16) || 0
  const b = parseInt(c.slice(4, 6), 16) || 0
  const lightness = (0.299 * r + 0.587 * g + 0.114 * b) / 255
  return lightness > 0.7 ? '#1f2329' : '#ffffff'
}

function buildDefaults() {
  return DEFAULT_SOURCES.map((s, i) => ({ id: `default-${i}`, name: s.name, color: s.color }))
}

// 读取当前用户的收益来源（云端按 openid 隔离，与用户信息绑定）；无自定义数据时展示默认列表
async function load() {
  if (!cloudEnabled) {
    sources.value = buildDefaults()
    loading.value = false
    return
  }
  loading.value = true
  try {
    const res = await callFunction('source', { action: 'get' })
    sources.value = Array.isArray(res && res.sources) ? res.sources : buildDefaults()
  } catch (e) {
    console.warn('[source] 读取收益来源失败', e)
    sources.value = buildDefaults()
  } finally {
    loading.value = false
  }
}

// 将当前列表覆盖保存到云端，返回是否成功
async function persist() {
  if (!cloudEnabled) return true
  try {
    await callFunction('source', { action: 'save', sources: sources.value })
    return true
  } catch (e) {
    console.warn('[source] 保存收益来源失败', e)
    return false
  }
}

// 添加来源：弹窗输入名称 → 生成首字圆形图标 → 加入列表并同步云端
function handleAdd() {
  uni.showModal({
    title: '添加收益来源',
    editable: true,
    placeholderText: '请输入来源名称',
    confirmColor: '#ff8a3d',
    success: async (res) => {
      if (!res.confirm) return
      const name = (res.content || '').trim().slice(0, 12)
      if (!name) {
        uni.showToast({ title: '名称不能为空', icon: 'none' })
        return
      }
      if (sources.value.some((s) => s.name === name)) {
        uni.showToast({ title: '该来源已存在', icon: 'none' })
        return
      }
      sources.value.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        name,
        color: colorFor(name)
      })
      const ok = await persist()
      uni.showToast({ title: ok ? '添加成功' : '同步失败，请重试', icon: ok ? 'success' : 'none' })
    }
  })
}

// 移除来源：二次确认后移除并同步云端
function handleRemove(item) {
  uni.showModal({
    title: '移除来源',
    content: `确定要移除「${item.name}」吗？`,
    confirmColor: '#f5555d',
    success: async (res) => {
      if (!res.confirm) return
      sources.value = sources.value.filter((s) => s.id !== item.id)
      const ok = await persist()
      uni.showToast({ title: ok ? '已移除' : '同步失败，请重试', icon: 'none' })
    }
  })
}

onShow(() => {
  load()
})
</script>

<style lang="scss" scoped>
.source {
  padding-bottom: 200rpx;
}

.source__card {
  padding: 0 $wool-gap;
}

.source__item {
  display: flex;
  align-items: center;
  padding: 24rpx 0;

  & + .source__item {
    border-top: 1rpx solid $wool-border;
  }
}

.source__icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 76rpx;
  height: 76rpx;
  margin-right: 20rpx;
  border-radius: 50%;
  flex-shrink: 0;
}

.source__icon-text {
  font-size: 32rpx;
  font-weight: 600;
  line-height: 1;
}

.source__name {
  font-size: 30rpx;
  color: $wool-text;
}

.source__remove {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 64rpx;
  height: 64rpx;
  border-radius: 50%;
  flex-shrink: 0;

  &--hover {
    background-color: #fafbfc;
  }
}

.source__empty {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 80rpx 0;
}

/* 底部添加按钮：通栏宽度，固定在页面下方 */
.source__bar {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  padding: 16rpx $wool-gap;
  padding-bottom: calc(16rpx + constant(safe-area-inset-bottom));
  padding-bottom: calc(16rpx + env(safe-area-inset-bottom));
  background-color: rgba(245, 246, 248, 0.94);
}
</style>
