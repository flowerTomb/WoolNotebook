<template>
  <view class="wool-page loot">
    <!-- 顶部左侧时间选择：默认当前自然月 -->
    <view class="loot__head">
      <view class="time-picker" @click="openSheet">
        <text class="time-picker__text">{{ timeLabel }}</text>
        <uni-icons type="bottom" size="14" color="#1f2329" />
      </view>
    </view>

    <!-- 收获战利品总览 -->
    <view class="overview wool-card">
      <view class="overview__line">
        <text class="overview__prefix">{{ periodLabel }}</text>
        <text class="overview__plain">收获战利品</text>
        <text class="overview__num">{{ periodCount }}</text>
        <text class="overview__plain">件，大约省了</text>
        <text class="overview__num">¥{{ fmt(periodSaved) }}</text>
        <text class="overview__plain">元</text>
      </view>
      <view class="overview__line overview__line--sub">
        <text class="overview__plain">累计收获战利品</text>
        <text class="overview__num overview__num--sub">{{ totalCount }}</text>
        <text class="overview__plain">件，累计约节省</text>
        <text class="overview__num overview__num--sub">¥{{ fmt(totalSaved) }}</text>
        <text class="overview__plain">元</text>
      </view>
    </view>

    <!-- 列表 / 分类 选项卡 -->
    <view class="tabs">
      <view class="tabs__item" :class="{ 'is-active': tab === 'list' }" @click="tab = 'list'">列表</view>
      <view class="tabs__item" :class="{ 'is-active': tab === 'category' }" @click="tab = 'category'">分类</view>
    </view>

    <!-- 选项卡内容区：内容暂不开发，仅留出空间 -->
    <view class="tab-panel"></view>

    <!-- 遮罩 -->
    <view class="mask" :class="{ 'is-show': sheetVisible }" @click="closeSheet" @touchmove.stop.prevent></view>

    <!-- 时间选择弹窗（底部弹出） -->
    <view class="sheet" :class="{ 'is-show': sheetVisible }">
      <view class="sheet__head">
        <text class="sheet__title">选择时间</text>
        <view class="sheet__close" @click="closeSheet">
          <uni-icons type="closeempty" size="20" color="#9aa0a6" />
        </view>
      </view>

      <!-- 按年 / 按月 切换 -->
      <view class="seg">
        <view class="seg__item" :class="{ 'is-active': mode === 'month' }" @click="mode = 'month'">按月</view>
        <view class="seg__item" :class="{ 'is-active': mode === 'year' }" @click="mode = 'year'">按年</view>
      </view>

      <!-- 按月：先选年（横向）再选月 -->
      <template v-if="mode === 'month'">
        <scroll-view class="year-row" scroll-x :show-scrollbar="false">
          <view class="year-row__inner">
            <view
              v-for="y in years"
              :key="y"
              class="year-chip"
              :class="{ 'is-active': y === draftYear }"
              @click="draftYear = y"
            >{{ y }}年</view>
          </view>
        </scroll-view>

        <view class="month-grid">
          <view
            v-for="m in 12"
            :key="m"
            class="month-cell"
            :class="{ 'is-active': m === draftMonth }"
            @click="draftMonth = m"
          >{{ m }}月</view>
        </view>
      </template>

      <!-- 按年：只选年 -->
      <view v-else class="year-grid">
        <view
          v-for="y in years"
          :key="y"
          class="year-cell"
          :class="{ 'is-active': y === draftYear }"
          @click="draftYear = y"
        >{{ y }}年</view>
      </view>

      <view class="sheet__footer">
        <view class="wool-btn" @click="confirm">确认</view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref, computed } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { callFunction } from '@/utils/cloud'

const now = new Date()
const curYear = now.getFullYear()
const curMonth = now.getMonth() + 1

// 年份可选范围：当前年份往前 5 年、往后 1 年
const years = []
for (let y = curYear - 5; y <= curYear + 1; y++) years.push(y)

// 已确认的展示状态
const pickedType = ref('month') // 'month' | 'year'
const pickedYear = ref(curYear)
const pickedMonth = ref(curMonth)

// 弹窗内的草稿状态（确认后才回显到左上角）
const mode = ref('month')
const draftYear = ref(curYear)
const draftMonth = ref(curMonth)

const sheetVisible = ref(false)

// 列表 / 分类 选项卡（内容暂留空白）
const tab = ref('list')

// 战利品统计（来自数据库的用户真实数据）
const periodCount = ref(0)
const periodSaved = ref(0)
const totalCount = ref(0)
const totalSaved = ref(0)

const timeLabel = computed(() =>
  pickedType.value === 'year' ? `${pickedYear.value}年` : `${pickedYear.value}年${pickedMonth.value}月`
)

// 最醒目的第一行前缀：本月 / 本年 / 具体年月
const periodLabel = computed(() => {
  const d = new Date()
  const isCurYear = pickedYear.value === d.getFullYear()
  if (pickedType.value === 'year') {
    return isCurYear ? '本年' : `${pickedYear.value}年`
  }
  const isCurMonth = isCurYear && pickedMonth.value === d.getMonth() + 1
  return isCurMonth ? '本月' : `${pickedYear.value}年${pickedMonth.value}月`
})

// 金额格式化：千分位 + 两位小数
function fmt(n) {
  const v = Number(n) || 0
  const [int, dec] = v.toFixed(2).split('.')
  return int.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '.' + dec
}

// 当前选中时间段的毫秒区间 [start, end)
function rangeMs() {
  if (pickedType.value === 'year') {
    return [new Date(pickedYear.value, 0, 1).getTime(), new Date(pickedYear.value + 1, 0, 1).getTime()]
  }
  return [
    new Date(pickedYear.value, pickedMonth.value - 1, 1).getTime(),
    new Date(pickedYear.value, pickedMonth.value, 1).getTime()
  ]
}

// 读取统计：时间段由前端按本地时区算好，传给云函数统计
async function loadStats() {
  const [startMs, endMs] = rangeMs()
  try {
    const res = await callFunction('loot', { action: 'stats', startMs, endMs })
    periodCount.value = Number(res && res.period && res.period.count) || 0
    periodSaved.value = Number(res && res.period && res.period.saved) || 0
    totalCount.value = Number(res && res.total && res.total.count) || 0
    totalSaved.value = Number(res && res.total && res.total.saved) || 0
  } catch (e) {
    console.warn('[loot] 读取战利品统计失败', e)
  }
}

function openSheet() {
  // 每次打开弹窗时，草稿与当前展示保持一致
  mode.value = pickedType.value
  draftYear.value = pickedYear.value
  draftMonth.value = pickedMonth.value
  sheetVisible.value = true
}

function closeSheet() {
  sheetVisible.value = false
}

function confirm() {
  pickedType.value = mode.value
  pickedYear.value = draftYear.value
  pickedMonth.value = draftMonth.value
  closeSheet()
  loadStats()
}

// 不做存储：每次进入页面都默认显示当前自然月
onShow(() => {
  pickedType.value = 'month'
  pickedYear.value = curYear
  pickedMonth.value = curMonth
  sheetVisible.value = false
  loadStats()
})
</script>

<style lang="scss" scoped>
.loot__head {
  display: flex;
  align-items: center;
}

/* 左上角时间选择 */
.time-picker {
  display: flex;
  align-items: center;
  padding: 12rpx 20rpx;
  background-color: $wool-card-bg;
  border-radius: 40rpx;
  box-shadow: 0 4rpx 16rpx rgba(31, 35, 41, 0.04);
}

.time-picker__text {
  margin-right: 8rpx;
  font-size: 28rpx;
  font-weight: 600;
  color: $wool-text;
}

/* 收获战利品总览 */
.overview {
  margin-top: $wool-gap;
}

.overview__line {
  font-size: 28rpx;
  line-height: 1.9;
  color: $wool-text;
}

.overview__prefix {
  margin-right: 4rpx;
  font-weight: 600;
  color: $wool-text;
}

.overview__plain {
  color: $wool-text-secondary;
}

/* 数字：加大加粗、主色，突出醒目 */
.overview__num {
  margin: 0 6rpx;
  font-size: 44rpx;
  font-weight: 700;
  color: $wool-primary;
}

.overview__line--sub {
  margin-top: 20rpx;
  padding-top: 24rpx;
  border-top: 1rpx solid $wool-border;
}

.overview__num--sub {
  font-size: 36rpx;
  color: $wool-income;
}

/* 列表 / 分类 选项卡（带背景的分段控件） */
.tabs {
  display: flex;
  margin-top: $wool-gap;
  padding: 6rpx;
  background-color: $wool-card-bg;
  border-radius: 40rpx;
  box-shadow: 0 4rpx 16rpx rgba(31, 35, 41, 0.04);
}

.tabs__item {
  flex: 1;
  height: 72rpx;
  line-height: 72rpx;
  font-size: 28rpx;
  color: $wool-text-secondary;
  text-align: center;
  border-radius: 36rpx;
  transition: all 0.2s ease;

  &.is-active {
    color: #ffffff;
    font-weight: 600;
    background: linear-gradient(135deg, #ffa05c 0%, $wool-primary 100%);
    box-shadow: 0 6rpx 14rpx rgba(255, 138, 61, 0.28);
  }
}

/* 选项卡内容区（内容暂不开发，留白占位） */
.tab-panel {
  min-height: 400rpx;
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

/* 按年 / 按月 分段控件 */
.seg {
  display: flex;
  margin-top: 32rpx;
  padding: 6rpx;
  background-color: $wool-bg;
  border-radius: 40rpx;
}

.seg__item {
  flex: 1;
  height: 68rpx;
  line-height: 68rpx;
  font-size: 28rpx;
  color: $wool-text-secondary;
  text-align: center;
  border-radius: 34rpx;
  transition: all 0.2s ease;

  &.is-active {
    color: $wool-primary;
    font-weight: 600;
    background-color: $wool-card-bg;
    box-shadow: 0 4rpx 12rpx rgba(31, 35, 41, 0.06);
  }
}

/* 年份横向选择 */
.year-row {
  margin-top: 36rpx;
  white-space: nowrap;
}

.year-row__inner {
  display: inline-flex;
}

.year-chip {
  flex-shrink: 0;
  padding: 12rpx 32rpx;
  margin-right: 16rpx;
  font-size: 28rpx;
  color: $wool-text-secondary;
  background-color: $wool-bg;
  border-radius: 32rpx;

  &.is-active {
    color: #ffffff;
    font-weight: 600;
    background: linear-gradient(135deg, #ffa05c 0%, $wool-primary 100%);
  }
}

/* 月份网格 */
.month-grid {
  display: flex;
  flex-wrap: wrap;
  margin-top: 28rpx;
}

.month-cell {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 25%;
  height: 96rpx;
  box-sizing: border-box;
  font-size: 28rpx;
  color: $wool-text;

  &.is-active {
    color: $wool-primary;
    font-weight: 600;

    &::after {
      content: '';
      position: absolute;
      left: 50%;
      bottom: 8rpx;
      width: 48rpx;
      height: 6rpx;
      margin-left: -24rpx;
      border-radius: 3rpx;
      background-color: $wool-primary;
    }
  }
}

/* 年份网格（按年模式） */
.year-grid {
  display: flex;
  flex-wrap: wrap;
  margin-top: 36rpx;
}

.year-cell {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 25%;
  height: 96rpx;
  box-sizing: border-box;
  font-size: 28rpx;
  color: $wool-text;

  &.is-active {
    color: $wool-primary;
    font-weight: 600;
  }
}
</style>
