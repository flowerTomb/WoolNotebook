/**
 * 云函数：feedback
 * 作用：接收用户提交的意见反馈，写入 feedback 集合；并支持查看本人历史反馈。
 *
 * 支持 action：
 * - submit : 提交一条反馈，返回 { ok: true }
 * - list   : 返回当前用户的历史反馈（按时间倒序），返回 { records }
 */
const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()
const COLLECTION = 'feedback'

exports.main = async (event = {}) => {
  const { OPENID } = cloud.getWXContext()

  switch (event.action) {
    case 'submit':
      return await submitFeedback(OPENID, event)
    case 'list':
      return { records: await listFeedback(OPENID) }
    default:
      throw new Error(`未知操作：${event.action}`)
  }
}

async function submitFeedback(openid, event) {
  const content = String(event.content || '').trim()
  if (!content) throw new Error('反馈内容不能为空')

  await db.collection(COLLECTION).add({
    data: { _openid: openid, content, createdAt: db.serverDate() }
  })

  return { ok: true }
}

async function listFeedback(openid) {
  const res = await db.collection(COLLECTION)
    .where({ _openid: openid })
    .orderBy('createdAt', 'desc')
    .limit(100)
    .get()
  return res.data || []
}
