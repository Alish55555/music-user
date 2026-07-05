import axios from 'axios'

// 动态获取后端 API 地址
export const getBaseURL = () => {
  // 如果配置了环境变量，优先使用
  if (import.meta.env.VITE_API_BASE_URL) {
    return import.meta.env.VITE_API_BASE_URL
  }
  
  // 否则根据当前前端地址动态拼接
  const { protocol, hostname } = window.location
  // 将前端端口 5173 替换为后端端口 8088
  const backendHost = hostname
  const backendPort = 8088
  
  return `${protocol}//${backendHost}:${backendPort}`
}

// 创建 axios 实例
const request = axios.create({
  baseURL: getBaseURL(), // 动态获取后端地址
  timeout: 5000 // 请求超时时间
})

// 请求拦截器
request.interceptors.request.use(
  config => {
    // 获取 token
    const token = localStorage.getItem('token')
    
    // 调试日志
    console.log('🔑 请求 URL:', config.url, '| Token 存在:', !!token)
    
    // 所有接口如果有 token 都携带
    if (token) {
      config.headers['token'] = token
    }
    return config
  },
  error => {
    console.error('请求错误:', error)
    return Promise.reject(error)
  }
)

// 响应拦截器
request.interceptors.response.use(
  response => {
    // 直接返回响应数据
    return response.data
  },
  error => {
    // 统一处理 401 错误（未登录或 Token 无效）
    if (error.response && error.response.status === 401) {
      // 检查是否标记为跳过 401 拦截器
      const skipAuthInterceptor = error.config?.skipAuthInterceptor
      
      if (skipAuthInterceptor) {
        // 静默处理 401，返回默认值
        console.log('🔕 跳过 401 拦截器，返回默认值:', error.config.url)
        return Promise.resolve({ 
          code: 1, 
          data: false, 
          success: true,
          message: '未登录，默认返回未喜欢'
        })
      }
      
      console.warn('未登录或登录已过期:', error.config.url)
      
      // 清除本地 token
      localStorage.removeItem('token')
      localStorage.removeItem('username')
      
      // 不跳转，只提示用户
      alert('请先登录')
      
      // 返回 reject，让调用方知道请求失败
      return Promise.reject(new Error('请先登录'))
    }
    
    // 其他错误正常输出
    console.error('请求错误:', error)
    return Promise.reject(error)
  }
)

export default request
