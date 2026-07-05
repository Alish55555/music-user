<template>
  <div class="header">
    <div class="header-left">
      <div class="search-box">
        <input type="text" placeholder="搜索音乐、视频" />
        <button class="search-btn">🔍</button>
      </div>
    </div>
    
    <div class="header-right">
      <!-- 消息中心 -->
      <Message v-if="isLoggedIn" ref="messageCenterRef" />
      
      <div class="settings-wrapper" @click.stop>
        <button class="icon-btn" @click="toggleSettings">⚙️</button>
        <div v-if="showSettingsMenu && isLoggedIn" class="settings-dropdown">
          <button class="dropdown-item" @click="handleLogout">
            <span class="dropdown-icon">🚪</span>
            <span>退出账号</span>
          </button>
        </div>
      </div>
      <div v-if="isLoggedIn" class="user-info" @click="goToUserProfile">
        <div v-if="!userAvatar" class="avatar-small">
          <svg class="default-avatar-icon" viewBox="0 0 1024 1024" xmlns="http://www.w3.org/2000/svg">
            <path d="M512 512c106.039 0 192-85.961 192-192s-85.961-192-192-192-192 85.961-192 192 85.961 192 192 192zm0 85.333c-153.6 0-469.333 74.667-469.333 224v42.667h938.666v-42.667c0-149.333-315.733-224-469.333-224z" fill="#ffffff" />
          </svg>
        </div>
        <img v-if="userAvatar" :src="userAvatar" alt="头像" class="avatar-img" />
        <span class="username">{{ username }}</span>
      </div>
      <button v-else class="login-btn" @click="handleLogin">
        <span class="login-icon">👤</span>
        <span>登录</span>
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, inject } from 'vue'
import { useRouter } from 'vue-router'
import { getCurrentUserProfile } from '@/http/api/user'
import { getAvatarUrl } from '@/utils/imageHelper'
import Message from '@/components/Message/Message.vue'
import wsChat from '@/utils/websocket'
import { getCachedUserProfile, clearProfileCache } from '@/utils/userProfileCache'

const router = useRouter()
const showLoginModal = inject('showLoginModal', null)

// 用户登录状态
const isLoggedIn = ref(false)
const username = ref('')
const userAvatar = ref('')
const showSettingsMenu = ref(false)
const loginAccount = ref('') // 登录时的用户名

// 防止重复请求的标志
let isLoadingProfile = false

// 默认头像
const defaultAvatar = '/default-avatar.png'

// 检查登录状态
const checkLoginStatus = () => {
  const token = localStorage.getItem('token')
  const user = localStorage.getItem('username')
  if (token && user) {
    isLoggedIn.value = true
    loginAccount.value = user
    // 加载用户信息
    loadUserProfile()
    // 建立 WebSocket 连接
    wsChat.connect(token)
    console.log('✅ 页面加载，已建立 WebSocket 连接')
  } else {
    isLoggedIn.value = false
    username.value = ''
    userAvatar.value = ''
    loginAccount.value = ''
    
    // 如果未登录但localStorage中有残留的用户信息，清除它们
    if (localStorage.getItem('nickname') || localStorage.getItem('userAvatar')) {
      console.log(' 清除未登录状态下的残留用户信息')
      localStorage.removeItem('nickname')
      localStorage.removeItem('userAvatar')
    }
    
    // 清除用户信息缓存
    clearProfileCache()
  }
}

// 加载用户信息（带缓存）
const loadUserProfile = async () => {
  // 如果正在加载，跳过
  if (isLoadingProfile) {
    console.log('⏭️ 跳过重复的用户信息加载请求')
    return
  }
  
  isLoadingProfile = true
  
  try {
    console.log('开始加载用户信息...')
    // 使用缓存工具获取用户信息
    const data = await getCachedUserProfile(getCurrentUserProfile)
    
    if (!data) {
      console.warn('用户详细信息为空,使用登录账号名')
      username.value = loginAccount.value
      userAvatar.value = ''
      return
    }
    
    console.log('用户详细信息:', data)
    
    // 使用昵称,如果没有昵称则使用登录用户名
    username.value = data.nickname || loginAccount.value
    console.log('显示昵称:', username.value)
    
    // 处理头像路径,拼接完整的URL
    if (data.avatar) {
      userAvatar.value = getAvatarUrl(data.avatar)
    } else {
      userAvatar.value = ''
    }
    
    // 缓存到localStorage
    localStorage.setItem('userAvatar', userAvatar.value)
    localStorage.setItem('nickname', data.nickname || '')
  } catch (error) {
    console.error('加载用户信息失败:', error)
    // 失败时使用缓存数据或登录账号名
    const cachedAvatar = localStorage.getItem('userAvatar')
    const cachedNickname = localStorage.getItem('nickname')
    username.value = cachedNickname || loginAccount.value
    userAvatar.value = cachedAvatar || ''
  } finally {
    isLoadingProfile = false
  }
}

// 跳转到用户信息页面
const goToUserProfile = () => {
  router.push('/user/profile')
}

// 处理登录
const handleLogin = () => {
  if (showLoginModal) {
    showLoginModal()
  }
}

// 切换设置菜单
const toggleSettings = () => {
  showSettingsMenu.value = !showSettingsMenu.value
}

// 退出登录
const handleLogout = () => {
  if (confirm('确定要退出登录吗?')) {
    showSettingsMenu.value = false
    
    // 断开 WebSocket 连接
    wsChat.disconnect()
    console.log('🔌 退出登录，已断开 WebSocket 连接')
    
    // 清除所有登录相关的数据
    localStorage.removeItem('token')
    localStorage.removeItem('username')
    localStorage.removeItem('userAvatar')
    localStorage.removeItem('nickname')
    
    // 重置响应式状态
    isLoggedIn.value = false
    username.value = ''
    userAvatar.value = ''
    loginAccount.value = ''
    
    // 清除用户信息缓存
    clearProfileCache()
    
    // 刷新页面重新加载未登录状态下的数据
    router.go(0)
  }
}

// 监听存储变化 - 定义命名函数以便后续移除
const handleStorageChange = () => {
  checkLoginStatus()
}

window.addEventListener('storage', handleStorageChange)
window.addEventListener('login-status-changed', handleStorageChange)

// 监听用户信息更新事件
const handleUserProfileUpdated = () => {
  console.log('用户信息已更新,刷新Header...')
  loadUserProfile()
}

// 点击其他地方关闭菜单
const handleClickOutside = (e) => {
  showSettingsMenu.value = false
}

// 组件挂载时检查登录状态
onMounted(() => {
  checkLoginStatus()
  document.addEventListener('click', handleClickOutside)
  // 监听用户信息更新事件
  window.addEventListener('user-profile-updated', handleUserProfileUpdated)
})

// 组件卸载时移除事件监听
onUnmounted(() => {
  document.removeEventListener('click', handleClickOutside)
  window.removeEventListener('user-profile-updated', handleUserProfileUpdated)
  window.removeEventListener('storage', handleStorageChange)
  window.removeEventListener('login-status-changed', handleStorageChange)
})
</script>

<style scoped>
.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 30px;
  background: #ffffff;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
  width: 100%;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 20px;
}

.search-box {
  display: flex;
  align-items: center;
  background-color: #f5f5f5;
  border-radius: 24px;
  padding: 8px 16px;
  width: 400px;
  transition: all 0.3s;
}

.search-box:hover {
  background-color: #ebebeb;
}

.search-box input {
  flex: 1;
  border: none;
  background: transparent;
  outline: none;
  font-size: 14px;
  color: #333;
}

.search-box input::placeholder {
  color: #999;
}

.search-btn {
  background: none;
  border: none;
  cursor: pointer;
  font-size: 18px;
  padding: 4px 8px;
  transition: transform 0.3s;
}

.search-btn:hover {
  transform: scale(1.2);
}

.header-right {
  display: flex;
  align-items: center;
  gap: 12px;
}

.icon-btn {
  width: 40px;
  height: 40px;
  border: none;
  background-color: transparent;
  border-radius: 50%;
  cursor: pointer;
  font-size: 20px;
  transition: all 0.3s;
  color: #666;
  position: relative;
  z-index: 2;
}

.icon-btn:hover {
  background-color: rgba(0, 0, 0, 0.05);
}

/* 设置下拉菜单样式 */
.settings-wrapper {
  position: relative;
}

.settings-dropdown {
  position: absolute;
  top: calc(100% + 8px);
  right: 0;
  background-color: #ffffff;
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  min-width: 140px;
  z-index: 1000;
  overflow: hidden;
  animation: dropdownFadeIn 0.2s ease;
}

@keyframes dropdownFadeIn {
  from {
    opacity: 0;
    transform: translateY(-10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.dropdown-item {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 16px;
  border: none;
  background: none;
  cursor: pointer;
  font-size: 14px;
  color: #333;
  transition: all 0.2s;
  text-align: left;
}

.dropdown-item:hover {
  background-color: #f5f5f5;
  color: #ff4d4f;
}

.dropdown-icon {
  font-size: 16px;
}

/* 登录按钮样式 */
.login-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 20px;
  border: 1px solid #e0e0e0;
  background-color: #fff;
  border-radius: 20px;
  cursor: pointer;
  font-size: 14px;
  color: #333;
  font-weight: 500;
  transition: all 0.3s;
}

.login-btn:hover {
  border-color: #667eea;
  color: #667eea;
}

.login-icon {
  font-size: 16px;
}

/* 用户信息样式 */
.user-info {
  display: flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
  padding: 4px 8px;
  border-radius: 20px;
  transition: all 0.3s;
}

.user-info:hover {
  background-color: rgba(0, 0, 0, 0.05);
}

.avatar-small {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background-color: #c0c4cc;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

.default-avatar-icon {
  width: 20px;
  height: 20px;
}

.avatar-img {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  object-fit: cover;
}

.username {
  color: #333;
  font-size: 14px;
  font-weight: 500;
}
</style>
