/**
 * 云函数：ledger
 * 作用：账本收益记录的写入，全部按 openid 隔离（每个用户一份数据）。
 *
 * 支持 action：
 * - add   : 新增一条收益记录 { amount, platform, platformColor }，返回 { ok: true, id }
 * - stats : 统计收益（按 openid 隔离），返回 { period, today, total }
 * - list  : 查询某时间段的账单记录（倒序），返回 { records }
 *
 * 记录结构（集合 ledger_records）：
 * {
 *   _id, _openid,
 *   amount:        Number  收益金额（元，保留 2 位小数）
 *   platform:      String  平台名称
 *   platformColor: String  平台图标背景色（便于后续展示）
 *   remark:        String  备注（预留，暂未写入）
 *   createdAt:     Date    创建时间
 * }
 */
const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()
const _ = db.command
const $ = db.command.aggregate
const COLLECTION = 'ledger_records'

exports.main = async (event = {}) => {
  const { OPENID } = cloud.getWXContext()

  switch (event.action) {
    case 'add':
      return await addRecord(OPENID, event)
    case 'stats':
      return await getStats(OPENID, event)
    case 'list':
      return await listRecords(OPENID, event)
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

/**
 * 统计收益：时间段由前端按本地时区算好毫秒时间戳传入，避免服务端时区偏差。
 * - period: 前端选中时间段的收益
 * - today : 今日收益
 * - total : 累计收益
 */
async function getStats(openid, event) {
  const [period, today, total] = await Promise.all([
    sumRange(openid, event.startMs, event.endMs),
    sumRange(openid, event.todayStartMs, event.todayEndMs),
    sumRange(openid, null, null)
  ])
  return { period, today, total }
}

/** 汇总某用户指定时间区间内的金额，不传区间则汇总全部 */
async function sumRange(openid, startMs, endMs) {
  const match = { _openid: openid }
  if (typeof startMs === 'number' && typeof endMs === 'number') {
    match.createdAt = _.gte(new Date(startMs)).and(_.lt(new Date(endMs)))
  }

  const res = await db
    .collection(COLLECTION)
    .aggregate()
    .match(match)
    .group({ _id: null, total: $.sum('$amount') })
    .end()

  const list = (res && res.list) || []
  return list.length ? Number(list[0].total) || 0 : 0
}

/** 查询某用户指定时间段的账单记录，按创建时间倒序（最新在最前） */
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

  return { records: res.data || [] }
}
