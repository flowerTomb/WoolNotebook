/**
 * 云函数：todo
 * 作用：我的待办记录的写入与查询，全部按 openid 隔离（每个用户一份数据）。
 *
 * 支持 action：
 * - add      : 新增一条待办 { content, expected }，返回 { ok: true, id }
 * - list     : 查询当前用户的待办（倒序），返回 { records }
 * - complete : 将某条待办标记为已完成 { id }，返回 { ok: true }
 * - remove   : 删除某条待办 { id }，返回 { ok: true }
 *
 * 记录结构（集合 todo_records）：
 * {
 *   _id, _openid,
 *   content:   String  待办内容（必填）
 *   expected:  String  预计收益或战利品（必填）
 *   done:      Boolean 是否已完成（默认 false）
 *   createdAt: Date    创建时间
 *   doneAt:    Date    完成时间（未完成时不写入）
 * }
 */
const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()
const COLLECTION = 'todo_records'

exports.main = async (event = {}) => {
  const { OPENID } = cloud.getWXContext()

  switch (event.action) {
    case 'add':
      return await addRecord(OPENID, event)
    case 'list':
      return { records: await listRecords(OPENID) }
    case 'complete':
      return await completeRecord(OPENID, event)
    case 'remove':
      return await removeRecord(OPENID, event)
    default:
      throw new Error(`未知操作：${event.action}`)
  }
}

async function addRecord(openid, event) {
  const content = String(event.content || '').trim()
  if (!content) throw new Error('请填写待办内容')

  const expected = String(event.expected || '').trim()
  if (!expected) throw new Error('请填写预计收益或战利品')

  const res = await db.collection(COLLECTION).add({
    data: { _openid: openid, content, expected, done: false, createdAt: db.serverDate() }
  })

  return { ok: true, id: res._id }
}

/** 查询当前用户的待办，按创建时间倒序（最新在最前） */
async function listRecords(openid) {
  const res = await db
    .collection(COLLECTION)
    .where({ _openid: openid })
    .orderBy('createdAt', 'desc')
    .limit(200)
    .get()

  return res.data || []
}

/** 将某条待办标记为已完成（仅能操作属于当前用户的记录） */
async function completeRecord(openid, event) {
  const id = String(event.id || '')
  if (!id) throw new Error('缺少待办 id')

  await db
    .collection(COLLECTION)
    .where({ _id: id, _openid: openid })
    .update({ data: { done: true, doneAt: db.serverDate() } })

  return { ok: true }
}

/** 删除某条待办（仅能操作属于当前用户的记录） */
async function removeRecord(openid, event) {
  const id = String(event.id || '')
  if (!id) throw new Error('缺少待办 id')

  await db
    .collection(COLLECTION)
    .where({ _id: id, _openid: openid })
    .remove()

  return { ok: true }
}
