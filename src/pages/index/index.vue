<template>
  <view class="wool-page index">
    <view class="wool-card">
      <text class="wool-title">首页</text>
      <text class="wool-muted index__desc">账本数据模型已清理，等待按羊毛小本的新数据模型重建。</text>
    </view>

    <!-- 悬浮按钮组：记战利品 / 记账，固定在屏幕右下角 -->
    <view class="fab-group">
      <view class="fab fab--loot" @click="openLootSheet">
        <uni-icons type="gift" size="26" color="#ffffff" />
      </view>
      <view class="fab" @click="openSheet">
        <uni-icons type="plus" size="28" color="#ffffff" />
      </view>
    </view>

    <!-- 记一笔弹窗（底部弹出） -->
    <view class="mask" :class="{ 'is-show': sheetVisible }" @click="closeSheet" @touchmove.stop.prevent></view>
    <view class="sheet" :class="{ 'is-show': sheetVisible }">
      <view class="sheet__head">
        <text class="sheet__title">记一笔</text>
        <view class="sheet__close" @click="closeSheet">
          <uni-icons type="closeempty" size="20" color="#9aa0a6" />
        </view>
      </view>

      <!-- 金额 -->
      <view class="amount">
        <text class="amount__label">收益金额</text>
        <view class="amount__row">
          <text class="amount__currency">¥</text>
          <input
            class="amount__input"
            type="digit"
            :focus="amountFocus"
            :value="amount"
            placeholder="0.00"
            placeholder-class="amount__ph"
            @input="onAmountInput"
          />
        </view>
      </view>

      <!-- 平台 -->
      <view class="section">
        <text class="section__label">选择平台</text>
        <view class="platform-row">
          <scroll-view class="platform-row__scroll" scroll-x :show-scrollbar="false">
            <view class="platform-row__inner">
              <view
                v-for="p in sources"
                :key="p.id"
                class="pf"
                :class="{ 'pf--active': isSelected(p) }"
                @click="selectPlatform(p)"
              >
                <view class="pf__icon" :style="{ backgroundColor: p.color }">
                  <text class="pf__icon-text" :style="{ color: textColor(p.color) }">{{ firstChar(p.name) }}</text>
                </view>
                <text class="pf__name wool-ellipsis">{{ p.name }}</text>
              </view>
            </view>
          </scroll-view>

          <view class="platform-row__more" @click="openPicker">
            <uni-icons type="more" size="22" color="#9aa0a6" />
            <text class="platform-row__more-text">更多</text>
          </view>
        </view>
      </view>

      <view class="sheet__footer">
        <view class="wool-btn" :class="{ 'is-disabled': !canSave || saving }" @click="saveRecord">
          {{ saving ? '保存中…' : '保存' }}
        </view>
      </view>
    </view>

    <!-- 选择来源弹窗：数据与「收益来源管理」一致 -->
    <view class="mask mask--picker" :class="{ 'is-show': pickerVisible }" @click="closePicker" @touchmove.stop.prevent></view>
    <view class="sheet sheet--picker" :class="{ 'is-show': pickerVisible }">
      <view class="sheet__head">
        <text class="sheet__title">选择来源</text>
        <view class="sheet__close" @click="closePicker">
          <uni-icons type="closeempty" size="20" color="#9aa0a6" />
        </view>
      </view>

      <scroll-view class="picker" scroll-y :style="pickerBodyStyle">
        <view v-if="sources.length" class="picker__grid">
          <view v-for="p in sources" :key="p.id" class="picker__item" @click="pickSource(p)">
            <view class="pf__icon pf__icon--lg" :style="{ backgroundColor: p.color }">
              <text class="pf__icon-text" :style="{ color: textColor(p.color) }">{{ firstChar(p.name) }}</text>
            </view>
            <text class="picker__name wool-ellipsis">{{ p.name }}</text>
          </view>
        </view>
        <view v-else class="picker__empty">
          <text class="wool-muted">暂无可选来源，请先到「我的 - 收益来源管理」添加</text>
        </view>
      </scroll-view>
    </view>

    <!-- 记战利品弹窗（底部弹出） -->
    <view class="mask" :class="{ 'is-show': lootVisible }" @click="closeLootSheet" @touchmove.stop.prevent></view>
    <view class="sheet" :class="{ 'is-show': lootVisible }">
      <view class="sheet__head">
        <text class="sheet__title">记战利品</text>
        <view class="sheet__close" @click="closeLootSheet">
          <uni-icons type="closeempty" size="20" color="#9aa0a6" />
        </view>
      </view>

      <!-- 必填组 -->
      <view class="loot-field">
        <text class="loot-label">战利品<text class="loot-label__req">*</text></text>
        <input
          class="loot-input"
          :value="lootTitle"
          placeholder="如：抽纸 24 包"
          placeholder-class="loot-ph"
          @input="onLootTitleInput"
        />
      </view>

      <view class="loot-field">
        <text class="loot-label">好价<text class="loot-label__req">*</text></text>
        <view class="loot-amount">
          <text class="loot-amount__symbol">¥</text>
          <input
            class="loot-amount__input"
            type="digit"
            :value="goodPrice"
            placeholder="0.00，可填 0"
            placeholder-class="loot-ph"
            @input="onGoodPriceInput"
          />
        </view>
      </view>

      <view class="loot-divider"></view>

      <!-- 选填组 -->
      <view class="loot-field">
        <text class="loot-label">分类<text class="loot-label__opt">选填</text></text>
        <picker
          class="loot-picker"
          mode="multiSelector"
          :range="categoryRange"
          :value="categoryIndex"
          @change="onCategoryChange"
          @columnchange="onCategoryColumnChange"
        >
          <view class="loot-picker__value">
            <text class="loot-picker__text">{{ categoryLabel }}</text>
            <uni-icons type="bottom" size="14" color="#9aa0a6" />
          </view>
        </picker>
      </view>

      <view class="loot-field">
        <text class="loot-label">随手拍<text class="loot-label__opt">选填</text></text>
        <view class="loot-photo">
          <view v-if="photoPath" class="loot-photo__item">
            <image class="loot-photo__img" :src="photoPath" mode="aspectFill" @click="choosePhoto" />
            <view class="loot-photo__del" @click.stop="removePhoto">
              <uni-icons type="closeempty" size="14" color="#ffffff" />
            </view>
          </view>
          <view v-else class="loot-photo__add" @click="choosePhoto">
            <uni-icons type="camera" size="26" color="#9aa0a6" />
            <text class="loot-photo__tip">拍照 / 相册</text>
          </view>
        </view>
      </view>

      <view class="loot-field">
        <text class="loot-label">原价<text class="loot-label__opt">选填</text></text>
        <view class="loot-amount">
          <text class="loot-amount__symbol">¥</text>
          <input
            class="loot-amount__input"
            type="digit"
            :value="originalPrice"
            placeholder="0.00"
            placeholder-class="loot-ph"
            @input="onOriginalPriceInput"
          />
        </view>
      </view>

      <view class="sheet__footer">
        <view class="wool-btn" :class="{ 'is-disabled': !canSaveLoot || lootSaving }" @click="saveLoot">
          {{ lootSaving ? '保存中…' : '保存' }}
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref, computed } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { callFunction, uploadFile } from '@/utils/cloud'
import { fetchIncomeSources, firstChar, textColor } from '@/utils/incomeSources'
import { fetchLootCategories } from '@/utils/lootCategories'

const sources = ref([])
const sheetVisible = ref(false)
const pickerVisible = ref(false)
const amountFocus = ref(false)
const amount = ref('')
const selectedId = ref('')
const saving = ref(false)

// 记战利品弹窗
const lootVisible = ref(false)
const lootTitle = ref('')
const goodPrice = ref('')
const originalPrice = ref('')
const photoPath = ref('')
const lootSaving = ref(false)

// 战利品分类（两级联动），默认选中第一个分类
const lootCategories = ref([])
const categoryIndex = ref([0, 0])

/** 分类选择器的两列：一级分类 / 所选一级下的二级分类 */
const categoryRange = computed(() => {
  const list = lootCategories.value
  const level1 = list.map((c) => c.name)
  const parent = list[categoryIndex.value[0]]
  const level2 = parent && parent.children.length ? parent.children.map((s) => s.name) : ['—']
  return [level1.length ? level1 : ['暂无分类'], level2]
})

/** 当前选中的分类 {parent, child}，二级可能为空 */
function currentCategory() {
  const parent = lootCategories.value[categoryIndex.value[0]]
  if (!parent) return { parent: '', child: '' }
  const child = parent.children[categoryIndex.value[1]]
  return { parent: parent.name, child: child ? child.name : '' }
}

const categoryLabel = computed(() => {
  const { parent, child } = currentCategory()
  if (!parent) return '暂无分类'
  return child ? `${parent} / ${child}` : parent
})

/** 默认分类：日用 / 纸品，找不到时回退到第一项 */
function defaultCategoryIndex(list) {
  const parentIdx = list.findIndex((c) => c.name === '日用')
  if (parentIdx < 0) return [0, 0]
  const children = list[parentIdx].children || []
  const childIdx = children.findIndex((s) => s.name === '纸品')
  return [parentIdx, childIdx < 0 ? 0 : childIdx]
}

const canSave = computed(() => Number(amount.value) > 0 && !!selectedId.value)

// 战利品：名称必填，好价必填（可为 0）
const canSaveLoot = computed(() => !!lootTitle.value.trim() && isAmount(goodPrice.value))

/** 是否为不小于 0 的合法金额（空串不算） */
function isAmount(v) {
  const s = String(v == null ? '' : v).trim()
  if (s === '') return false
  const n = Number(s)
  return Number.isFinite(n) && n >= 0
}

// 来源弹窗网格每行 4 个，最多展示 4 行（超出滚动），按数量动态给出高度
const pickerBodyStyle = computed(() => {
  const rows = Math.min(4, Math.max(1, Math.ceil(sources.value.length / 4)))
  return { height: `${rows * 200}rpx` }
})

function isSelected(p) {
  return selectedId.value === p.id
}

async function loadSources() {
  sources.value = await fetchIncomeSources()
}

/** 金额输入：只保留数字与一个小数点，且最多 2 位小数 */
function sanitizeAmount(raw) {
  let v = String(raw == null ? '' : raw).replace(/[^\d.]/g, '')
  const firstDot = v.indexOf('.')
  if (firstDot !== -1) {
    const intPart = v.slice(0, firstDot)
    const decimalPart = v.slice(firstDot + 1).replace(/\./g, '').slice(0, 2)
    v = `${intPart}.${decimalPart}`
  }
  return v
}

function onAmountInput(e) {
  amount.value = sanitizeAmount(e && e.detail && e.detail.value)
}

/** 记战利品：各输入框 */
function onLootTitleInput(e) {
  lootTitle.value = String((e && e.detail && e.detail.value) || '')
}

function onGoodPriceInput(e) {
  goodPrice.value = sanitizeAmount(e && e.detail && e.detail.value)
}

function onOriginalPriceInput(e) {
  originalPrice.value = sanitizeAmount(e && e.detail && e.detail.value)
}

function selectPlatform(p) {
  selectedId.value = p.id
}

function openSheet() {
  amount.value = ''
  selectedId.value = ''
  pickerVisible.value = false
  lootVisible.value = false
  amountFocus.value = false
  sheetVisible.value = true
  // 等弹窗动画开始后再聚焦，保证键盘正常弹出
  setTimeout(() => {
    amountFocus.value = true
  }, 320)
  if (!sources.value.length) loadSources()
}

function closeSheet() {
  sheetVisible.value = false
  pickerVisible.value = false
  amountFocus.value = false
  uni.hideKeyboard && uni.hideKeyboard()
}

function openPicker() {
  amountFocus.value = false
  uni.hideKeyboard && uni.hideKeyboard()
  pickerVisible.value = true
  if (!sources.value.length) loadSources()
}

function closePicker() {
  pickerVisible.value = false
}

/** 选择来源后回显到记账弹窗上 */
function pickSource(p) {
  selectedId.value = p.id
  pickerVisible.value = false
}

// 保存这笔记录到数据库（仅记账，不含统计 / 列表展示）
async function saveRecord() {
  if (saving.value) return
  const value = Number(amount.value)
  if (!Number.isFinite(value) || value <= 0) {
    uni.showToast({ title: '请输入正确的收益金额', icon: 'none' })
    return
  }
  const source = sources.value.find((s) => s.id === selectedId.value)
  if (!source) {
    uni.showToast({ title: '请选择平台', icon: 'none' })
    return
  }

  saving.value = true
  try {
    await callFunction('ledger', {
      action: 'add',
      amount: value,
      platform: source.name,
      platformColor: source.color
    })
    uni.showToast({ title: '记账成功', icon: 'success' })
    closeSheet()
  } catch (e) {
    console.warn('[index] 记账失败', e)
    uni.showToast({ title: '记账失败，请重试', icon: 'none' })
  } finally {
    saving.value = false
  }
}

async function openLootSheet() {
  lootTitle.value = ''
  goodPrice.value = ''
  originalPrice.value = ''
  photoPath.value = ''
  lootSaving.value = false
  sheetVisible.value = false
  pickerVisible.value = false
  lootVisible.value = true
  // 每次打开都拉取最新分类，保证与「战利品分类管理」页一致
  lootCategories.value = await fetchLootCategories()
  categoryIndex.value = defaultCategoryIndex(lootCategories.value) // 默认选中「日用 / 纸品」
}

function closeLootSheet() {
  lootVisible.value = false
  uni.hideKeyboard && uni.hideKeyboard()
}

// 分类联动：切换一级分类时，二级分类重置为第一个
function onCategoryColumnChange(e) {
  const { column, value } = e.detail
  if (column !== 0) return
  const idx = [...categoryIndex.value]
  idx[0] = value
  idx[1] = 0
  categoryIndex.value = idx
}

function onCategoryChange(e) {
  categoryIndex.value = e.detail.value
}

/** 随手拍：拍照或从相册选择一张图片 */
function choosePhoto() {
  uni.chooseImage({
    count: 1,
    sizeType: ['compressed'],
    sourceType: ['album', 'camera'],
    success: (r) => {
      photoPath.value = (r.tempFilePaths || [])[0] || ''
    }
  })
}

function removePhoto() {
  photoPath.value = ''
}

// 保存战利品到数据库（图片先上传云存储，再写入记录）
async function saveLoot() {
  if (lootSaving.value) return
  const title = lootTitle.value.trim()
  if (!title) {
    uni.showToast({ title: '请填写战利品', icon: 'none' })
    return
  }
  if (!isAmount(goodPrice.value)) {
    uni.showToast({ title: '请填写正确的好价', icon: 'none' })
    return
  }
  const good = Number(goodPrice.value)
  const hasOriginal = originalPrice.value.trim() !== ''
  const original = hasOriginal ? Number(originalPrice.value) : null
  if (hasOriginal && (!Number.isFinite(original) || original < 0)) {
    uni.showToast({ title: '请填写正确的原价', icon: 'none' })
    return
  }

  lootSaving.value = true
  const { parent: categoryParent, child: categoryChild } = currentCategory()
  try {
    let photo = ''
    if (photoPath.value) {
      uni.showLoading({ title: '上传中…', mask: true })
      const ext = (photoPath.value.match(/\.(\w+)$/) || [, 'jpg'])[1]
      photo = await uploadFile(
        photoPath.value,
        `loot/${Date.now()}_${Math.random().toString(36).slice(2)}.${ext}`
      )
      uni.hideLoading()
    }

    await callFunction('loot', {
      action: 'add',
      title,
      goodPrice: good,
      originalPrice: original,
      photo,
      categoryParent,
      categoryChild
    })
    uni.showToast({ title: '已保存战利品', icon: 'success' })
    closeLootSheet()
  } catch (e) {
    uni.hideLoading()
    console.warn('[index] 战利品保存失败', e)
    uni.showToast({ title: '保存失败，请重试', icon: 'none' })
  } finally {
    lootSaving.value = false
  }
}

onShow(() => {
  loadSources()
})
</script>

<style lang="scss" scoped>
.index__desc {
  display: block;
  margin-top: 12rpx;
  line-height: 1.6;
}

/* 悬浮按钮组：记战利品 / 记账 */
.fab-group {
  position: fixed;
  right: 32rpx;
  bottom: 48rpx;
  z-index: 90;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.fab {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 108rpx;
  height: 108rpx;
  border-radius: 50%;
  background: linear-gradient(135deg, #ffa05c 0%, $wool-primary 100%);
  box-shadow: 0 12rpx 28rpx rgba(255, 138, 61, 0.42);
}

.fab--loot {
  margin-bottom: 24rpx;
  background: linear-gradient(135deg, #6fd3b4 0%, $wool-income 100%);
  box-shadow: 0 12rpx 28rpx rgba(35, 181, 133, 0.42);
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

  &--picker {
    z-index: 110;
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

  &--picker {
    z-index: 111;
    display: flex;
    flex-direction: column;
    max-height: 72vh;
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

/* 金额 */
.amount {
  margin-top: 36rpx;
}

.amount__label {
  font-size: 24rpx;
  color: $wool-text-secondary;
}

.amount__row {
  display: flex;
  align-items: flex-end;
  margin-top: 16rpx;
  padding-bottom: 16rpx;
  border-bottom: 2rpx solid $wool-border;
}

.amount__currency {
  margin-right: 12rpx;
  font-size: 44rpx;
  font-weight: 600;
  line-height: 1;
}

.amount__input {
  flex: 1;
  height: 76rpx;
  font-size: 60rpx;
  font-weight: 600;
  color: $wool-text;
}

.amount__ph {
  color: $wool-text-placeholder;
}

/* 平台 */
.section {
  margin-top: 44rpx;
}

.section__label {
  font-size: 24rpx;
  color: $wool-text-secondary;
}

.platform-row {
  display: flex;
  align-items: center;
  margin-top: 20rpx;
}

.platform-row__scroll {
  flex: 1;
  min-width: 0;
}

.platform-row__inner {
  display: flex;
}

.platform-row__more {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 96rpx;
  margin-left: 12rpx;
  padding-left: 12rpx;
  border-left: 2rpx solid $wool-border;
  flex-shrink: 0;
}

.platform-row__more-text {
  margin-top: 6rpx;
  font-size: 22rpx;
  color: $wool-text-secondary;
}

.pf {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 124rpx;
  flex-shrink: 0;
}

.pf__icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 84rpx;
  height: 84rpx;
  border-radius: 50%;
}

.pf__icon--lg {
  width: 96rpx;
  height: 96rpx;
}

.pf__icon-text {
  font-size: 34rpx;
  font-weight: 600;
  line-height: 1;
}

.pf__name {
  max-width: 124rpx;
  margin-top: 12rpx;
  font-size: 24rpx;
  color: $wool-text-secondary;
  text-align: center;
}

.pf--active {
  .pf__icon {
    box-shadow: 0 0 0 4rpx rgba(255, 138, 61, 0.35);
  }

  .pf__name {
    color: $wool-primary;
    font-weight: 600;
  }
}

/* 选择来源弹窗 */
.picker {
  margin-top: 24rpx;
}

.picker__grid {
  display: flex;
  flex-wrap: wrap;
}

.picker__item {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 25%;
  padding: 20rpx 8rpx;
  box-sizing: border-box;
}

.picker__name {
  max-width: 150rpx;
  margin-top: 14rpx;
  font-size: 24rpx;
  color: $wool-text-secondary;
  text-align: center;
}

.picker__empty {
  padding: 80rpx 24rpx;
  text-align: center;
}

/* 按钮禁用态 */
.wool-btn.is-disabled {
  opacity: 0.5;
}

/* 记战利品表单 */
.loot-field {
  margin-top: 36rpx;
}

.loot-label {
  font-size: 26rpx;
  color: $wool-text;
}

.loot-label__req {
  margin-left: 6rpx;
  color: $wool-expense;
}

.loot-label__opt {
  margin-left: 12rpx;
  font-size: 22rpx;
  color: $wool-text-secondary;
}

.loot-input {
  width: 100%;
  height: 88rpx;
  margin-top: 16rpx;
  padding: 0 24rpx;
  box-sizing: border-box;
  font-size: 30rpx;
  color: $wool-text;
  background-color: $wool-bg;
  border-radius: 16rpx;
}

.loot-picker__value {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 88rpx;
  margin-top: 16rpx;
  padding: 0 24rpx;
  box-sizing: border-box;
  font-size: 30rpx;
  color: $wool-text;
  background-color: $wool-bg;
  border-radius: 16rpx;
}

.loot-picker__text {
  flex: 1;
  min-width: 0;
  margin-right: 12rpx;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.loot-amount {
  display: flex;
  align-items: center;
  height: 88rpx;
  margin-top: 16rpx;
  padding: 0 24rpx;
  box-sizing: border-box;
  background-color: $wool-bg;
  border-radius: 16rpx;
}

.loot-amount__symbol {
  margin-right: 10rpx;
  font-size: 32rpx;
  font-weight: 600;
  color: $wool-text;
}

.loot-amount__input {
  flex: 1;
  height: 88rpx;
  font-size: 30rpx;
  color: $wool-text;
}

.loot-ph {
  color: $wool-text-placeholder;
}

.loot-divider {
  height: 1rpx;
  margin-top: 36rpx;
  background-color: $wool-border;
}

.loot-photo {
  margin-top: 16rpx;
}

.loot-photo__add {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 180rpx;
  height: 180rpx;
  background-color: $wool-bg;
  border: 2rpx dashed $wool-border;
  border-radius: 16rpx;
}

.loot-photo__tip {
  margin-top: 12rpx;
  font-size: 22rpx;
  color: $wool-text-secondary;
}

.loot-photo__item {
  position: relative;
  width: 180rpx;
  height: 180rpx;
}

.loot-photo__img {
  width: 180rpx;
  height: 180rpx;
  border-radius: 16rpx;
}

.loot-photo__del {
  position: absolute;
  top: -12rpx;
  right: -12rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40rpx;
  height: 40rpx;
  background-color: rgba(0, 0, 0, 0.55);
  border-radius: 50%;
}
</style>
