import request from '@/http/request.js'

/**
 * 用户注册
 * @param {string} username - 用户名
 * @param {string} password - 密码
 */
export const register = (username, password) => {
  return request({
    url: '/user/user/register',
    method: 'post',
    data: {
      username,
      password
    }
  })
}

/**
 * 用户名密码登录
 * @param {string} username - 用户名
 * @param {string} password - 密码
 */
export const loginByUsername = (username, password) => {
  return request({
    url: '/user/user/login',
    method: 'post',
    data: {
      username,
      password
    }
  })
}

/**
 * 邮箱验证码登录
 * @param {string} email - 邮箱
 * @param {string} code - 验证码
 */
export const loginByCode = (email, code) => {
  return request({
    url: '/user/user/login-by-code',
    method: 'post',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    data: `email=${email}&code=${code}`
  })
}

/**
 * 发送邮箱验证码
 * @param {string} email - 邮箱
 */
export const sendCode = (email) => {
  return request({
    url: '/user/user/send-code',
    method: 'post',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    data: `email=${email}`
  })
}

/**
 * 验证邮箱验证码
 * @param {string} email - 邮箱
 * @param {string} code - 验证码
 */
export const verifyCode = (email, code) => {
  return request({
    url: '/user/user/verify-code',
    method: 'post',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    data: `email=${email}&code=${code}`
  })
}

/**
 * 重置密码
 * @param {string} email - 邮箱
 * @param {string} token - 临时 token
 * @param {string} newPassword - 新密码
 */
export const resetPassword = (email, token, newPassword) => {
  return request({
    url: '/user/user/reset-password',
    method: 'post',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    data: `email=${email}&token=${token}&newPassword=${newPassword}`
  })
}

/**
 * 查询当前用户信息
 */
export const getCurrentUserProfile = () => {
  return request({
    url: '/user/profile/current',
    method: 'get'
  })
}

/**
 * 根据ID查询用户信息
 * @param {number} userId - 用户ID
 */
export const getUserProfileById = (userId) => {
  return request({
    url: `/user/profile/${userId}`,
    method: 'get'
  })
}

/**
 * 修改当前用户信息
 * @param {Object} data - 用户信息数据
 */
export const updateUserProfile = (data) => {
  return request({
    url: '/user/profile/current',
    method: 'put',
    data
  })
}

/**
 * 上传头像（使用管理端图片上传接口）
 * @param {File} file - 图片文件
 */
export const uploadAvatar = (file) => {
  const formData = new FormData()
  formData.append('file', file)
  
  return request({
    url: '/admin/file/upload/image',
    method: 'post',
    data: formData,
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  })
}
