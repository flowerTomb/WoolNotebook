/**
 * 通用格式化工具
 */

/** 金额格式化：1234.5 -> 1,234.50 */
export function formatMoney(value) {
  const num = Number(value)
  const safe = Number.isFinite(num) ? num : 0
  const [int, dec] = safe.toFixed(2).split('.')
  return `${int.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}.${dec}`
}

/** 数字 -> YYYY-MM-DD */
export function formatDate(date = new Date()) {
  const d = toDate(date)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/** 数字 -> YYYY年M月 */
export function formatMonth(date = new Date()) {
  const d = toDate(date)
  return `${d.getFullYear()}年${d.getMonth() + 1}月`
}

/** 数字 -> YYYY-MM（用于按月分组 / 过滤） */
export function monthKey(date = new Date()) {
  const d = toDate(date)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`
}

/** 取某个日期所在月份的中文简写，如 12月 */
export function monthShort(key) {
  const [, m] = String(key).split('-')
  return `${Number(m)}月`
}

function pad(n) {
  return n < 10 ? `0${n}` : `${n}`
}

function toDate(date) {
  if (date instanceof Date) return date
  if (typeof date === 'string') {
    const parsed = new Date(date.replace(/-/g, '/'))
    if (!Number.isNaN(parsed.getTime())) return parsed
  }
  return new Date()
}
