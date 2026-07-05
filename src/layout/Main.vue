<template>
  <div class="main-layout">
    <!-- 左侧导航栏 -->
    <div class="sidebar-wrapper">
      <Sidebar ref="sidebarRef" />
    </div>
    
    <!-- 右侧主体内容 -->
    <div class="main-content">
      <!-- 顶部 Header -->
      <Header />
      
      <!-- 页面内容区域 -->
      <main class="content-area">
        <router-view />
      </main>
    </div>
    
    <!-- 底部播放器 - 固定在整个页面底部 -->
    <Player class="fixed-player" />
    
    <!-- 登录模态框容器 -->
    <AuthModalContainer ref="authModalRef" />
  </div>
</template>

<script setup>
import { ref, provide, watch, onUnmounted } from 'vue'
import Header from './Header.vue'
import Sidebar from './Sidebar.vue'
import Player from './Player.vue'
import AuthModalContainer from '@/components/login/AuthModalContainer.vue'
import { useRouter } from 'vue-router'

const router = useRouter()
const sidebarRef = ref(null)
const authModalRef = ref(null)

// 提供方法给子组件
provide('showLoginModal', () => {
  if (authModalRef.value) {
    authModalRef.value.showLogin()
  }
})

// 监听路由，如果访问登录相关页面，显示对应模态框
watch(
  () => router.currentRoute.value.path,
  (newPath) => {
    if (newPath === '/login') {
      if (authModalRef.value) {
        authModalRef.value.showLogin()
      }
    } else if (newPath === '/login/register') {
      if (authModalRef.value) {
        authModalRef.value.showRegister()
      }
    } else if (newPath === '/login/reset') {
      if (authModalRef.value) {
        authModalRef.value.showReset()
      }
    } else if (newPath === '/recommend') {
      // 如果跳转到推荐页面，检查登录状态并更新 Sidebar
      const token = localStorage.getItem('token')
      if (token && sidebarRef.value) {
        sidebarRef.value.checkLoginStatus()
      }
    }
  },
  { immediate: true }
)

// 监听登录成功事件，更新组件状态
const handleLoginSuccess = () => {
  const token = localStorage.getItem('token')
  if (token) {
    // 更新 Sidebar 登录状态
    if (sidebarRef.value) {
      sidebarRef.value.checkLoginStatus()
    }
    // 不需要刷新页面，各组件通过监听 login-status-changed 事件自行更新数据
  }
}

// 添加事件监听
window.addEventListener('login-status-changed', handleLoginSuccess)

// 组件卸载时移除事件监听
onUnmounted(() => {
  window.removeEventListener('login-status-changed', handleLoginSuccess)
})
</script>

<style scoped>
.main-layout {
  display: flex;
  height: 100vh;
  width: 100vw;
  margin: 0;
  padding: 0;
  background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
  overflow: hidden;
  /* 确保 flex 容器正确对齐 */
  align-items: stretch;
}

/* 左侧导航栏 - 固定宽度，高度减去播放器高度 */
.sidebar-wrapper {
  width: 220px;
  min-width: 220px;
  max-width: 220px;
  height: calc(100vh - 90px); /* 减去播放器高度 */
  flex-shrink: 0;
  margin: 0;
  padding: 0;
}

.main-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  min-width: 0;
  height: 100%;
  margin: 0;
  padding: 0;
}

.content-area {
  flex: 1;
  overflow-y: auto;
  background: linear-gradient(180deg, #ffffff 0%, #f8f9fa 100%);
  width: 100%;
  /* 底部预留播放器高度空间，防止内容被遮挡 */
  padding-bottom: 90px;
}

/* 固定底部播放器 */
.fixed-player {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  z-index: 1000;
  width: 100%;
}
</style>
