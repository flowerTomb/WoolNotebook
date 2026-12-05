<template>
  <view class="wool-page ledger">
    <!-- 顶部左侧时间选择：默认当前自然月 -->
    <view class="ledger__head">
      <view class="time-picker" @click="openSheet">
        <text class="time-picker__text">{{ timeLabel }}</text>
        <uni-icons type="bottom" size="14" color="#1f2329" />
      </view>
    </view>

    <!-- 总览信息 -->
    <view class="overview wool-card">
      <text class="overview__label">{{ overviewLabel }}</text>
      <view class="overview__main">
        <text class="overview__symbol">¥</text>
        <text class="overview__main-num">{{ fmt(periodIncome) }}</text>
      </view>

      <view class="overview__sub">
        <view class="overview__sub-item">
          <text class="overview__sub-label">今日收益</text>
          <text class="overview__sub-num">¥{{ fmt(todayIncome) }}</text>
        </view>
        <view class="overview__sub-item">
          <text class="overview__sub-label">累计收益</text>
          <text class="overview__sub-num">¥{{ fmt(totalIncome) }}</text>
        </view>
      </view>
    </view>

    <!-- 列表 / 总览 选项卡 -->
    <view class="tabs">
      <view class="tabs__item" :class="{ 'is-active': tab === 'list' }" @click="tab = 'list'">列表</view>
      <view class="tabs__item" :class="{ 'is-active': tab === 'overview' }" @click="tab = 'overview'">总览</view>
    </view>
    <!-- 选项卡内容区 -->
    <view class="tab-panel">
      <!-- 列表 -->
      <template v-if="tab === 'list'">
        <view v-if="listLoading" class="panel-tip">
          <text class="wool-muted">加载中…</text>
        </view>

        <template v-else-if="groups.length">
          <template v-for="m in groups" :key="m.key">
            <!-- 按年：月份层级 -->
            <view v-if="pickedType === 'year'" class="bill-month">{{ m.label }}</view>

            <view v-for="d in m.days" :key="d.key" class="bill-day">
              <view class="bill-day__head">
                <text class="bill-day__label">{{ pickedType === 'year' ? d.dayLabel : d.label }}</text>
              </view>

              <view v-for="it in d.items" :key="it.id" class="bill-item">
                <view class="bill-item__logo" :style="{ backgroundColor: it.color }">
                  <text class="bill-item__logo-text" :style="{ color: textColor(it.color) }">{{ firstChar(it.platform) }}</text>
                </view>
                <view class="bill-item__body wool-flex-1">
                  <text class="bill-item__name wool-ellipsis">{{ it.platform }}</text>
                  <view class="bill-item__meta">
                    <text class="bill-item__time">{{ it.time }}</text>
                    <text v-if="it.remark" class="bill-item__remark wool-ellipsis">{{ it.remark }}</text>
                  </view>
                </view>
                <text class="bill-item__amount">+{{ fmt(it.amount) }}</text>
              </view>
            </view>
          </template>

          <view class="bill-end">
            <text class="wool-muted">已经到底啦</text>
          </view>
        </template>

        <view v-else class="panel-tip">
          <text class="wool-muted">暂无账单数据</text>
        </view>
      </template>

      <!-- 总览（统计） -->
      <template v-else>
        <view class="stat-card">
          <text class="stat-card__title">收益走势图</text>
          <canvas type="2d" id="trendChart" class="trend-canvas"></canvas>
        </view>

        <view class="stat-card">
          <text class="stat-card__title">收益一览</text>
          <view v-if="sourceBreakdown.length" class="pie-wrap">
            <canvas type="2d" id="pieChart" class="pie-canvas"></canvas>
            <view class="pie-legend">
              <view v-for="s in sourceBreakdown" :key="s.name" class="pie-legend__item">
                <view class="pie-legend__dot" :style="{ backgroundColor: s.color }"></view>
                <text class="pie-legend__name wool-flex-1 wool-ellipsis">{{ s.name }}</text>
                <text class="pie-legend__percent">{{ s.percentText }}</text>
                <text class="pie-legend__value">¥{{ fmt(s.value) }}</text>
              </view>
            </view>
          </view>
          <view v-else class="panel-tip">
            <text class="wool-muted">暂无收益数据</text>
          </view>
        </view>
      </template>
    </view>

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
import { ref, computed, watch, nextTick, getCurrentInstance } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import uCharts from '@qiun/ucharts'
import { callFunction } from '@/utils/cloud'
import { firstChar, textColor } from '@/utils/incomeSources'

const WEEK = ['日', '一', '二', '三', '四', '五', '六']

// 饼图低饱和配色（风格更高级）
const PIE_COLORS = ['#e3a87c', '#a9bfa8', '#9fb3c8', '#c6b4d6', '#d8c9a3', '#c9a7a7', '#93a7b5', '#b7c1a2']

const instance = getCurrentInstance()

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

// 列表 / 总览 选项卡（内容暂留空白）
const tab = ref('list')

// 总览统计数据（来自数据库的用户真实数据）
const periodIncome = ref(0)
const todayIncome = ref(0)
const totalIncome = ref(0)

// 账单列表数据
const records = ref([])
const listLoading = ref(false)

const timeLabel = computed(() =>
  pickedType.value === 'year' ? `${pickedYear.value}年` : `${pickedYear.value}年${pickedMonth.value}月`
)

// 最醒目的大数字标题：本月 / 本年 / 具体年月
const overviewLabel = computed(() => {
  const d = new Date()
  const isCurYear = pickedYear.value === d.getFullYear()
  if (pickedType.value === 'year') {
    return isCurYear ? '本年收益' : `${pickedYear.value}年收益`
  }
  const isCurMonth = isCurYear && pickedMonth.value === d.getMonth() + 1
  return isCurMonth ? '本月收益' : `${pickedYear.value}年${pickedMonth.value}月收益`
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

// 读取总览统计：时间段由前端按本地时区算好，传给云函数统计
async function loadStats() {
  const [startMs, endMs] = rangeMs()
  const d = new Date()
  const todayStartMs = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
  const todayEndMs = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime()
  try {
    const res = await callFunction('ledger', { action: 'stats', startMs, endMs, todayStartMs, todayEndMs })
    periodIncome.value = Number(res && res.period) || 0
    todayIncome.value = Number(res && res.today) || 0
    totalIncome.value = Number(res && res.total) || 0
  } catch (e) {
    console.warn('[ledger] 读取总览统计失败', e)
  }
}

// 读取当前时间段的账单记录（倒序）
async function loadList() {
  listLoading.value = true
  const [startMs, endMs] = rangeMs()
  try {
    const res = await callFunction('ledger', { action: 'list', startMs, endMs })
    records.value = Array.isArray(res && res.records) ? res.records : []
  } catch (e) {
    console.warn('[ledger] 读取账单列表失败', e)
    records.value = []
  } finally {
    listLoading.value = false
  }
}

// 时间左补零
function pad2(n) {
  return n < 10 ? `0${n}` : `${n}`
}

// 账单分组：月 -> 天 -> 记录（保持倒序，最新在最上）
const groups = computed(() => {
  const months = []
  const monthIndex = {}

  for (const r of records.value) {
    const t = new Date(r.createdAt)
    if (isNaN(t.getTime())) continue

    const y = t.getFullYear()
    const mo = t.getMonth()
    const day = t.getDate()
    const week = WEEK[t.getDay()]

    const mk = `${y}-${mo}`
    let m = monthIndex[mk]
    if (!m) {
      m = { key: mk, label: `${mo + 1}月`, days: [], dayIndex: {} }
      monthIndex[mk] = m
      months.push(m)
    }

    const dk = `${y}-${mo}-${day}`
    let d = m.dayIndex[dk]
    if (!d) {
      d = {
        key: dk,
        label: `${mo + 1}月${day}日 周${week}`,
        dayLabel: `${day}日 周${week}`,
        items: []
      }
      m.dayIndex[dk] = d
      m.days.push(d)
    }

    d.items.push({
      id: r._id,
      amount: Number(r.amount) || 0,
      platform: r.platform || '',
      color: r.platformColor || '#ff8a3d',
      remark: r.remark || '',
      time: `${pad2(t.getHours())}:${pad2(t.getMinutes())}`
    })
  }

  return months
})

// 刷新总览与列表
function refresh() {
  loadStats()
  loadList()
}

// 收益走势数据：按月 → 当月每天；按年 → 全年每月
const trend = computed(() => {
  if (pickedType.value === 'year') {
    const arr = Array.from({ length: 12 }, (_, i) => ({ label: `${i + 1}月`, value: 0 }))
    for (const r of records.value) {
      const t = new Date(r.createdAt)
      if (isNaN(t.getTime())) continue
      arr[t.getMonth()].value += Number(r.amount) || 0
    }
    return arr
  }
  const days = new Date(pickedYear.value, pickedMonth.value, 0).getDate()
  const arr = Array.from({ length: days }, (_, i) => ({ label: `${i + 1}`, value: 0 }))
  for (const r of records.value) {
    const t = new Date(r.createdAt)
    if (isNaN(t.getTime())) continue
    arr[t.getDate() - 1].value += Number(r.amount) || 0
  }
  return arr
})

// 收益来源占比（饼图数据），使用低饱和配色
const sourceBreakdown = computed(() => {
  const map = {}
  let total = 0
  for (const r of records.value) {
    const name = r.platform || '其他'
    const v = Number(r.amount) || 0
    if (!map[name]) map[name] = { name, value: 0 }
    map[name].value += v
    total += v
  }
  return Object.keys(map)
    .map((k) => map[k])
    .sort((a, b) => b.value - a.value)
    .map((s, i) => ({
      name: s.name,
      value: s.value,
      color: PIE_COLORS[i % PIE_COLORS.length],
      percentText: total ? `${Math.round((s.value / total) * 100)}%` : '0%'
    }))
})

// 项目主色
const BRAND_COLOR = '#ff8a3d'

// 读取 canvas 2d 节点，按 dpr 传给 uCharts 绘制（仅微信小程序）
function createChart(selector, build) {
  // #ifdef MP-WEIXIN
  if (!instance) return
  uni
    .createSelectorQuery()
    .in(instance.proxy)
    .select(selector)
    .fields({ node: true, size: true })
    .exec((res) => {
      const info = res && res[0]
      if (!info || !info.node || !info.width || !info.height) return
      const canvas = info.node
      const ctx = canvas.getContext('2d')
      const dpr = uni.getSystemInfoSync().pixelRatio || 2
      const width = info.width * dpr
      const height = info.height * dpr
      canvas.width = width
      canvas.height = height
      ctx.clearRect(0, 0, width, height)
      // uCharts 为配置式图表：折线 / 环形等绘制细节全部由 options 声明
      new uCharts({
        context: ctx,
        canvas2d: true,
        pixelRatio: dpr,
        width,
        height,
        background: 'rgba(0,0,0,0)',
        fontSize: 10,
        ...build()
      })
    })
  // #endif
}

// 收益走势图：折线图（按月显示每天、按年显示每月）
function renderTrend() {
  createChart('#trendChart', () => ({
    type: 'line',
    categories: trend.value.map((d) => d.label),
    series: [{ name: '收益', data: trend.value.map((d) => d.value), color: BRAND_COLOR }],
    animation: true,
    dataLabel: false,
    legend: { show: false },
    xAxis: { disableGrid: true, axisLine: false, fontSize: 10, fontColor: '#9aa0a6', labelCount: 6 },
    yAxis: { disabled: true, gridType: 'dash', dashLength: 2, gridColor: '#eef0f3' },
    padding: [24, 12, 6, 8],
    extra: { line: { type: 'curve', width: 2, linearType: 'opacity', linearOpacity: 0.25 } }
  }))
}

// 收益一览：环形图，低饱和配色，中心显示总收益
function renderPie() {
  const total = sourceBreakdown.value.reduce((s, d) => s + d.value, 0)
  createChart('#pieChart', () => ({
    type: 'ring',
    series: [
      {
        data: sourceBreakdown.value.map((s) => {
          const ratio = total ? s.value / total : 0
          return {
            name: s.name,
            value: s.value,
            // 仅面积大于 20% 的块标注文字，避免文字拥挤；折线连接文字与对应块
            labelShow: ratio > 0.2,
            labelText: `${s.name} ${s.percentText}`,
            textColor: '#1f2329'
          }
        })
      }
    ],
    color: PIE_COLORS,
    animation: true,
    dataLabel: true,
    legend: { show: false },
    title: { name: `¥${fmt(total)}`, fontSize: 14, color: '#1f2329' },
    subtitle: { name: '总收益', fontSize: 10, color: '#9aa0a6' },
    padding: [4, 4, 4, 4],
    extra: {
      ring: {
        ringWidth: 30,
        activeOpacity: 0.5,
        offsetAngle: -90,
        labelWidth: 20,
        border: true,
        borderWidth: 2,
        borderColor: '#ffffff'
      }
    }
  }))
}

// 切到总览、或数据变化时重绘图表
watch([tab, trend, sourceBreakdown, pickedType], () => {
  if (tab.value !== 'overview') return
  nextTick(() => {
    setTimeout(() => {
      renderTrend()
      renderPie()
    }, 60)
  })
})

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
  refresh()
}

// 不做存储：每次进入页面都默认显示当前自然月，并回到「列表」tab
onShow(() => {
  tab.value = 'list'
  pickedType.value = 'month'
  pickedYear.value = curYear
  pickedMonth.value = curMonth
  sheetVisible.value = false
  refresh()
})
</script>

<style lang="scss" scoped>
.ledger__head {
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

/* 总览信息 */
.overview {
  margin-top: $wool-gap;
}

.overview__label {
  font-size: 26rpx;
  color: $wool-text-secondary;
}

.overview__main {
  display: flex;
  align-items: baseline;
  margin-top: 12rpx;
}

.overview__symbol {
  margin-right: 8rpx;
  font-size: 40rpx;
  font-weight: 600;
  color: $wool-income;
}

.overview__main-num {
  font-size: 72rpx;
  font-weight: 700;
  line-height: 1.1;
  color: $wool-income;
}

.overview__sub {
  display: flex;
  margin-top: 32rpx;
  padding-top: 28rpx;
  border-top: 1rpx solid $wool-border;
}

.overview__sub-item {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.overview__sub-label {
  font-size: 24rpx;
  color: $wool-text-secondary;
}

.overview__sub-num {
  margin-top: 10rpx;
  font-size: 34rpx;
  font-weight: 600;
  color: $wool-text;
}

/* 列表 / 总览 选项卡（带背景的分段控件） */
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

/* 选项卡内容区 */
.tab-panel {
  min-height: 400rpx;
}

.panel-tip {
  padding: 120rpx 0;
  text-align: center;
}

/* 统计卡片 */
.stat-card {
  margin-top: $wool-gap;
  padding: $wool-gap;
  background-color: $wool-card-bg;
  border-radius: $wool-radius;
  box-shadow: 0 4rpx 16rpx rgba(31, 35, 41, 0.04);
}

.stat-card__title {
  display: block;
  font-size: 30rpx;
  font-weight: 600;
  color: $wool-text;
}

/* 收益走势折线图 */
.trend-canvas {
  display: block;
  width: 100%;
  height: 360rpx;
  margin-top: 24rpx;
}

/* 收益一览环形图 */
.pie-wrap {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-top: 24rpx;
}

.pie-canvas {
  width: 100%;
  height: 460rpx;
}

.pie-legend {
  width: 100%;
  margin-top: 24rpx;
}

.pie-legend__item {
  display: flex;
  align-items: center;
  padding: 14rpx 0;
}

.pie-legend__dot {
  width: 16rpx;
  height: 16rpx;
  margin-right: 16rpx;
  border-radius: 50%;
  flex-shrink: 0;
}

.pie-legend__name {
  font-size: 28rpx;
  color: $wool-text;
}

.pie-legend__percent {
  margin-left: 16rpx;
  font-size: 24rpx;
  color: $wool-text-secondary;
  flex-shrink: 0;
}

.pie-legend__value {
  min-width: 150rpx;
  margin-left: 16rpx;
  font-size: 28rpx;
  font-weight: 600;
  color: $wool-income;
  text-align: right;
  flex-shrink: 0;
}

/* 账单列表：按年时的月份层级 */
.bill-month {
  margin: $wool-gap 0 4rpx;
  font-size: 30rpx;
  font-weight: 600;
  color: $wool-text;
}

/* 账单列表：天区块 */
.bill-day {
  margin-top: $wool-gap;
  padding: 0 $wool-gap;
  background-color: $wool-card-bg;
  border-radius: $wool-radius;
  box-shadow: 0 4rpx 16rpx rgba(31, 35, 41, 0.04);
}

.bill-day__head {
  padding: 24rpx 0 16rpx;
  border-bottom: 1rpx solid $wool-border;
}

.bill-day__label {
  font-size: 24rpx;
  color: $wool-text-secondary;
}

.bill-item {
  display: flex;
  align-items: center;
  padding: 24rpx 0;

  & + .bill-item {
    border-top: 1rpx solid $wool-border;
  }
}

.bill-item__logo {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 76rpx;
  height: 76rpx;
  margin-right: 20rpx;
  border-radius: 50%;
  flex-shrink: 0;
}

.bill-item__logo-text {
  font-size: 32rpx;
  font-weight: 600;
  line-height: 1;
}

.bill-item__body {
  display: flex;
  flex-direction: column;
}

.bill-item__name {
  font-size: 30rpx;
  color: $wool-text;
}

.bill-item__meta {
  display: flex;
  align-items: center;
  margin-top: 8rpx;
}

.bill-item__time {
  font-size: 24rpx;
  color: $wool-text-secondary;
  flex-shrink: 0;
}

.bill-item__remark {
  margin-left: 16rpx;
  font-size: 24rpx;
  color: $wool-text-placeholder;
}

.bill-item__amount {
  margin-left: 16rpx;
  font-size: 32rpx;
  font-weight: 600;
  color: $wool-income;
  flex-shrink: 0;
}

/* 到底提示 */
.bill-end {
  padding: 40rpx 0 24rpx;
  text-align: center;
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
