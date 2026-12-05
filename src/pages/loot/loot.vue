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

    <!-- 选项卡内容区：分类 tab 内容暂不开发 -->
    <view class="tab-panel">
      <template v-if="tab === 'list'">
        <view v-if="listLoading" class="panel-tip">
          <text class="wool-muted">加载中…</text>
        </view>

        <template v-else-if="groups.length">
          <template v-for="m in groups" :key="m.key">
            <!-- 按年：月份层级 -->
            <view v-if="pickedType === 'year'" class="loot-month">{{ m.label }}</view>

            <view v-for="d in m.days" :key="d.key" class="loot-day">
              <view class="loot-day__head">
                <text class="loot-day__label">{{ pickedType === 'year' ? d.dayLabel : d.label }}</text>
              </view>

              <view v-for="it in d.items" :key="it.id" class="loot-item">
                <!-- 左侧：用户上传图片，正方形、低饱和背景、等比缩放不拉伸 -->
                <view class="loot-item__thumb" :style="{ backgroundColor: it.thumbColor }">
                  <image v-if="it.photo" class="loot-item__img" :src="it.photo" mode="aspectFit" />
                  <uni-icons v-else type="gift" size="30" color="#c8ccd2" />
                </view>

                <view class="loot-item__body wool-flex-1">
                  <text class="loot-item__name wool-ellipsis">{{ it.title }}</text>
                  <view class="loot-item__meta">
                    <text class="loot-item__time">{{ it.time }}</text>
                    <text v-if="it.hasOriginal" class="loot-item__original">原价 ¥{{ fmt(it.originalPrice) }}</text>
                    <text v-if="it.saved > 0" class="loot-item__saved">省 ¥{{ fmt(it.saved) }}</text>
                  </view>
                </view>

                <!-- 右侧：实付价格（好价） -->
                <view class="loot-item__pay">
                  <text class="loot-item__pay-label">实付</text>
                  <text class="loot-item__pay-num">¥{{ fmt(it.goodPrice) }}</text>
                </view>
              </view>
            </view>
          </template>

          <view class="loot-end">
            <text class="wool-muted">已经到底啦</text>
          </view>
        </template>

        <view v-else class="panel-tip">
          <text class="wool-muted">暂无战利品数据</text>
        </view>
      </template>

      <!-- 分类：一个饼图 + 分类列表 -->
      <template v-else>
        <template v-if="categoryBreakdown.length">
          <view class="stat-card">
            <text class="stat-card__title">分类一览</text>
            <view class="pie-wrap">
              <canvas type="2d" id="categoryChart" class="pie-canvas"></canvas>
              <view class="cat-list">
                <view v-for="s in categoryBreakdown" :key="s.name" class="cat-list__item">
                  <view class="cat-list__dot" :style="{ backgroundColor: s.color }"></view>
                  <text class="cat-list__name wool-flex-1 wool-ellipsis">{{ s.name }}</text>
                  <text class="cat-list__count">{{ s.value }} 件</text>
                  <text class="cat-list__percent">{{ s.percentText }}</text>
                </view>
              </view>
            </view>
          </view>
        </template>

        <view v-else class="panel-tip">
          <text class="wool-muted">暂无分类数据</text>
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

const WEEK = ['日', '一', '二', '三', '四', '五', '六']

// 图片占位方块的低饱和背景色（按名称稳定取色）
const THUMB_COLORS = ['#f5efe8', '#eef2f4', '#eef3ea', '#f4ecef', '#eceaf4', '#f3f1e8']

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

// 列表 / 分类 选项卡（内容暂留空白）
const tab = ref('list')

// 战利品统计（来自数据库的用户真实数据）
const periodCount = ref(0)
const periodSaved = ref(0)
const totalCount = ref(0)
const totalSaved = ref(0)

// 战利品列表数据
const records = ref([])
const listLoading = ref(false)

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

// 读取当前时间段的战利品记录（倒序）
async function loadList() {
  listLoading.value = true
  const [startMs, endMs] = rangeMs()
  try {
    const res = await callFunction('loot', { action: 'list', startMs, endMs })
    records.value = Array.isArray(res && res.records) ? res.records : []
  } catch (e) {
    console.warn('[loot] 读取战利品列表失败', e)
    records.value = []
  } finally {
    listLoading.value = false
  }
}

// 时间左补零
function pad2(n) {
  return n < 10 ? `0${n}` : `${n}`
}

// 按名称稳定取一个低饱和占位色
function thumbColor(seed) {
  const s = String(seed || '')
  let h = 0
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 997
  return THUMB_COLORS[h % THUMB_COLORS.length]
}

// 战利品分组：月 -> 天 -> 记录（保持倒序，最新在最上）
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

    const good = Number(r.goodPrice) || 0
    const hasOriginal = r.originalPrice !== null && r.originalPrice !== undefined
    const original = hasOriginal ? Number(r.originalPrice) || 0 : 0
    const saved = hasOriginal && original > good ? Math.round((original - good) * 100) / 100 : 0

    d.items.push({
      id: r._id,
      title: r.title || '',
      photo: r.photo || '',
      goodPrice: good,
      originalPrice: original,
      hasOriginal,
      saved,
      thumbColor: thumbColor(r.title),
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

// 按二级分类统计（一次记录算一件），从多到少排序
const categoryBreakdown = computed(() => {
  const map = {}
  for (const r of records.value) {
    const parent = String(r.categoryParent || '').trim()
    const child = String(r.categoryChild || '').trim()
    const name = child ? `${parent} / ${child}` : parent || '未分类'
    if (!map[name]) map[name] = { name, value: 0 }
    map[name].value += 1
  }
  const list = Object.keys(map)
    .map((k) => map[k])
    .sort((a, b) => b.value - a.value)
  const total = list.reduce((s, d) => s + d.value, 0)
  return list.map((s, i) => ({
    name: s.name,
    value: s.value,
    color: PIE_COLORS[i % PIE_COLORS.length],
    percentText: total ? `${Math.round((s.value / total) * 100)}%` : '0%'
  }))
})

// 分类总件数
const categoryTotal = computed(() => categoryBreakdown.value.reduce((s, d) => s + d.value, 0))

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

// 分类一览：环形图，中心显示总件数
function renderCategoryPie() {
  const total = categoryTotal.value
  createChart('#categoryChart', () => ({
    type: 'ring',
    series: [
      {
        data: categoryBreakdown.value.map((s) => {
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
    title: { name: `${total}`, fontSize: 14, color: '#1f2329' },
    subtitle: { name: '件战利品', fontSize: 10, color: '#9aa0a6' },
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

// 切到分类、或数据变化时重绘图表
watch([tab, categoryBreakdown], () => {
  if (tab.value !== 'category') return
  nextTick(() => {
    setTimeout(() => renderCategoryPie(), 60)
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

/* 选项卡内容区（分类 tab 暂留白） */
.tab-panel {
  min-height: 400rpx;
}

.panel-tip {
  padding: 120rpx 0;
  text-align: center;
}

/* 战利品列表：按年时的月份层级 */
.loot-month {
  margin: $wool-gap 0 4rpx;
  font-size: 30rpx;
  font-weight: 600;
  color: $wool-text;
}

/* 战利品列表：天区块 */
.loot-day {
  margin-top: $wool-gap;
  padding: 0 $wool-gap;
  background-color: $wool-card-bg;
  border-radius: $wool-radius;
  box-shadow: 0 4rpx 16rpx rgba(31, 35, 41, 0.04);
}

.loot-day__head {
  padding: 24rpx 0 16rpx;
  border-bottom: 1rpx solid $wool-border;
}

.loot-day__label {
  font-size: 24rpx;
  color: $wool-text-secondary;
}

/* 单条战利品 */
.loot-item {
  display: flex;
  align-items: center;
  padding: 24rpx 0;

  & + .loot-item {
    border-top: 1rpx solid $wool-border;
  }
}

/* 左侧：正方形图片容器，低饱和背景，图片等比居中不拉伸 */
.loot-item__thumb {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 112rpx;
  height: 112rpx;
  margin-right: 20rpx;
  border-radius: 16rpx;
  overflow: hidden;
  flex-shrink: 0;
}

.loot-item__img {
  width: 100%;
  height: 100%;
}

.loot-item__body {
  display: flex;
  flex-direction: column;
  min-width: 0;
  overflow: hidden;
}

.loot-item__name {
  font-size: 30rpx;
  color: $wool-text;
}

.loot-item__meta {
  display: flex;
  align-items: center;
  margin-top: 10rpx;
  font-size: 24rpx;
  color: $wool-text-secondary;
}

.loot-item__time {
  flex-shrink: 0;
}

.loot-item__original {
  margin-left: 16rpx;
  color: $wool-text-placeholder;
  text-decoration: line-through;
  flex-shrink: 0;
}

/* 左侧：大约节省（绿色） */
.loot-item__saved {
  margin-left: 16rpx;
  color: $wool-income;
  flex-shrink: 0;
}

/* 右侧：实付价格 */
.loot-item__pay {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  margin-left: 16rpx;
  flex-shrink: 0;
}

.loot-item__pay-label {
  font-size: 22rpx;
  color: $wool-text-secondary;
}

.loot-item__pay-num {
  margin-top: 6rpx;
  font-size: 34rpx;
  font-weight: 700;
  color: $wool-text;
}

/* 到底提示 */
.loot-end {
  padding: 40rpx 0 24rpx;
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

/* 分类一览环形图 */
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

/* 分类列表 */
.cat-list {
  width: 100%;
  margin-top: 24rpx;
}

.cat-list__item {
  display: flex;
  align-items: center;
  padding: 16rpx 0;

  & + .cat-list__item {
    border-top: 1rpx solid $wool-border;
  }
}

.cat-list__dot {
  width: 16rpx;
  height: 16rpx;
  margin-right: 16rpx;
  border-radius: 50%;
  flex-shrink: 0;
}

.cat-list__name {
  font-size: 28rpx;
  color: $wool-text;
}

.cat-list__count {
  margin-left: 16rpx;
  font-size: 28rpx;
  font-weight: 600;
  color: $wool-text;
  flex-shrink: 0;
}

.cat-list__percent {
  min-width: 80rpx;
  margin-left: 16rpx;
  font-size: 24rpx;
  color: $wool-text-secondary;
  text-align: right;
  flex-shrink: 0;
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
