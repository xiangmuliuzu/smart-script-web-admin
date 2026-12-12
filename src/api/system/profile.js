import request from '@/utils/request'

/** 修改当前登录管理员的登录密码 */
export function updateProfilePwd(data) {
  return request({ url: '/system/user/profile/updatePwd', method: 'put', data })
}
