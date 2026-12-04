/**
 * 收益来源 - 共享数据与工具
 *
 * 「收益来源」数据按 openid 存在云端（source 云函数），
 * 我的页（收益来源管理）和首页记账弹窗共用这里的读取逻辑，保证两处来源一致。
 */
import { isCloudSupported, callFunction } from '@/utils/cloud'

/** 默认展示的主流收益来源 App（名称 + 品牌色），当用户还没有自定义数据时使用 */
export const DEFAULT_SOURCES = [
  { name: '淘宝', color: '#ff5a1f' },
  { name: '京东', color: '#e1251b' },
  { name: '拼多多', color: '#e02e24' },
  { name: '支付宝', color: '#1677ff' },
  { name: '美团', color: '#f5a623' },
  { name: '饿了么', color: '#0095ff' }
]

/** 生成带 id 的默认来源列表 */
export function buildDefaultSources() {
  return DEFAULT_SOURCES.map((s, i) => ({ id: `default-${i}`, name: s.name, color: s.color }))
}

/**
 * 读取收益来源：云端按 openid 隔离；
 * 无自定义数据或非云环境时返回默认列表。
 * @returns {Promise<Array<{id:string,name:string,color:string}>>}
 */
export async function fetchIncomeSources() {
  if (!isCloudSupported()) return buildDefaultSources()
  try {
    const res = await callFunction('source', { action: 'get' })
    return Array.isArray(res && res.sources) ? res.sources : buildDefaultSources()
  } catch (e) {
    console.warn('[incomeSources] 读取收益来源失败', e)
    return buildDefaultSources()
  }
}

/** 取名称首字，作为圆形图标内容 */
export function firstChar(name) {
  return (name || '').trim().charAt(0)
}

/** 根据背景色亮度选择可读的文字颜色 */
export function textColor(hex) {
  const c = (hex || '').replace('#', '')
  const r = parseInt(c.slice(0, 2), 16) || 0
  const g = parseInt(c.slice(2, 4), 16) || 0
  const b = parseInt(c.slice(4, 6), 16) || 0
  const lightness = (0.299 * r + 0.587 * g + 0.114 * b) / 255
  return lightness > 0.7 ? '#1f2329' : '#ffffff'
}
