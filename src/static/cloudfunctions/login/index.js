/**
 * 云函数：login
 * 作用：静默获取用户 openid，作为用户唯一标识，并在 users 集合中记录登录信息。
 */
const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()
const USERS = 'users'

exports.main = async () => {
  const { OPENID, APPID, UNIONID } = cloud.getWXContext()
  const now = db.serverDate()

  // 首次登录写入用户记录，之后仅更新最后登录时间
  try {
    console.log('查询')
    const { total } = await db.collection(USERS).where({ _openid: OPENID }).count()
    console.log('查询结果',db.collection(USERS))
    if (total === 0) {
      await db.collection(USERS).add({
        data: {
          _openid: OPENID,
          unionid: UNIONID || '',
          createdAt: now,
          lastLoginAt: now
        }
      })
    } else {
      await db.collection(USERS).where({ _openid: OPENID }).update({
        data: { lastLoginAt: now }
      })
    }
  } catch (e) {
    // 用户表写入失败不影响登录本身
    console.error('[login] 写入 users 失败', e)
  }

  return { openid: OPENID, appid: APPID, unionid: UNIONID || '' }
}
