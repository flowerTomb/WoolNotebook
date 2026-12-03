import { reactive } from 'vue'
import { callFunction } from '@/utils/cloud'

/** 全局共享的用户状态（单例） */
const state = reactive({
  openid: '', // 用户唯一标识，由 login 云函数返回
  ready: false, // 是否已完成一次登录尝试
  logging: false
})

/**
 * 静默登录：通过 login 云函数获取 openid
 * 非微信端或云函数未部署时会失败，此时保持未登录状态，不影响本地使用。
 */
export async function login() {
  if (state.logging) return state.openid
  state.logging = true
  try {
    const res = await callFunction('login')
    state.openid = (res && res.openid) || ''
  } catch (e) {
    console.warn('[user] 登录失败（可能未部署 login 云函数或非微信端）', e)
  } finally {
    state.logging = false
    state.ready = true
  }
  return state.openid
}

/** 用户 store（组合式用法） */
export function useUser() {
  return { state, login }
}
