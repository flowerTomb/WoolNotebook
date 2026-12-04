/**
 * 云函数：loot
 * 作用：战利品记录的写入，全部按 openid 隔离（每个用户一份数据）。
 *
 * 支持 action：
 * - add : 新增一条战利品记录 { title, goodPrice, originalPrice, photo }，返回 { ok: true, id }
 *
 * 记录结构（集合 loot_records）：
 * {
 *   _id, _openid,
 *   title:         String   战利品名称（必填）
 *   goodPrice:     Number   好价（元，必填，可为 0）
 *   originalPrice: Number   原价（元，选填，未填为 null）
 *   photo:         String   随手拍图片 fileID（选填，未传为空串）
 *   createdAt:     Date     创建时间
 * }
 */
const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()
const COLLECTION = 'loot_records'

exports.main = async (event = {}) => {
  const { OPENID } = cloud.getWXContext()

  switch (event.action) {
    case 'add':
      return await addRecord(OPENID, event)
    default:
      throw new Error(`未知操作：${event.action}`)
  }
}

async function addRecord(openid, event) {
  const title = String(event.title || '').trim()
  if (!title) throw new Error('请填写战利品名称')

  // 好价必填，但允许为 0 元
  const goodPrice = Number(event.goodPrice)
  if (!Number.isFinite(goodPrice) || goodPrice < 0) throw new Error('好价必须为不小于 0 的数字')

  // 原价选填：未填存 null
  const hasOriginal =
    event.originalPrice !== '' && event.originalPrice !== null && event.originalPrice !== undefined
  const originalPrice = hasOriginal ? Number(event.originalPrice) : null
  if (hasOriginal && (!Number.isFinite(originalPrice) || originalPrice < 0)) {
    throw new Error('原价必须为不小于 0 的数字')
  }

  const res = await db.collection(COLLECTION).add({
    data: {
      _openid: openid,
      title,
      goodPrice: Math.round(goodPrice * 100) / 100,
      originalPrice: originalPrice === null ? null : Math.round(originalPrice * 100) / 100,
      photo: String(event.photo || ''),
      createdAt: db.serverDate()
    }
  })

  return { ok: true, id: res._id }
}
