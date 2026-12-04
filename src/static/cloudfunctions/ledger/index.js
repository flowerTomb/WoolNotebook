/**
 * 云函数：ledger
 * 作用：账本收益记录的写入，全部按 openid 隔离（每个用户一份数据）。
 *
 * 支持 action：
 * - add : 新增一条收益记录 { amount, platform, platformColor }，返回 { ok: true, id }
 *
 * 记录结构（集合 ledger_records）：
 * {
 *   _id, _openid,
 *   amount:        Number  收益金额（元，保留 2 位小数）
 *   platform:      String  平台名称
 *   platformColor: String  平台图标背景色（便于后续展示）
 *   createdAt:     Date    创建时间
 * }
 */
const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()
const COLLECTION = 'ledger_records'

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
  const amount = Number(event.amount)
  if (!Number.isFinite(amount) || amount <= 0) throw new Error('金额必须为大于 0 的数字')

  const platform = String(event.platform || '').trim()
  if (!platform) throw new Error('请选择平台')

  const res = await db.collection(COLLECTION).add({
    data: {
      _openid: openid,
      amount: Math.round(amount * 100) / 100,
      platform,
      platformColor: String(event.platformColor || ''),
      createdAt: db.serverDate()
    }
  })

  return { ok: true, id: res._id }
}
