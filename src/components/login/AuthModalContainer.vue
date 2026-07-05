<template>
  <div v-if="visible" class="auth-modal-container">
    <!-- 登录组件 -->
    <LoginModal 
      v-if="currentModal === 'login'" 
      @close="closeModal"
      @show-register="showRegister"
      @show-reset="showReset"
    />
    
    <!-- 注册组件 -->
    <RegisterModal 
      v-if="currentModal === 'register'" 
      @close="closeModal"
      @show-login="showLogin"
    />
    
    <!-- 重置密码组件 -->
    <ResetPasswordModal 
      v-if="currentModal === 'reset'" 
      @close="closeModal"
      @show-login="showLogin"
    />
  </div>
</template>

<script setup>
import { ref } from 'vue'
import LoginModal from './Login.vue'
import RegisterModal from './Register.vue'
import ResetPasswordModal from './ResetPassword.vue'

// 控制模态框显示
const visible = ref(false)

// 当前显示的模态框类型：'login', 'register', 'reset'
const currentModal = ref('login')

// 显示登录模态框
const showLogin = () => {
  currentModal.value = 'login'
  visible.value = true
}

// 显示注册模态框
const showRegister = () => {
  currentModal.value = 'register'
  visible.value = true
}

// 显示重置密码模态框
const showReset = () => {
  currentModal.value = 'reset'
  visible.value = true
}

// 关闭模态框
const closeModal = () => {
  visible.value = false
}

// 暴露方法给父组件
defineExpose({
  showLogin,
  showRegister,
  showReset,
  closeModal
})
</script>

<style scoped>
.auth-modal-container {
  /* 容器本身不设置样式，由子组件控制 */
}
</style>
