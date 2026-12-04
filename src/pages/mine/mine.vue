<template>
  <view class="wool-page mine">
    <!-- 用户信息模块：头像 / 昵称 / 称号，半透明背景 -->
    <view class="profile">
      <view class="profile__avatar" :style="avatar ? '' : `background-color: ${avatarColor}`" @click="handleEditAvatar">
        <image v-if="avatar" class="profile__avatar-img" :src="avatar" mode="aspectFill" />
        <text v-else class="profile__avatar-emoji">{{ avatarEmoji }}</text>
      </view>

      <view class="profile__info">
        <view class="profile__name-row" @click="handleEditNickname">
          <text class="profile__name wool-ellipsis">{{ nickname }}</text>
          <uni-icons class="profile__edit" type="compose" size="16" color="#ffffff" />
        </view>
        <view class="profile__title">{{ title }}</view>
      </view>
    </view>

    <!-- 功能 item 区 -->
    <view class="wool-card mine__menu">
      <view class="mine__item" hover-class="mine__item--hover" @click="goSource">
        <uni-icons type="wallet" size="20" color="#ff8a3d" />
        <text class="mine__item-text">收益来源管理</text>
        <uni-icons type="right" size="15" color="#c0c4cc" />
      </view>
      <view class="mine__item" hover-class="mine__item--hover" @click="goLootCategory">
        <uni-icons type="gift" size="20" color="#ff8a3d" />
        <text class="mine__item-text">战利品分类管理</text>
        <uni-icons type="right" size="15" color="#c0c4cc" />
      </view>
      <view class="mine__item" hover-class="mine__item--hover" @click="goFeedback">
        <uni-icons type="chat" size="20" color="#ff8a3d" />
        <text class="mine__item-text">意见反馈</text>
        <uni-icons type="right" size="15" color="#c0c4cc" />
      </view>
      <view class="mine__item" hover-class="mine__item--hover" @click="goContact">
        <uni-icons type="phone" size="20" color="#ff8a3d" />
        <text class="mine__item-text">联系我们</text>
        <uni-icons type="right" size="15" color="#c0c4cc" />
      </view>
    </view>

    <text class="mine__footer">羊毛小本 · 记录每一笔小确幸</text>
  </view>
</template>

<script setup>
import { ref, computed } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { useUser } from '@/store/user'
import { isCloudSupported, callFunction, uploadFile } from '@/utils/cloud'
const title = '薅羊毛新手'
const STORAGE_KEY = 'wool:profile'
const NICK_PREFIX = ['勤劳的', '快乐的', '机灵的', '元气满满的', '低调的', '飞速的', '靠谱的', '专注的']
const NICK_SUFFIX = ['羊毛党', '捡漏达人', '省钱小能手', '剁手侠', '薅毛人', '折扣猎手', '羊毛星人', '省钱专家']
const AVATAR_EMOJIS = ['🐑', '🦊', '🐱', '🐶', '🐼', '🐨', '🦁', '🐯', '🐷', '🐸', '🐵', '🦄', '🐝', '🦉', '🐧', '🐰']
const AVATAR_COLORS = ['#ffd8b8', '#ffe1a8', '#c9e7ff', '#d8f3e6', '#ffd6e0', '#e3d8ff', '#d9f2ff', '#ffe8cc']

const { state: userState, login } = useUser()
const cloudEnabled = isCloudSupported()

const nickname = ref('')
const avatar = ref('') // 云端头像地址；为空时展示随机 emoji 头像
const loading = ref(false)

// 计算字符串的 hash 值，按 openid 稳定生成
function hash(str) {
  let h = 0
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0
  return h
}

const seed = computed(() => userState.openid || 'wool-notebook')
const avatarEmoji = computed(() => AVATAR_EMOJIS[hash(seed.value) % AVATAR_EMOJIS.length])
const avatarColor = computed(() => AVATAR_COLORS[hash(seed.value + '#bg') % AVATAR_COLORS.length])
// 随机选择一个元素
function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)]
}

// 随机昵称
function randomNickname() {
  return pick(NICK_PREFIX) + pick(NICK_SUFFIX) + Math.floor(Math.random() * 90 + 10)
}

// 从本地缓存加载用户资料
function loadLocal() {
  try {
    const p = uni.getStorageSync(STORAGE_KEY)
    if (p && typeof p === 'object') return p
  } catch (e) {
    // ignore
  }
  return null
}

// 保存用户资料到本地缓存
function saveLocal() {
  try {
    uni.setStorageSync(STORAGE_KEY, { nickname: nickname.value, avatar: avatar.value })
  } catch (e) {
    // ignore
  }
}

// 保存用户资料到云端
async function saveToCloud() {
  if (!cloudEnabled || !userState.openid) return
  try {
    await callFunction('user', { action: 'update', nickname: nickname.value, avatar: avatar.value })
  } catch (e) {
    console.warn('[mine] 保存用户资料失败', e)
  }
}

// 获取用户信息
async function loadProfile() {
  if (loading.value) return
  loading.value = true
  try {
    // 1. 本地缓存优先渲染
    const local = loadLocal()
    if (local) {
      if (local.nickname) nickname.value = local.nickname
      avatar.value = local.avatar || ''
    }
    // 2. 无昵称时随机生成一个
    if (!nickname.value) {
      nickname.value = randomNickname()
      saveLocal()
    }
    // 3. 云端拉取（仅微信小程序端）
    if (!cloudEnabled) return
    if (!userState.openid) await login()
    if (!userState.openid) return
    const res = await callFunction('user', { action: 'get' })
    // 
    const profile = res && res.profile
    if (profile && profile.nickname) {
      nickname.value = profile.nickname
      avatar.value = profile.avatar || ''
      saveLocal()
    } else {
      // 云端还没有资料 → 把当前结果写上去
      await saveToCloud()
    }
  } catch (e) {
    console.warn('[mine] 拉取用户资料失败', e)
  } finally {
    loading.value = false
  }
}

function handleEditNickname() {
  uni.showModal({
    title: '修改昵称',
    editable: true,
    placeholderText: '请输入新的昵称',
    content: nickname.value,
    confirmColor: '#ff8a3d',
    success: (res) => {
      if (!res.confirm) return
      const name = (res.content || '').trim()
      if (!name) {
        uni.showToast({ title: '昵称不能为空', icon: 'none' })
        return
      }
      nickname.value = name.slice(0, 16)
      saveLocal()
      saveToCloud()
    }
  })
}

function chooseImage() {
  return new Promise((resolve) => {
    uni.chooseImage({
      count: 1,
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: (r) => resolve((r.tempFilePaths || [])[0] || ''),
      fail: () => resolve('')
    })
  })
}

async function handleEditAvatar() {
  const filePath = await chooseImage()
  if (!filePath) return
  // 本地即时预览
  avatar.value = filePath
  saveLocal()
  if (!cloudEnabled || !userState.openid) return
  try {
    uni.showLoading({ title: '上传中…', mask: true })
    const ext = (filePath.match(/\.(\w+)$/) || [, 'png'])[1]
    const fileID = await uploadFile(filePath, `avatars/${userState.openid}_${Date.now()}.${ext}`)
    avatar.value = fileID
    saveLocal()
    await saveToCloud()
    uni.hideLoading()
    uni.showToast({ title: '头像已更新', icon: 'success' })
  } catch (e) {
    uni.hideLoading()
    console.warn('[mine] 头像上传失败', e)
    uni.showToast({ title: '头像上传失败', icon: 'none' })
  }
}

// 收益来源管理
function goSource() {
  uni.navigateTo({ url: '/pages/source/source' })
}

// 战利品分类管理
function goLootCategory() {
  uni.navigateTo({ url: '/pages/loot-category/loot-category' })
}

// 反馈建议
function goFeedback() {
  uni.navigateTo({ url: '/pages/feedback/feedback' })
}

// 联系我们
function goContact() {
  uni.navigateTo({ url: '/pages/contact/contact' })
}

onShow(() => {
  loadProfile()
})
</script>

<style lang="scss" scoped>
.mine {
  background: linear-gradient(180deg, $wool-primary-light 0%, $wool-bg 42%);
}

/* 用户信息模块：半透明背景（修改下面的 rgba 透明度 / 渐变色即可调整样式） */
.profile {
  position: relative;
  display: flex;
  align-items: center;
  padding: 40rpx $wool-gap;
  margin-bottom: $wool-gap;
  border-radius: $wool-radius-lg;
  background: linear-gradient(135deg, rgba(255, 164, 97, 0.92) 0%, rgba(255, 138, 61, 0.8) 100%);
  box-shadow: 0 12rpx 28rpx rgba(255, 138, 61, 0.24);
  overflow: hidden;

  &__avatar {
    width: 120rpx;
    height: 120rpx;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    margin-right: 24rpx;
    overflow: hidden;
    background-color: rgba(255, 255, 255, 0.85);
    border: 4rpx solid rgba(255, 255, 255, 0.6);
  }

  &__avatar-img {
    width: 100%;
    height: 100%;
  }

  &__avatar-emoji {
    font-size: 56rpx;
    line-height: 1;
  }

  &__info {
    flex: 1;
    min-width: 0;
  }

  &__name-row {
    display: flex;
    align-items: center;
  }

  &__name {
    max-width: 360rpx;
    font-size: 36rpx;
    font-weight: 700;
    color: #ffffff;
  }

  &__edit {
    margin-left: 12rpx;
  }

  &__title {
    display: inline-flex;
    align-items: center;
    margin-top: 14rpx;
    padding: 4rpx 18rpx;
    font-size: 22rpx;
    color: #ffffff;
    background-color: rgba(255, 255, 255, 0.24);
    border-radius: 999rpx;
  }
}

/* item 区 */
.mine__menu {
  padding: 0;
  overflow: hidden;
}

.mine__item {
  display: flex;
  align-items: center;
  padding: 28rpx $wool-gap;

  & + .mine__item {
    border-top: 1rpx solid $wool-border;
  }

  &--hover {
    background-color: #fafbfc;
  }
}

.mine__item-text {
  flex: 1;
  min-width: 0;
  margin-left: 20rpx;
  font-size: 30rpx;
  color: $wool-text;
}

.mine__footer {
  display: block;
  margin-top: 60rpx;
  text-align: center;
  font-size: 22rpx;
  color: $wool-text-placeholder;
}
</style>
