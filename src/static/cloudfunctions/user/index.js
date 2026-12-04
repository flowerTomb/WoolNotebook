/**
 * 云函数：user
 * 作用：读取 / 更新当前用户的资料（昵称、头像），全部按 openid 隔离。
 *
 * 支持 action：
 * - get    : 读取用户资料，返回 { profile: { nickname, avatar } | null }
 * - update : 更新昵称 / 头像（不存在则创建）
 */
const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()
const USERS = 'users'

exports.main = async (event = {}) => {
  const { OPENID } = cloud.getWXContext()

  switch (event.action) {
    case 'get':
      return { profile: await getProfile(OPENID) }
    case 'update':
      await updateProfile(OPENID, event)
      return { ok: true }
    default:
      throw new Error(`未知操作：${event.action}`)
  }
}

async function getProfile(openid) {
  const res = await db.collection(USERS).where({ _openid: openid }).limit(1).get()
  const doc = res.data[0]
  if (!doc) return null
  return { nickname: doc.nickname || '', avatar: doc.avatar || '' }
}

async function updateProfile(openid, event) {
  const data = {
    nickname: event.nickname || '',
    avatar: event.avatar || '',
    updatedAt: db.serverDate()
  }
  console.log('查询了2',data)
  const { total } = await db.collection(USERS).where({ _openid: openid }).count()
  console.log('查询结果',db.collection(USERS))
  if (total === 0) {
    await db.collection(USERS).add({
      data: { _openid: openid, createdAt: db.serverDate(), ...data }
    })
  } else {
    await db.collection(USERS).where({ _openid: openid }).update({ data })
  }
}
