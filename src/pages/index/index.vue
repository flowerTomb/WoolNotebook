<template>
  <view class="wool-page index">
    <!-- 首页主内容：占据约 3/4 屏 -->
    <view class="index__main">
      <!-- 每日一句：滚动展示，每天轮换 -->
      <view class="quote">
        <text class="quote__tag">每日一句</text>
        <view class="quote__viewport">
          <text class="quote__text">{{ dailyQuote }}</text>
        </view>
      </view>

      <!-- 累计收益 -->
      <view class="panel wool-card">
        <view class="panel__head">
          <text class="panel__label">累计收益</text>
          <view class="panel__btn panel__btn--income" @click="openSheet">
            <uni-icons type="plus" size="14" color="#23b585" />
            <text class="panel__btn-text">记一笔收益</text>
          </view>
        </view>
        <view class="panel__main">
          <text class="panel__symbol panel__symbol--income">¥</text>
          <text class="panel__num panel__num--income">{{ fmt(totalIncome) }}</text>
        </view>
        <view class="panel__sub">
          <view class="panel__sub-item">
            <text class="panel__sub-label">今日收益</text>
            <text class="panel__sub-num">¥{{ fmt(todayIncome) }}</text>
          </view>
          <view class="panel__sub-item">
            <text class="panel__sub-label">本月收益</text>
            <text class="panel__sub-num">¥{{ fmt(monthIncome) }}</text>
          </view>
        </view>
      </view>

      <!-- 累计战利品 -->
      <view class="panel wool-card">
        <view class="panel__head">
          <text class="panel__label">累计战利品</text>
          <view class="panel__btn" @click="openLootSheet">
            <uni-icons type="plus" size="14" color="#ff8a3d" />
            <text class="panel__btn-text">记一笔战利品</text>
          </view>
        </view>
        <view class="panel__main">
          <text class="panel__num panel__num--loot">{{ totalCount }}</text>
          <text class="panel__unit">件</text>
        </view>
        <view class="panel__sub">
          <view class="panel__sub-item">
            <text class="panel__sub-label">累计约省</text>
            <text class="panel__sub-num">¥{{ fmt(totalSaved) }}</text>
          </view>
          <view class="panel__sub-item">
            <text class="panel__sub-label">本月收获</text>
            <text class="panel__sub-num">{{ monthCount }} 件</text>
          </view>
        </view>
      </view>

      <!-- 我的待办：tab 标题居左，右侧新增按钮 -->
      <view class="todo wool-card">
        <view class="todo__head">
          <text class="todo__title">我的待办</text>
          <view class="todo__add" @click="openTodoSheet">
            <uni-icons type="plus" size="16" color="#ffffff" />
            <text class="todo__add-text">新增待办</text>
          </view>
        </view>

        <view v-if="todos.length" class="todo__list">
          <view v-for="t in todos" :key="t.id" class="todo-item" :class="{ 'is-done': t.done }">
            <!-- 左滑露出的删除按钮（在内容层下方） -->
            <view class="todo-item__del" @click="onDeleteTodo(t)">删除</view>

            <!-- 内容层：左滑平移 -->
            <view
              class="todo-item__wrap"
              :class="{ 'is-anim': !swiping }"
              :style="{ transform: `translateX(${swipeOffset[t.id] || 0}px)` }"
              @touchstart="onTodoTouchStart(t.id, $event)"
              @touchmove="onTodoTouchMove(t.id, $event)"
              @touchend="onTodoTouchEnd(t.id)"
              @touchcancel="onTodoTouchEnd(t.id)"
            >
              <view class="todo-item__main">
                <view class="todo-item__text wool-flex-1">
                  <text class="todo-item__content wool-ellipsis">{{ t.content }}</text>
                  <text class="todo-item__expected">预计收益 / 战利品：{{ t.expected }}</text>
                </view>
                <view v-if="!t.done" class="todo-item__check" @click="onConfirmDone(t)"></view>
              </view>
            </view>
          </view>
        </view>
        <view v-else class="todo__empty">
          <text class="wool-muted">还没有待办，点击右上角新增</text>
        </view>
      </view>
    </view>

    <!-- 悬浮按钮组：记战利品 / 记账（暂时隐藏，保留结构以便后续恢复） -->
    <view class="fab-group fab-group--hidden">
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

    <!-- 新增待办弹窗（底部弹出） -->
    <view class="mask" :class="{ 'is-show': todoVisible }" @click="closeTodoSheet" @touchmove.stop.prevent></view>
    <view class="sheet" :class="{ 'is-show': todoVisible }">
      <view class="sheet__head">
        <text class="sheet__title">新增待办</text>
        <view class="sheet__close" @click="closeTodoSheet">
          <uni-icons type="closeempty" size="20" color="#9aa0a6" />
        </view>
      </view>

      <view class="todo-field">
        <text class="todo-label">待办内容<text class="todo-label__req">*</text></text>
        <input
          class="todo-input"
          :value="todoContent"
          placeholder="如：完成今日签到"
          placeholder-class="todo-ph"
          @input="onTodoContentInput"
        />
      </view>

      <view class="todo-field">
        <text class="todo-label">预计收益 / 战利品<text class="todo-label__req">*</text></text>
        <input
          class="todo-input"
          :value="todoExpect"
          placeholder="如：预计收益 50 元 / 抽纸 3 包"
          placeholder-class="todo-ph"
          @input="onTodoExpectInput"
        />
      </view>

      <view class="sheet__footer">
        <view class="wool-btn" :class="{ 'is-disabled': !canSaveTodo || todoSaving }" @click="saveTodo">
          {{ todoSaving ? '保存中…' : '保存' }}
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

// 每日一句：30 句，按天轮换
const QUOTES = [
  '越努力，越幸运。',
  '今天多省一点，明天多赚一点。',
  '每一分钱都值得被认真对待。',
  '不积跬步，无以至千里。',
  '省下的，就是赚到的。',
  '慢慢来，比较快。',
  '坚持记账的人，运气都不会太差。',
  '你今天的克制，是明天的底气。',
  '精打细算，也是一种本事。',
  '每一笔记录，都是向目标靠近。',
  '别怕慢，就怕站。',
  '想省的钱，终究会省下来。',
  '把小事做好，大事自然成。',
  '自律给你自由。',
  '一天一省，日积月累。',
  '会花钱，也会省钱，才是真本事。',
  '你想要的，都在你坚持的路上。',
  '认真生活的人，从不会被辜负。',
  '积少成多，聚沙成塔。',
  '今天的努力，是明天的惊喜。',
  '省钱不是抠门，是对生活的掌控。',
  '只要方向对了，就不怕路远。',
  '每天进步一点点。',
  '你省下的每一分，都是未来的选择权。',
  '让每一笔支出，都物有所值。',
  '坚持做对的事，时间会给你答案。',
  '笨鸟先飞，勤能补拙。',
  '少一点冲动，多一点从容。',
  '量入为出，方能从容自在。',
  '好好记账，好好生活。'
]

// 我的待办
const todos = ref([])
const todoVisible = ref(false)
const todoContent = ref('')
const todoExpect = ref('')
const todoSaving = ref(false)

// 左滑删除：id -> 平移像素（<=0 表示向左露出删除按钮）
const swipeOffset = ref({})
const swiping = ref(false)
const SYS_WIDTH = uni.getSystemInfoSync().windowWidth || 375
const DELETE_WIDTH = (140 * SYS_WIDTH) / 750
let touchId = ''
let touchStartX = 0
let touchStartY = 0
let touchStartOffset = 0
let moved = false

const canSaveTodo = computed(() => !!todoContent.value.trim() && !!todoExpect.value.trim())

const dailyQuote = computed(() => {
  const days = Math.floor(Date.now() / 86400000)
  return QUOTES[((days % QUOTES.length) + QUOTES.length) % QUOTES.length]
})

// 首页累计统计
const totalIncome = ref(0)
const todayIncome = ref(0)
const monthIncome = ref(0)
const totalCount = ref(0)
const totalSaved = ref(0)
const monthCount = ref(0)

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
    loadIncomeStats()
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
    loadLootStats()
  } catch (e) {
    uni.hideLoading()
    console.warn('[index] 战利品保存失败', e)
    uni.showToast({ title: '保存失败，请重试', icon: 'none' })
  } finally {
    lootSaving.value = false
  }
}

// 金额格式化：千分位 + 两位小数
function fmt(n) {
  const v = Number(n) || 0
  const [int, dec] = v.toFixed(2).split('.')
  return int.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '.' + dec
}

// 读取收益统计（累计 / 本月 / 今日）
async function loadIncomeStats() {
  const d = new Date()
  const monthStartMs = new Date(d.getFullYear(), d.getMonth(), 1).getTime()
  const monthEndMs = new Date(d.getFullYear(), d.getMonth() + 1, 1).getTime()
  const todayStartMs = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
  const todayEndMs = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime()

  try {
    const res = await callFunction('ledger', { action: 'stats', startMs: monthStartMs, endMs: monthEndMs, todayStartMs, todayEndMs })
    monthIncome.value = Number(res && res.period) || 0
    todayIncome.value = Number(res && res.today) || 0
    totalIncome.value = Number(res && res.total) || 0
  } catch (e) {
    console.warn('[index] 读取收益统计失败', e)
  }
}

// 读取战利品统计（累计件数 / 累计约省 / 本月收获）
async function loadLootStats() {
  const d = new Date()
  const monthStartMs = new Date(d.getFullYear(), d.getMonth(), 1).getTime()
  const monthEndMs = new Date(d.getFullYear(), d.getMonth() + 1, 1).getTime()

  try {
    const res = await callFunction('loot', { action: 'stats', startMs: monthStartMs, endMs: monthEndMs })
    monthCount.value = Number(res && res.period && res.period.count) || 0
    totalCount.value = Number(res && res.total && res.total.count) || 0
    totalSaved.value = Number(res && res.total && res.total.saved) || 0
  } catch (e) {
    console.warn('[index] 读取战利品统计失败', e)
  }
}

// 读取首页累计统计（收益 / 战利品）
function loadOverview() {
  loadIncomeStats()
  loadLootStats()
}

// 读取当前用户的待办列表
async function loadTodos() {
  try {
    const res = await callFunction('todo', { action: 'list' })
    const list = (res && res.records) || []
    todos.value = list
      .map((r) => ({
        id: r._id,
        content: r.content || '',
        expected: r.expected || '',
        done: !!r.done
      }))
      // 未完成的排在最上方，已完成的依次排在最后（同组内保持原顺序）
      .sort((a, b) => (a.done ? 1 : 0) - (b.done ? 1 : 0))
    swipeOffset.value = {}
  } catch (e) {
    console.warn('[index] 读取待办失败', e)
  }
}

function openTodoSheet() {
  todoContent.value = ''
  todoExpect.value = ''
  todoSaving.value = false
  sheetVisible.value = false
  pickerVisible.value = false
  lootVisible.value = false
  todoVisible.value = true
}

function closeTodoSheet() {
  todoVisible.value = false
  uni.hideKeyboard && uni.hideKeyboard()
}

function onTodoContentInput(e) {
  todoContent.value = String((e && e.detail && e.detail.value) || '')
}

function onTodoExpectInput(e) {
  todoExpect.value = String((e && e.detail && e.detail.value) || '')
}

// 保存待办到数据库（绑定当前用户 openid）
async function saveTodo() {
  if (todoSaving.value) return
  const content = todoContent.value.trim()
  if (!content) {
    uni.showToast({ title: '请填写待办内容', icon: 'none' })
    return
  }
  const expected = todoExpect.value.trim()
  if (!expected) {
    uni.showToast({ title: '请填写预计收益或战利品', icon: 'none' })
    return
  }

  todoSaving.value = true
  try {
    await callFunction('todo', { action: 'add', content, expected })
    uni.showToast({ title: '已新增待办', icon: 'success' })
    closeTodoSheet()
    await loadTodos()
  } catch (e) {
    console.warn('[index] 待办保存失败', e)
    uni.showToast({ title: '保存失败，请重试', icon: 'none' })
  } finally {
    todoSaving.value = false
  }
}

// 关闭其它已打开的左滑项（保留当前正在滑动的这条）
function closeOtherSwipe(keepId) {
  const next = {}
  for (const k of Object.keys(swipeOffset.value)) next[k] = 0
  if (keepId) next[keepId] = swipeOffset.value[keepId] || 0
  swipeOffset.value = next
}

function onTodoTouchStart(id, e) {
  closeOtherSwipe(id)
  touchId = id
  touchStartOffset = swipeOffset.value[id] || 0
  const t = (e.touches && e.touches[0]) || e
  touchStartX = t.clientX
  touchStartY = t.clientY
  moved = false
  swiping.value = true
}

function onTodoTouchMove(id, e) {
  if (touchId !== id) return
  const t = (e.touches && e.touches[0]) || e
  const dx = t.clientX - touchStartX
  const dy = t.clientY - touchStartY
  if (!moved) {
    // 尚未判定方向：位移太小忽略；纵向位移更大时交还给页面滚动
    if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return
    if (Math.abs(dy) > Math.abs(dx)) {
      touchId = ''
      swiping.value = false
      return
    }
    moved = true
  }
  let next = touchStartOffset + dx
  if (next > 0) next = 0
  if (next < -DELETE_WIDTH) next = -DELETE_WIDTH
  swipeOffset.value = { ...swipeOffset.value, [id]: next }
}

function onTodoTouchEnd(id) {
  if (touchId !== id) return
  const cur = swipeOffset.value[id] || 0
  const open = cur < -DELETE_WIDTH / 2
  swipeOffset.value = { ...swipeOffset.value, [id]: open ? -DELETE_WIDTH : 0 }
  touchId = ''
  swiping.value = false
}

// 勾选待办：二次确认后标记为已完成
function onConfirmDone(t) {
  if (t.done) return
  // 已左滑打开时，先收起再操作
  if ((swipeOffset.value[t.id] || 0) < 0) {
    swipeOffset.value = { ...swipeOffset.value, [t.id]: 0 }
    return
  }
  uni.showModal({
    title: '提示',
    content: '确认完成吗？',
    cancelText: '取消',
    confirmText: '确认',
    success: (r) => {
      if (r.confirm) completeTodo(t)
    }
  })
}

async function completeTodo(t) {
  try {
    await callFunction('todo', { action: 'complete', id: t.id })
    await loadTodos()
  } catch (e) {
    console.warn('[index] 完成待办失败', e)
    uni.showToast({ title: '操作失败，请重试', icon: 'none' })
  }
}

// 左滑删除该条待办
async function onDeleteTodo(t) {
  try {
    await callFunction('todo', { action: 'remove', id: t.id })
    uni.showToast({ title: '已删除', icon: 'success' })
    await loadTodos()
  } catch (e) {
    console.warn('[index] 删除待办失败', e)
    uni.showToast({ title: '删除失败，请重试', icon: 'none' })
  }
}

onShow(() => {
  loadSources()
  loadOverview()
  loadTodos()
})
</script>

<style lang="scss" scoped>
/* 首页主内容：约 3/4 屏 */
.index__main {
  display: flex;
  flex-direction: column;
  min-height: 75vh;
}

/* 每日一句（横向滚动跑马灯） */
.quote {
  display: flex;
  align-items: center;
  height: 84rpx;
  padding: 0 24rpx;
  box-sizing: border-box;
  background-color: $wool-card-bg;
  border-radius: $wool-radius;
  box-shadow: 0 4rpx 16rpx rgba(31, 35, 41, 0.04);
  overflow: hidden;
}

.quote__tag {
  flex-shrink: 0;
  margin-right: 16rpx;
  padding-right: 16rpx;
  border-right: 1rpx solid $wool-border;
  font-size: 22rpx;
  font-weight: 600;
  color: $wool-primary;
}

.quote__viewport {
  flex: 1;
  min-width: 0;
  overflow: hidden;
}

.quote__text {
  display: inline-block;
  padding-left: 100%;
  white-space: nowrap;
  font-size: 26rpx;
  color: $wool-text;
  animation: quote-loop 16s linear infinite;
}

@keyframes quote-loop {
  0% {
    transform: translateX(0);
  }
  100% {
    transform: translateX(-100%);
  }
}

/* 累计统计面板 */
.panel {
  display: flex;
  flex-direction: column;
  flex: 1;
  margin-top: $wool-gap;
}

.panel__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.panel__label {
  font-size: 26rpx;
  color: $wool-text-secondary;
}

/* 面板右上角的小按钮：记一笔 */
.panel__btn {
  display: flex;
  align-items: center;
  height: 52rpx;
  padding: 0 20rpx;
  border-radius: 26rpx;
  background-color: $wool-primary-light;
}

.panel__btn-text {
  margin-left: 4rpx;
  font-size: 24rpx;
  color: $wool-primary;
}

.panel__btn--income {
  background-color: rgba(35, 181, 133, 0.12);

  .panel__btn-text {
    color: $wool-income;
  }
}

.panel__main {
  display: flex;
  align-items: baseline;
  margin-top: 12rpx;
}

.panel__symbol {
  margin-right: 8rpx;
  font-size: 40rpx;
  font-weight: 600;
  color: $wool-text;
}

.panel__symbol--income {
  color: $wool-income;
}

.panel__num {
  font-size: 68rpx;
  font-weight: 700;
  line-height: 1.1;
  color: $wool-text;
}

.panel__num--income {
  color: $wool-income;
}

.panel__num--loot {
  color: $wool-primary;
}

.panel__unit {
  margin-left: 10rpx;
  font-size: 30rpx;
  font-weight: 600;
  color: $wool-primary;
}

.panel__sub {
  display: flex;
  margin-top: auto;
  padding-top: 24rpx;
  border-top: 1rpx solid $wool-border;
}

.panel__sub-item {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.panel__sub-label {
  font-size: 24rpx;
  color: $wool-text-secondary;
}

.panel__sub-num {
  margin-top: 10rpx;
  font-size: 34rpx;
  font-weight: 600;
  color: $wool-text;
}

/* 我的待办 */
.todo {
  flex-shrink: 0;
  margin-top: $wool-gap;
}

.todo__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.todo__title {
  font-size: 30rpx;
  font-weight: 600;
  color: $wool-text;
}

.todo__add {
  display: flex;
  align-items: center;
  height: 56rpx;
  padding: 0 22rpx;
  border-radius: 28rpx;
  background: linear-gradient(135deg, #ffa05c 0%, $wool-primary 100%);
  box-shadow: 0 6rpx 14rpx rgba(255, 138, 61, 0.28);
}

.todo__add-text {
  margin-left: 6rpx;
  font-size: 24rpx;
  font-weight: 600;
  color: #ffffff;
}

.todo__list {
  margin-top: 8rpx;
}

.todo-item {
  position: relative;
  overflow: hidden;
}

/* 左滑露出的删除按钮 */
.todo-item__del {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 140rpx;
  font-size: 28rpx;
  font-weight: 600;
  color: #ffffff;
  background-color: $wool-expense;
}

/* 内容层（可左滑平移） */
.todo-item__wrap {
  position: relative;
  z-index: 1;
  background-color: $wool-card-bg;

  &.is-anim {
    transition: transform 0.2s ease;
  }
}

.todo-item__main {
  display: flex;
  align-items: center;
  padding: 22rpx 0;
  border-bottom: 1rpx solid $wool-border;
}

.todo-item:last-child .todo-item__main {
  border-bottom: none;
}

/* 勾选框（位于 item 最右侧） */
.todo-item__check {
  flex-shrink: 0;
  width: 40rpx;
  height: 40rpx;
  margin-left: 20rpx;
  box-sizing: border-box;
  border: 3rpx solid $wool-border;
  border-radius: 50%;
  background-color: $wool-card-bg;
}

.todo-item__text {
  display: flex;
  flex-direction: column;
}

.todo-item__content {
  font-size: 28rpx;
  font-weight: 500;
  color: $wool-text;
}

.todo-item__expected {
  margin-top: 8rpx;
  font-size: 24rpx;
  color: $wool-text-secondary;
}

/* 已完成：置灰 */
.todo-item.is-done .todo-item__content {
  color: $wool-text-placeholder;
  text-decoration: line-through;
}

.todo-item.is-done .todo-item__expected {
  color: $wool-text-placeholder;
}

.todo__empty {
  padding: 48rpx 0;
  text-align: center;
}

/* 新增待办表单 */
.todo-field {
  margin-top: 36rpx;
}

.todo-label {
  font-size: 26rpx;
  color: $wool-text;
}

.todo-label__req {
  margin-left: 6rpx;
  color: $wool-expense;
}

.todo-input {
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

.todo-ph {
  color: $wool-text-placeholder;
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

/* 暂时隐藏悬浮按钮组：需恢复显示时删掉该类名即可 */
.fab-group--hidden {
  display: none;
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
