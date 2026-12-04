<template>
  <view class="wool-page cat">
    <!-- 分类列表：一级分类为卡片，二级分类为卡片内标签 -->
    <view v-if="loading" class="cat__tip">
      <text class="wool-muted">加载中…</text>
    </view>

    <template v-else-if="categories.length">
      <view v-for="c in categories" :key="c.id" class="wool-card cat__group">
        <view class="cat__head">
          <view class="cat__badge">
            <text class="cat__badge-text">{{ firstChar(c.name) }}</text>
          </view>
          <text class="cat__name wool-flex-1 wool-ellipsis">{{ c.name }}</text>
          <text class="cat__count">{{ c.children.length }}</text>
          <view class="cat__del" hover-class="cat__del--hover" @click="removeCategory(c)">
            <uni-icons type="trash" size="18" color="#f5555d" />
          </view>
        </view>

        <view v-if="c.children.length" class="cat__chips">
          <view v-for="s in c.children" :key="s.id" class="cat__chip">
            <text class="cat__chip-text">{{ s.name }}</text>
            <view class="cat__chip-del" @click="removeChild(c, s)">
              <uni-icons type="closeempty" size="12" color="#9aa0a6" />
            </view>
          </view>
        </view>
        <view v-else class="cat__empty">
          <text class="wool-muted">暂无二级分类</text>
        </view>
      </view>
    </template>

    <view v-else class="cat__tip">
      <text class="wool-muted">暂无分类，点击下方按钮添加</text>
    </view>

    <!-- 底部添加按钮 -->
    <view class="cat__bar">
      <view class="wool-btn" @click="openSheet">添加分类</view>
    </view>

    <!-- 添加分类弹窗 -->
    <view class="mask" :class="{ 'is-show': sheetVisible }" @click="closeSheet" @touchmove.stop.prevent></view>
    <view class="sheet" :class="{ 'is-show': sheetVisible }">
      <view class="sheet__head">
        <text class="sheet__title">添加分类</text>
        <view class="sheet__close" @click="closeSheet">
          <uni-icons type="closeempty" size="20" color="#9aa0a6" />
        </view>
      </view>

      <!-- 选择添加哪一层 -->
      <view class="cat-level">
        <view class="cat-level__item" :class="{ 'is-active': level === 1 }" @click="level = 1">一级分类</view>
        <view class="cat-level__item" :class="{ 'is-active': level === 2 }" @click="level = 2">二级分类</view>
      </view>

      <!-- 二级：先选所属一级 -->
      <view v-if="level === 2" class="cat-field">
        <text class="cat-label">所属一级分类</text>
        <picker
          class="cat-picker"
          mode="selector"
          :range="parentNames"
          :value="pickerValue"
          @change="onParentChange"
        >
          <view class="cat-picker__value">
            <text :class="parentIndex >= 0 ? 'cat-picker__text' : 'cat-picker__ph'">
              {{ parentIndex >= 0 ? parentNames[parentIndex] : '请选择一级分类' }}
            </text>
            <uni-icons type="bottom" size="14" color="#9aa0a6" />
          </view>
        </picker>
      </view>

      <view class="cat-field">
        <text class="cat-label">分类名称</text>
        <input
          class="cat-input"
          :value="newName"
          placeholder="请输入分类名称"
          placeholder-class="cat-ph"
          @input="onNameInput"
        />
      </view>

      <view class="sheet__footer">
        <view class="wool-btn" :class="{ 'is-disabled': !canSubmit || saving }" @click="submit">
          {{ saving ? '保存中…' : '确定' }}
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref, computed } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { isCloudSupported, callFunction } from '@/utils/cloud'
import { fetchLootCategories, genCategoryId } from '@/utils/lootCategories'

const cloudEnabled = isCloudSupported()
const categories = ref([])
const loading = ref(true)

// 添加分类弹窗
const sheetVisible = ref(false)
const level = ref(1) // 1=一级分类，2=二级分类
const parentIndex = ref(-1) // 二级分类所属一级分类的下标
const newName = ref('')
const saving = ref(false)

const parentNames = computed(() => categories.value.map((c) => c.name))
// picker 的 value 需为合法下标（未选时给 0，仅用于内部，不影响提示文案）
const pickerValue = computed(() => (parentIndex.value < 0 ? 0 : parentIndex.value))
const canSubmit = computed(() => {
  if (!newName.value.trim()) return false
  if (level.value === 2 && parentIndex.value < 0) return false
  return true
})

/** 取名称首字，作为一级分类的图标内容 */
function firstChar(name) {
  return (name || '').trim().charAt(0)
}

// 读取当前用户的战利品分类
async function load() {
  loading.value = true
  try {
    categories.value = await fetchLootCategories()
  } finally {
    loading.value = false
  }
}

// 将当前分类覆盖保存到云端，返回是否成功
async function persist() {
  if (!cloudEnabled) return true
  try {
    await callFunction('loot', { action: 'saveCategories', categories: categories.value })
    return true
  } catch (e) {
    console.warn('[loot-category] 保存分类失败', e)
    return false
  }
}

function openSheet() {
  level.value = 1
  parentIndex.value = -1
  newName.value = ''
  sheetVisible.value = true
}

function closeSheet() {
  sheetVisible.value = false
  uni.hideKeyboard && uni.hideKeyboard()
}

function onParentChange(e) {
  parentIndex.value = Number(e.detail.value)
}

function onNameInput(e) {
  newName.value = String((e && e.detail && e.detail.value) || '')
}

// 确定添加：按层级写入列表并同步云端
async function submit() {
  if (saving.value) return
  const name = newName.value.trim().slice(0, 12)
  if (!name) {
    uni.showToast({ title: '分类名称不能为空', icon: 'none' })
    return
  }

  if (level.value === 1) {
    if (categories.value.some((c) => c.name === name)) {
      uni.showToast({ title: '该一级分类已存在', icon: 'none' })
      return
    }
    categories.value.push({ id: genCategoryId(), name, children: [] })
  } else {
    const parent = categories.value[parentIndex.value]
    if (!parent) {
      uni.showToast({ title: '请先选择一级分类', icon: 'none' })
      return
    }
    if (parent.children.some((s) => s.name === name)) {
      uni.showToast({ title: '该二级分类已存在', icon: 'none' })
      return
    }
    parent.children.push({ id: genCategoryId(), name })
  }

  saving.value = true
  const ok = await persist()
  saving.value = false
  if (ok) {
    uni.showToast({ title: '添加成功', icon: 'success' })
    closeSheet()
  } else {
    uni.showToast({ title: '同步失败，请重试', icon: 'none' })
  }
}

// 删除一级分类（连同其二级分类）
function removeCategory(c) {
  uni.showModal({
    title: '删除一级分类',
    content: `删除「${c.name}」会同时删除其下的二级分类，确定吗？`,
    confirmColor: '#f5555d',
    success: async (res) => {
      if (!res.confirm) return
      categories.value = categories.value.filter((x) => x.id !== c.id)
      const ok = await persist()
      uni.showToast({ title: ok ? '已删除' : '同步失败，请重试', icon: ok ? 'success' : 'none' })
    }
  })
}

// 删除二级分类
function removeChild(parent, child) {
  uni.showModal({
    title: '删除二级分类',
    content: `确定要删除「${child.name}」吗？`,
    confirmColor: '#f5555d',
    success: async (res) => {
      if (!res.confirm) return
      parent.children = parent.children.filter((x) => x.id !== child.id)
      const ok = await persist()
      uni.showToast({ title: ok ? '已删除' : '同步失败，请重试', icon: ok ? 'success' : 'none' })
    }
  })
}

onShow(() => {
  load()
})
</script>

<style lang="scss" scoped>
.cat {
  padding-bottom: 200rpx;
}

.cat__tip {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 120rpx 0;
}

/* 一级分类卡片 */
.cat__head {
  display: flex;
  align-items: center;
}

.cat__badge {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 64rpx;
  height: 64rpx;
  margin-right: 20rpx;
  border-radius: 18rpx;
  background-color: $wool-primary-light;
  flex-shrink: 0;
}

.cat__badge-text {
  font-size: 30rpx;
  font-weight: 600;
  color: $wool-primary;
}

.cat__name {
  font-size: 30rpx;
  font-weight: 600;
  color: $wool-text;
}

.cat__count {
  margin-right: 8rpx;
  font-size: 24rpx;
  color: $wool-text-placeholder;
}

.cat__del {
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

/* 二级分类标签 */
.cat__chips {
  display: flex;
  flex-wrap: wrap;
  margin-top: 8rpx;
}

.cat__chip {
  display: flex;
  align-items: center;
  margin: 16rpx 16rpx 0 0;
  padding: 10rpx 20rpx;
  background-color: $wool-bg;
  border-radius: 999rpx;
}

.cat__chip-text {
  font-size: 26rpx;
  color: $wool-text-secondary;
}

.cat__chip-del {
  display: flex;
  align-items: center;
  justify-content: center;
  margin-left: 6rpx;
  padding: 4rpx;
}

.cat__empty {
  margin-top: 20rpx;
}

/* 底部添加按钮 */
.cat__bar {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  padding: 16rpx $wool-gap;
  padding-bottom: calc(16rpx + constant(safe-area-inset-bottom));
  padding-bottom: calc(16rpx + env(safe-area-inset-bottom));
  background-color: rgba(245, 246, 248, 0.94);
}

/* 遮罩 */
.mask {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 100;
  background-color: rgba(0, 0, 0, 0.45);
  opacity: 0;
  visibility: hidden;
  transition: opacity 0.25s ease, visibility 0.25s ease;

  &.is-show {
    opacity: 1;
    visibility: visible;
  }
}

/* 底部弹层 */
.sheet {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 101;
  padding: 32rpx $wool-gap;
  padding-bottom: calc(32rpx + constant(safe-area-inset-bottom));
  padding-bottom: calc(32rpx + env(safe-area-inset-bottom));
  box-sizing: border-box;
  background-color: $wool-card-bg;
  border-radius: $wool-radius-lg $wool-radius-lg 0 0;
  transform: translateY(100%);
  transition: transform 0.3s ease;

  &.is-show {
    transform: translateY(0);
  }
}

.sheet__head {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  height: 60rpx;
}

.sheet__title {
  font-size: 32rpx;
  font-weight: 600;
}

.sheet__close {
  position: absolute;
  right: -8rpx;
  top: 50%;
  padding: 8rpx;
  transform: translateY(-50%);
}

.sheet__footer {
  margin-top: 48rpx;
}

/* 层级切换（分段控件） */
.cat-level {
  display: flex;
  margin-top: 36rpx;
  padding: 6rpx;
  background-color: $wool-bg;
  border-radius: 999rpx;
}

.cat-level__item {
  flex: 1;
  height: 68rpx;
  line-height: 68rpx;
  text-align: center;
  font-size: 28rpx;
  color: $wool-text-secondary;
  border-radius: 999rpx;

  &.is-active {
    color: $wool-primary;
    font-weight: 600;
    background-color: $wool-card-bg;
    box-shadow: 0 4rpx 12rpx rgba(31, 35, 41, 0.08);
  }
}

/* 表单 */
.cat-field {
  margin-top: 36rpx;
}

.cat-label {
  font-size: 26rpx;
  color: $wool-text;
}

.cat-input,
.cat-picker__value {
  display: flex;
  align-items: center;
  height: 88rpx;
  margin-top: 16rpx;
  padding: 0 24rpx;
  box-sizing: border-box;
  font-size: 30rpx;
  color: $wool-text;
  background-color: $wool-bg;
  border-radius: 16rpx;
}

.cat-picker__value {
  justify-content: space-between;
}

.cat-picker__ph {
  color: $wool-text-placeholder;
}

.cat-ph {
  color: $wool-text-placeholder;
}

/* 按钮禁用态 */
.wool-btn.is-disabled {
  opacity: 0.5;
}
</style>
