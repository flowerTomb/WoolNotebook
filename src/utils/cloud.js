/**
 * 微信云开发封装（基于 wx.cloud）
 *
 * 本项目使用微信原生云开发：
 * - 前端所有业务 / 数据调用统一通过 wx.cloud.callFunction 走云函数；
 * - 云函数使用 wx-server-sdk 操作微信云开发数据库；
 */

/** 云开发环境 ID */
export const CLOUD_ENV_ID = 'cloud1-d6gr0j2sne42d3422'

let inited = false

/** 当前平台是否支持微信云开发 */
export function isCloudSupported() {
  // #ifdef MP-WEIXIN
  return typeof wx !== 'undefined' && !!wx.cloud
  // #endif
  // #ifndef MP-WEIXIN
  return false
  // #endif
}

/** 初始化云开发（幂等，应用启动时调用一次即可） */
export function initCloud() {
  if (inited) return true
  // #ifdef MP-WEIXIN
  if (typeof wx !== 'undefined' && wx.cloud) {
    wx.cloud.init({ env: CLOUD_ENV_ID, traceUser: true })
    inited = true
    return true
  }
  // #endif
  return false
}

/**
 * 调用云函数，resolve 云函数 return 的结果
 * @param {string} name 云函数名
 * @param {object} data 入参
 */
export function callFunction(name, data = {}) {
  return new Promise((resolve, reject) => {
    // #ifdef MP-WEIXIN
    if (!isCloudSupported()) {
      reject(new Error('当前环境不支持微信云开发'))
      return
    }
    initCloud()
    wx.cloud.callFunction({
      name,
      data,
      success: (res) => resolve(res.result),
      fail: (err) => reject(err)
    })
    return
    // #endif
    // #ifndef MP-WEIXIN
    reject(new Error('当前平台不支持微信云开发'))
    // #endif
  })
}

/**
 * 上传文件到云存储
 * @param {string} filePath 本地临时文件路径（如 uni.chooseImage 返回的路径）
 * @param {string} cloudPath 云端路径，如 receipts/xxx.png
 * @returns {Promise<string>} fileID
 */
export function uploadFile(filePath, cloudPath) {
  return new Promise((resolve, reject) => {
    // #ifdef MP-WEIXIN
    if (!isCloudSupported()) {
      reject(new Error('当前环境不支持微信云开发'))
      return
    }
    initCloud()
    wx.cloud.uploadFile({
      cloudPath,
      filePath,
      success: (res) => resolve(res.fileID),
      fail: (err) => reject(err)
    })
    return
    // #endif
    // #ifndef MP-WEIXIN
    reject(new Error('当前平台不支持微信云开发'))
    // #endif
  })
}
