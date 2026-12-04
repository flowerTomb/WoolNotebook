/**
 * 云函数：loot
 * 作用：战利品记录 / 战利品分类，全部按 openid 隔离（每个用户一份数据）。
 *
 * 支持 action：
 * - add            : 新增一条战利品记录 { title, goodPrice, originalPrice, photo }，返回 { ok: true, id }
 * - stats          : 统计战利品件数与节省金额，返回 { period: { count, saved }, total: { count, saved } }
 * - list           : 查询某时间段的战利品记录（倒序），返回 { records }
 * - getCategories  : 读取战利品分类，返回 { categories: Array | null }（null 表示还没自定义，前端展示默认分类）
 * - saveCategories : 覆盖保存战利品分类，返回 { ok: true }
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
 *
 * 分类结构（集合 loot_categories，最多两级）：
 * {
 *   _id, _openid,
 *   categories: [ { id, name, children: [ { id, name } ] } ],
 *   createdAt, updatedAt
 * }
 */
const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()
const _ = db.command
const $ = db.command.aggregate
const COLLECTION = 'loot_records'
const CATEGORY_COLLECTION = 'loot_categories'

exports.main = async (event = {}) => {
  const { OPENID } = cloud.getWXContext()

  switch (event.action) {
    case 'add':
      return await addRecord(OPENID, event)
    case 'stats':
      return await getStats(OPENID, event)
    case 'list':
      return { records: await listRecords(OPENID, event) }
    case 'getCategories':
      return { categories: await getCategories(OPENID) }
    case 'saveCategories':
      await saveCategories(OPENID, event.categories)
      return { ok: true }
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
      categoryParent: String(event.categoryParent || ''),
      categoryChild: String(event.categoryChild || ''),
      createdAt: db.serverDate()
    }
  })

  return { ok: true, id: res._id }
}

/**
 * 统计战利品：时间段由前端按本地时区算好毫秒时间戳传入，避免服务端时区偏差。
 * - period: 前端选中时间段的 { count, saved }
 * - total : 累计的 { count, saved }
 * 节省金额 = 原价 - 好价（仅原价存在且大于好价时计入，无原价按 0 计）。
 */
async function getStats(openid, event) {
  const [period, total] = await Promise.all([
    summaryRange(openid, event.startMs, event.endMs),
    summaryRange(openid, null, null)
  ])
  return { period, total }
}

/** 汇总某用户指定时间段的战利品件数与节省金额，不传区间则汇总全部 */
async function summaryRange(openid, startMs, endMs) {
  const match = { _openid: openid }
  if (typeof startMs === 'number' && typeof endMs === 'number') {
    match.createdAt = _.gte(new Date(startMs)).and(_.lt(new Date(endMs)))
  }

  const [cntRes, sumRes] = await Promise.all([
    db.collection(COLLECTION).where(match).count(),
    db
      .collection(COLLECTION)
      .aggregate()
      .match(match)
      .project({
        saved: $.cond({
          if: $.gt([$.ifNull(['$originalPrice', '$goodPrice']), '$goodPrice']),
          then: $.subtract([$.ifNull(['$originalPrice', '$goodPrice']), '$goodPrice']),
          else: 0
        })
      })
      .group({ _id: null, saved: $.sum('$saved') })
      .end()
  ])

  const list = (sumRes && sumRes.list) || []
  const saved = list.length ? Math.round((Number(list[0].saved) || 0) * 100) / 100 : 0
  return { count: cntRes.total || 0, saved }
}

/** 查询某用户指定时间段的战利品记录，按创建时间倒序（最新在最前） */
async function listRecords(openid, event) {
  const where = { _openid: openid }
  if (typeof event.startMs === 'number' && typeof event.endMs === 'number') {
    where.createdAt = _.gte(new Date(event.startMs)).and(_.lt(new Date(event.endMs)))
  }

  const res = await db
    .collection(COLLECTION)
    .where(where)
    .orderBy('createdAt', 'desc')
    .limit(1000)
    .get()

  return res.data || []
}

async function getCategories(openid) {
  const res = await db.collection(CATEGORY_COLLECTION).where({ _openid: openid }).limit(1).get()
  const doc = res.data[0]
  if (!doc) return null
  return Array.isArray(doc.categories) ? doc.categories : []
}

async function saveCategories(openid, categories) {
  // 规范化：最多两层，过滤空名
  const list = Array.isArray(categories)
    ? categories
        .map((c) => ({
          id: String((c && c.id) || ''),
          name: String((c && c.name) || '').trim(),
          children: Array.isArray(c && c.children)
            ? c.children
                .map((s) => ({ id: String((s && s.id) || ''), name: String((s && s.name) || '').trim() }))
                .filter((s) => s.name)
            : []
        }))
        .filter((c) => c.name)
    : []

  const { total } = await db.collection(CATEGORY_COLLECTION).where({ _openid: openid }).count()
  if (total === 0) {
    await db.collection(CATEGORY_COLLECTION).add({
      data: {
        _openid: openid,
        categories: list,
        createdAt: db.serverDate(),
        updatedAt: db.serverDate()
      }
    })
  } else {
    await db.collection(CATEGORY_COLLECTION).where({ _openid: openid }).update({
      data: { categories: list, updatedAt: db.serverDate() }
    })
  }
}
