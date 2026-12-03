/**
 * 云函数：feedback
 * 作用：接收用户提交的意见反馈，写入 feedback 集合。
 *
 * 支持 action：
 * - submit : 提交一条反馈，返回 { ok: true }
 */
const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()
const COLLECTION = 'feedback'

exports.main = async (event = {}) => {
  const { OPENID } = cloud.getWXContext()

  if (event.action !== 'submit') {
    throw new Error(`未知操作：${event.action}`)
  }

  const content = String(event.content || '').trim()
  if (!content) throw new Error('反馈内容不能为空')

  await db.collection(COLLECTION).add({
    data: { _openid: OPENID, content, createdAt: db.serverDate() }
  })

  return { ok: true }
}
