// 注意：这是模拟数据文件，实际应该调用后端 API
// 由于后端接口可能还未完全实现，这里提供模拟响应

// 模拟延迟
const delay = (ms = 500) => new Promise(resolve => setTimeout(resolve, ms))

// 模拟用户数据
const mockUsers = [
  { id: 1, username: 'admin', password: '123456', email: 'admin@qq.com' },
  { id: 2, username: 'test', password: '123456', email: 'test@qq.com' }
]

// 模拟 JWT Token
const generateToken = (userId, username) => {
  return `mock_jwt_token_${userId}_${username}_${Date.now()}`
}

// 模拟注册
export const mockRegister = async (username, password) => {
  await delay()
  
  // 检查用户名是否已存在
  const exists = mockUsers.find(u => u.username === username)
  if (exists) {
    return { code: 500, msg: '用户名已存在', data: null }
  }
  
  // 注册成功
  mockUsers.push({ id: mockUsers.length + 1, username, password })
  return { code: 200, msg: '注册成功', data: null }
}

// 模拟用户名密码登录
export const mockLoginByUsername = async (username, password) => {
  await delay()
  
  const user = mockUsers.find(u => u.username === username && u.password === password)
  
  if (!user) {
    // 检查用户名是否存在
    const exists = mockUsers.find(u => u.username === username)
    if (!exists) {
      return { code: 500, msg: '用户不存在', data: null }
    }
    return { code: 500, msg: '密码错误', data: null }
  }
  
  // 登录成功，返回 token
  const token = generateToken(user.id, user.username)
  return { code: 200, msg: '操作成功', data: token }
}

// 模拟邮箱验证码登录
export const mockLoginByCode = async (email, code) => {
  await delay()
  
  // 简单验证，实际应该验证验证码
  if (code !== '123456') {
    return { code: 500, msg: '验证码错误或已过期', data: null }
  }
  
  const user = mockUsers.find(u => u.email === email)
  if (!user) {
    return { code: 500, msg: '该邮箱未注册', data: null }
  }
  
  const token = generateToken(user.id, user.username)
  return { code: 200, msg: '操作成功', data: token }
}

// 模拟发送验证码
export const mockSendCode = async (email) => {
  await delay(1000)
  console.log('📧 向邮箱发送验证码:', email)
  console.log('验证码：123456')
  return { code: 200, msg: '验证码已发送', data: null }
}

// 模拟验证验证码
export const mockVerifyCode = async (email, code) => {
  await delay()
  
  if (code !== '123456') {
    return { code: 500, msg: '验证码错误或已过期', data: null }
  }
  
  // 返回临时 token
  const tempToken = `temp_token_${email}_${Date.now()}`
  return { code: 200, msg: '操作成功', data: tempToken }
}

// 模拟重置密码
export const mockResetPassword = async (email, token, newPassword) => {
  await delay()
  
  // 验证临时 token
  if (!token || !token.startsWith('temp_token_')) {
    return { code: 500, msg: '验证 token 无效或已过期，请重新获取验证码', data: null }
  }
  
  // 查找用户
  const user = mockUsers.find(u => u.email === email)
  if (!user) {
    return { code: 500, msg: '该邮箱未绑定用户', data: null }
  }
  
  // 更新密码
  user.password = newPassword
  return { code: 200, msg: '密码重置成功', data: null }
}
