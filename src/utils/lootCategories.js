/**
 * 战利品分类 - 共享数据与工具
 *
 * 「战利品分类」按 openid 存在云端（loot 云函数），最多两级：
 * 一级分类 -> 二级分类。用户没有自定义数据时，使用下面这套主流默认分类。
 */
import { isCloudSupported, callFunction } from '@/utils/cloud'

/** 默认的主流战利品分类（一级 -> 二级），用户未自定义时使用 */
export const DEFAULT_LOOT_CATEGORIES = [
  { name: '餐饮', children: ['外卖', '奶茶饮品', '零食', '生鲜'] },
  { name: '日用', children: ['纸品', '清洁', '收纳', '厨房用品'] },
  { name: '书籍', children: ['文学', '教材', '工具书', '童书'] },
  { name: '美妆', children: ['护肤', '彩妆', '洗护', '香水'] },
  { name: '数码', children: ['手机配件', '影音', '电脑周边'] },
  { name: '服饰', children: ['上衣', '裤装', '鞋靴', '配饰'] },
  { name: '母婴', children: ['纸尿裤', '玩具', '辅食', '童装'] }
]

/** 生成带 id 的默认分类（一级 / 二级均生成稳定 id） */
export function buildDefaultLootCategories() {
  return DEFAULT_LOOT_CATEGORIES.map((c, i) => ({
    id: `default-${i}`,
    name: c.name,
    children: c.children.map((s, j) => ({ id: `default-${i}-${j}`, name: s }))
  }))
}

/** 生成一个分类 id */
export function genCategoryId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

/**
 * 读取战利品分类：云端按 openid 隔离；
 * 无自定义数据或非云环境时返回默认分类。
 * @returns {Promise<Array<{id:string,name:string,children:Array<{id:string,name:string}>}>>}
 */
export async function fetchLootCategories() {
  if (!isCloudSupported()) return buildDefaultLootCategories()
  try {
    const res = await callFunction('loot', { action: 'getCategories' })
    return Array.isArray(res && res.categories) ? res.categories : buildDefaultLootCategories()
  } catch (e) {
    console.warn('[lootCategories] 读取战利品分类失败', e)
    return buildDefaultLootCategories()
  }
}
