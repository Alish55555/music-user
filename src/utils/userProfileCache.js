/**
 * 用户信息缓存工具
 * 用于避免重复请求用户信息接口
 */

let cachedProfile = null
let isLoading = false
let lastFetchTime = 0
const CACHE_DURATION = 5000 // 5秒缓存时间

/**
 * 获取当前用户信息（带缓存）
 * @param {Function} fetchFn - 获取用户信息的函数
 * @returns {Promise<Object>} 用户信息
 */
export async function getCachedUserProfile(fetchFn) {
  const now = Date.now()
  
  // 如果有缓存且未过期，直接返回
  if (cachedProfile && (now - lastFetchTime < CACHE_DURATION)) {
    console.log('📦 使用缓存的用户信息')
    return cachedProfile
  }
  
  // 如果正在加载，等待加载完成
  if (isLoading) {
    console.log('⏳ 等待用户信息加载完成...')
    // 轮询等待加载完成
    return new Promise((resolve) => {
      const checkInterval = setInterval(() => {
        if (!isLoading && cachedProfile) {
          clearInterval(checkInterval)
          resolve(cachedProfile)
        }
      }, 100)
      
      // 超时保护
      setTimeout(() => {
        clearInterval(checkInterval)
        resolve(cachedProfile || null)
      }, 5000)
    })
  }
  
  // 开始加载
  isLoading = true
  
  try {
    const response = await fetchFn()
    
    if (response.code === 1 && response.data) {
      cachedProfile = response.data
      lastFetchTime = Date.now()
      console.log('✅ 用户信息已缓存')
      return cachedProfile
    }
    
    return null
  } catch (error) {
    console.error('获取用户信息失败:', error)
    return cachedProfile // 失败时返回旧缓存
  } finally {
    isLoading = false
  }
}

/**
 * 清除用户信息缓存
 */
export function clearProfileCache() {
  cachedProfile = null
  lastFetchTime = 0
  console.log('🗑️ 用户信息缓存已清除')
}

/**
 * 强制刷新用户信息缓存
 * @param {Function} fetchFn - 获取用户信息的函数
 * @returns {Promise<Object>} 用户信息
 */
export async function refreshProfileCache(fetchFn) {
  clearProfileCache()
  return getCachedUserProfile(fetchFn)
}
