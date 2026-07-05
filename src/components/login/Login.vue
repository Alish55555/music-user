<template>
  <div class="modal-overlay" @click.self="closeModal">
    <div class="login-modal">
      <button class="close-btn" @click="closeModal">×</button>
      <h2 class="login-title">登录</h2>
      
      <!-- 登录方式切换 -->
      <div class="login-tabs">
        <div 
          :class="['tab', { active: loginType === 'password' }]"
          @click="loginType = 'password'"
        >
          密码登录
        </div>
        <div 
          :class="['tab', { active: loginType === 'code' }]"
          @click="loginType = 'code'"
        >
          验证码登录
        </div>
      </div>
      
      <!-- 密码登录表单 -->
      <div v-if="loginType === 'password'" class="login-form">
        <div class="form-item">
          <input 
            v-model="loginForm.username"
            type="text" 
            placeholder="请输入用户名"
            class="input-field"
          />
        </div>
        <div class="form-item">
          <input 
            v-model="loginForm.password"
            type="password" 
            placeholder="请输入密码"
            class="input-field"
            @keyup.enter="handleLogin"
          />
        </div>
        <div class="form-actions">
          <span class="forgot-password" @click="showResetModal">忘记密码？</span>
        </div>
        <button class="submit-btn" @click="handleLogin" :disabled="loading">
          {{ loading ? '登录中...' : '登录' }}
        </button>
      </div>
      
      <!-- 验证码登录表单 -->
      <div v-else class="login-form">
        <div class="form-item">
          <input 
            v-model="codeLoginForm.email"
            type="email" 
            placeholder="请输入邮箱"
            class="input-field"
          />
        </div>
        <div class="form-item code-input">
          <input 
            v-model="codeLoginForm.code"
            type="text" 
            placeholder="请输入验证码"
            class="input-field"
            maxlength="6"
          />
          <button 
            class="send-code-btn" 
            @click="sendCode"
            :disabled="sendingCode || countdown > 0"
          >
            {{ countdown > 0 ? `${countdown}s` : '发送验证码' }}
          </button>
        </div>
        <button class="submit-btn" @click="handleCodeLogin" :disabled="loading">
          {{ loading ? '登录中...' : '登录' }}
        </button>
      </div>
      
      <!-- 错误提示 -->
      <div v-if="errorMsg" class="error-msg">{{ errorMsg }}</div>
      
      <!-- 注册链接 -->
      <div class="register-link">
        还没有账号？<span class="register-btn" @click="showRegisterModal">立即注册</span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { loginByUsername, loginByCode, sendCode as sendCodeApi, getCurrentUserProfile } from '@/http/api/user.js'
import wsChat from '@/utils/websocket.js'

const router = useRouter()
const emit = defineEmits(['close', 'show-register', 'show-reset'])

// 关闭模态框
const closeModal = () => {
  emit('close')
}

// 显示注册模态框
const showRegisterModal = () => {
  emit('show-register')
}

// 显示重置密码模态框
const showResetModal = () => {
  emit('show-reset')
}

// 登录类型：'password' 或 'code'
const loginType = ref('password')

// 密码登录表单
const loginForm = reactive({
  username: '',
  password: ''
})

// 验证码登录表单
const codeLoginForm = reactive({
  email: '',
  code: ''
})

// 状态
const loading = ref(false)
const sendingCode = ref(false)
const countdown = ref(0)
const errorMsg = ref('')

// 倒计时定时器
let timer = null

// 发送验证码
const sendCode = async () => {
  if (!codeLoginForm.email) {
    errorMsg.value = '请输入邮箱'
    return
  }
  
  // 验证邮箱格式
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!emailRegex.test(codeLoginForm.email)) {
    errorMsg.value = '邮箱格式不正确'
    return
  }
  
  errorMsg.value = ''
  sendingCode.value = true
  
  try {
    const res = await sendCodeApi(codeLoginForm.email)
    console.log('发送验证码响应:', res)
    if (res.code === 1 || res.code === 200) {
      errorMsg.value = ''
      // 开始倒计时
      countdown.value = 60
      timer = setInterval(() => {
        countdown.value--
        if (countdown.value <= 0) {
          clearInterval(timer)
        }
      }, 1000)
      alert('验证码已发送，请注意查收')
    } else {
      errorMsg.value = res.msg || '发送失败'
    }
  } catch (error) {
    console.error('发送验证码失败:', error)
    errorMsg.value = '发送失败，请稍后重试'
  } finally {
    sendingCode.value = false
  }
}

// 获取并保存用户信息
const fetchAndSaveUserInfo = async (token) => {
  try {
    const res = await getCurrentUserProfile()
    console.log('获取用户信息响应:', res)
    
    if (res.code === 1 || res.code === 200) {
      const userInfo = res.data
      // 保存完整的用户信息到 localStorage
      // 注意：后端返回的字段是 userId，不是 id
      localStorage.setItem('userId', userInfo.userId || userInfo.id)
      localStorage.setItem('userInfo', JSON.stringify(userInfo))
      console.log('✅ 用户信息已保存:', userInfo)
      console.log('保存的 userId:', localStorage.getItem('userId'))
      return userInfo
    } else {
      console.error('获取用户信息失败:', res.msg)
      return null
    }
  } catch (error) {
    console.error('获取用户信息异常:', error)
    return null
  }
}

// 密码登录
const handleLogin = async () => {
  if (!loginForm.username || !loginForm.password) {
    errorMsg.value = '请输入用户名和密码'
    return
  }
  
  errorMsg.value = ''
  loading.value = true
  
  try {
    const res = await loginByUsername(loginForm.username, loginForm.password)
    console.log('登录响应:', res)
    
    if (res.code === 1 || res.code === 200) {
      // 保存 token
      const token = res.data
      localStorage.setItem('token', token)
      localStorage.setItem('username', loginForm.username)
      
      // 获取并保存用户信息
      await fetchAndSaveUserInfo(token)
      
      // 建立 WebSocket 连接
      wsChat.connect(token)
      console.log('✅ 登录成功，已建立 WebSocket 连接')
      
      // 先关闭模态框
      emit('close')
      
      // 触发登录状态更新事件，各组件自行更新数据
      window.dispatchEvent(new Event('login-status-changed'))
      
      // 刷新当前页面以重新加载所有数据
      setTimeout(() => {
        window.location.reload()
      }, 100)
    } else {
      errorMsg.value = res.msg || '登录失败'
    }
  } catch (error) {
    console.error('登录失败:', error)
    errorMsg.value = '登录失败，请稍后重试'
  } finally {
    loading.value = false
  }
}

// 验证码登录
const handleCodeLogin = async () => {
  if (!codeLoginForm.email || !codeLoginForm.code) {
    errorMsg.value = '请输入邮箱和验证码'
    return
  }
  
  errorMsg.value = ''
  loading.value = true
  
  try {
    const res = await loginByCode(codeLoginForm.email, codeLoginForm.code)
    console.log('验证码登录响应:', res)
    
    if (res.code === 1 || res.code === 200) {
      // 保存 token
      const token = res.data
      localStorage.setItem('token', token)
      localStorage.setItem('username', codeLoginForm.email)
      
      // 获取并保存用户信息
      await fetchAndSaveUserInfo(token)
      
      // 建立 WebSocket 连接
      wsChat.connect(token)
      console.log('✅ 验证码登录成功，已建立 WebSocket 连接')
      
      // 先关闭模态框
      emit('close')
      
      // 触发登录状态更新事件，各组件自行更新数据
      window.dispatchEvent(new Event('login-status-changed'))
      
      // 刷新当前页面以重新加载所有数据
      setTimeout(() => {
        window.location.reload()
      }, 100)
    } else {
      errorMsg.value = res.msg || '登录失败'
    }
  } catch (error) {
    console.error('验证码登录失败:', error)
    errorMsg.value = '登录失败，请稍后重试'
  } finally {
    loading.value = false
  }
}

// 跳转到注册页面 (保留以防直接使用路由)
const goToRegister = () => {
  router.push('/login/register')
}

// 跳转到找回密码页面 (保留以防直接使用路由)
const goToReset = () => {
  router.push('/login/reset')
}

// 组件卸载时清理定时器
onUnmounted(() => {
  if (timer) {
    clearInterval(timer)
  }
})
</script>

<style scoped>
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(0, 0, 0, 0.1);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 9999;
}

.login-modal {
  position: relative;
  width: 400px;
  background: #fff;
  border-radius: 12px;
  padding: 40px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2);
  animation: modalSlideIn 0.3s ease-out;
}

@keyframes modalSlideIn {
  from {
    opacity: 0;
    transform: translateY(-30px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.close-btn {
  position: absolute;
  top: 15px;
  right: 15px;
  width: 30px;
  height: 30px;
  border: none;
  background: transparent;
  font-size: 24px;
  color: #999;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  transition: all 0.3s;
}

.close-btn:hover {
  background-color: #f0f0f0;
  color: #333;
}

.login-title {
  text-align: center;
  font-size: 28px;
  color: #333;
  margin-bottom: 30px;
}

.login-tabs {
  display: flex;
  margin-bottom: 30px;
  border-bottom: 2px solid #f0f0f0;
}

.tab {
  flex: 1;
  text-align: center;
  padding: 12px;
  cursor: pointer;
  color: #666;
  font-size: 16px;
  transition: all 0.3s;
}

.tab.active {
  color: #667eea;
  border-bottom: 2px solid #667eea;
  font-weight: 500;
}

.login-form {
  margin-bottom: 20px;
}

.form-item {
  margin-bottom: 20px;
}

.input-field {
  width: 100%;
  padding: 12px 16px;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  font-size: 14px;
  transition: all 0.3s;
  box-sizing: border-box;
}

.input-field:focus {
  outline: none;
  border-color: #667eea;
  box-shadow: 0 0 0 2px rgba(102, 126, 234, 0.1);
}

.code-input {
  display: flex;
  gap: 10px;
}

.code-input .input-field {
  flex: 1;
}

.send-code-btn {
  padding: 12px 20px;
  background-color: #667eea;
  color: #fff;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-size: 14px;
  white-space: nowrap;
  transition: all 0.3s;
}

.send-code-btn:hover:not(:disabled) {
  background-color: #5568d3;
}

.send-code-btn:disabled {
  background-color: #ccc;
  cursor: not-allowed;
}

.form-actions {
  display: flex;
  justify-content: flex-end;
  margin-bottom: 20px;
}

.forgot-password {
  color: #667eea;
  cursor: pointer;
  font-size: 14px;
}

.forgot-password:hover {
  text-decoration: underline;
}

.submit-btn {
  width: 100%;
  padding: 14px;
  background-color: #667eea;
  color: #fff;
  border: none;
  border-radius: 8px;
  font-size: 16px;
  cursor: pointer;
  transition: all 0.3s;
}

.submit-btn:hover:not(:disabled) {
  background-color: #5568d3;
}

.submit-btn:disabled {
  background-color: #ccc;
  cursor: not-allowed;
}

.error-msg {
  color: #f56c6c;
  font-size: 14px;
  text-align: center;
  margin-bottom: 20px;
}

.register-link {
  text-align: center;
  color: #666;
  font-size: 14px;
}

.register-btn {
  color: #667eea;
  cursor: pointer;
  font-weight: 500;
}

.register-btn:hover {
  text-decoration: underline;
}
</style>
