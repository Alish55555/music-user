<template>
  <div class="sidebar">
    <!-- 品牌Logo区域 -->
    <div class="brand-section">
      <div class="brand-icon">
        <img src="/favicon.ico" alt="爱音乐" class="brand-logo" />
      </div>
      <div class="brand-name">爱音乐</div>
    </div>

    <!-- 推荐功能 -->
    <div class="menu-section">
      <div 
        :class="['menu-item', { active: isRecommendActive }]"
        @click="$router.push('/recommend')"
      >
        <span class="icon">⭐</span>
        <span>推荐</span>
      </div>
      <div class="menu-item">
        <span class="icon">📻</span>
        <span>电台</span>
      </div>
      <div class="menu-item">
        <span class="icon"></span>
        <span>视频</span>
      </div>
      <div class="menu-item">
        <span class="icon"></span>
        <span>HiFi 发烧音乐</span>
      </div>
    </div>

    <!-- 我的音乐 -->
    <div class="menu-section">
      <div class="section-title">我的音乐</div>
      <div 
        :class="['menu-item', { active: route.path === '/my-love' }]"
        @click="$router.push('/my-love')"
      >
        <span class="icon">❤️</span>
        <span>我的喜欢</span>
      </div>
      <div class="menu-item">
        <span class="icon">📻</span>
        <span>我的电台</span>
      </div>
      <div class="menu-item">
        <span class="icon">⬇️</span>
        <span>下载管理</span>
      </div>
      <div class="menu-item">
        <span class="icon">💿</span>
        <span>本地音乐</span>
      </div>
      <div class="menu-item">
        <span class="icon">☁️</span>
        <span>我的云盘</span>
      </div>
      <div 
        :class="['menu-item', { active: route.path === '/recent-play' }]"
        @click="$router.push('/recent-play')"
      >
        <span class="icon">🕐</span>
        <span>最近播放</span>
      </div>
    </div>

    <!-- 自建歌单 -->
    <MyPlaylist />
  </div>
</template>

<script setup>
import { computed, ref, onMounted, onUnmounted, inject } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MyPlaylist from '@/pages/MyPlaylist/MyPlaylist.vue'

const route = useRoute()
const router = useRouter()

// 获取父组件的模态框方法
const showLoginModal = inject('showLoginModal', null)

// 用户登录状态
const isLoggedIn = ref(false)
const username = ref('')

// 检查登录状态
const checkLoginStatus = () => {
  const token = localStorage.getItem('token')
  const user = localStorage.getItem('username')
  if (token && user) {
    isLoggedIn.value = true
    username.value = user
  } else {
    isLoggedIn.value = false
    username.value = ''
  }
}

// 处理用户点击
const handleUserClick = () => {
  if (!isLoggedIn.value) {
    // 未登录，显示登录弹窗
    if (showLoginModal) {
      showLoginModal()
    } else {
      // 如果 inject 失败，回退到路由跳转
      router.push('/login')
    }
  }
}

// 退出登录
const handleLogout = () => {
  if (confirm('确定要退出登录吗？')) {
    // 清除本地存储
    localStorage.removeItem('token')
    localStorage.removeItem('username')
    // 重置状态
    isLoggedIn.value = false
    username.value = ''
    // 刷新页面
    window.location.reload()
  }
}

// 定义命名函数以便后续移除
const handleStorageChange = () => {
  checkLoginStatus()
}

// 监听存储变化，实现多页面登录状态同步
window.addEventListener('storage', handleStorageChange)

// 监听登录状态变化事件
window.addEventListener('login-status-changed', handleStorageChange)

// 组件挂载时检查登录状态
onMounted(() => {
  checkLoginStatus()
})

// 组件卸载时移除事件监听
onUnmounted(() => {
  window.removeEventListener('storage', handleStorageChange)
  window.removeEventListener('login-status-changed', handleStorageChange)
})

// 判断是否是推荐相关页面
const isRecommendActive = computed(() => {
  return route.path === '/recommend'
})

// 暴露方法给父组件调用
defineExpose({
  checkLoginStatus
})
</script>

<style scoped>
.sidebar {
  width: 100%;
  height: 100%;
  background-color: #fff;
  border-right: 1px solid #e0e0e0;
  display: flex;
  flex-direction: column;
  overflow-y: auto;
  overflow-x: hidden;
  margin: 0;
  padding: 0;
}

/* 自定义滚动条样式 */
.sidebar::-webkit-scrollbar {
  width: 6px;
}

.sidebar::-webkit-scrollbar-thumb {
  background-color: rgba(0, 0, 0, 0.15);
  border-radius: 3px;
}

.sidebar::-webkit-scrollbar-thumb:hover {
  background-color: rgba(0, 0, 0, 0.25);
}

/* 品牌区域 */
.brand-section {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 20px;
  border-bottom: 1px solid #f0f0f0;
}

.brand-icon {
  width: 40px;
  height: 40px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.brand-logo {
  width: 32px;
  height: 32px;
  object-fit: contain;
}

.brand-name {
  font-size: 28px;
  font-weight: normal;
  color: #333;
  letter-spacing: 3px;
  font-family: 'ZCOOL KuaiLe', cursive;
}

/* 菜单分组 */
.menu-section {
  padding: 16px 0;
  border-bottom: 1px solid #f0f0f0;
}

.section-title {
  font-size: 13px;
  color: #999;
  padding: 8px 20px;
  font-weight: 500;
}

/* 菜单项 */
.menu-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 20px;
  cursor: pointer;
  color: #333;
  font-size: 14px;
  transition: all 0.2s;
}

.menu-item:hover {
  background-color: #f5f5f5;
}

.menu-item.active {
  background-color: #ffd700;
  color: #333;
  font-weight: 500;
}

.icon {
  width: 20px;
  text-align: center;
  font-size: 16px;
}
</style>
