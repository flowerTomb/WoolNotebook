/**
 * 云函数：source
 * 作用：读取 / 保存当前用户的收益来源列表，全部按 openid 隔离。
 *      每个用户的收益来源互不相同，与用户信息绑定。
 *
 * 支持 action：
 * - get  : 读取收益来源，返回 { sources: Array | null }（null 表示该用户还没有自定义数据，前端展示默认列表）
 * - save : 覆盖保存当前用户的收益来源列表，返回 { ok: true }
 */
const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()
const COLLECTION = 'income_sources'

exports.main = async (event = {}) => {
  const { OPENID } = cloud.getWXContext()

  switch (event.action) {
    case 'get':
      return { sources: await getSources(OPENID) }
    case 'save':
      await saveSources(OPENID, event.sources)
      return { ok: true }
    default:
      throw new Error(`未知操作：${event.action}`)
  }
}

async function getSources(openid) {
  const res = await db.collection(COLLECTION).where({ _openid: openid }).limit(1).get()
  const doc = res.data[0]
  if (!doc) return null
  return Array.isArray(doc.sources) ? doc.sources : []
}

async function saveSources(openid, sources) {
  const list = Array.isArray(sources)
    ? sources
        .map((s) => ({
          id: String((s && s.id) || ''),
          name: String((s && s.name) || '').trim(),
          color: String((s && s.color) || '')
        }))
        .filter((s) => s.name)
    : []

  const { total } = await db.collection(COLLECTION).where({ _openid: openid }).count()
  if (total === 0) {
    await db.collection(COLLECTION).add({
      data: { _openid: openid, sources: list, createdAt: db.serverDate(), updatedAt: db.serverDate() }
    })
  } else {
    await db.collection(COLLECTION).where({ _openid: openid }).update({
      data: { sources: list, updatedAt: db.serverDate() }
    })
  }
}
