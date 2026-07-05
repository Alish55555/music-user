<template>
  <div class="modal-overlay" @click.self="closeModal">
    <div class="reset-modal">
      <button class="close-btn" @click="closeModal">×</button>
      <h2 class="reset-title">找回密码</h2>
      
      <!-- 步骤指示 -->
      <div class="steps">
        <div :class="['step', { active: currentStep >= 1 }]">
          <div class="step-number">1</div>
          <div class="step-text">验证邮箱</div>
        </div>
        <div class="step-line"></div>
        <div :class="['step', { active: currentStep >= 2 }]">
          <div class="step-number">2</div>
          <div class="step-text">重置密码</div>
        </div>
      </div>
      
      <!-- 步骤 1: 输入邮箱和验证码 -->
      <div v-if="currentStep === 1" class="step-content">
        <div class="form-item">
          <input 
            v-model="resetForm.email"
            type="email" 
            placeholder="请输入绑定的邮箱"
            class="input-field"
          />
        </div>
        <div class="form-item code-input-group">
          <input 
            v-model="resetForm.code"
            type="text" 
            placeholder="请输入验证码"
            class="input-field code-input"
            maxlength="6"
          />
          <button 
            class="send-code-btn"
            @click="sendCode"
            :disabled="sendingCode || countdown > 0"
          >
            {{ countdown > 0 ? `${countdown}s 后重发` : '发送验证码' }}
          </button>
        </div>
        <button class="submit-btn" @click="verifyCode" :disabled="loading">
          {{ loading ? '验证中...' : '下一步' }}
        </button>
      </div>
      
      <!-- 步骤 2: 重置密码 -->
      <div v-if="currentStep === 2" class="step-content">
        <div class="form-item">
          <input 
            v-model="resetForm.newPassword"
            type="password" 
            placeholder="请输入新密码"
            class="input-field"
          />
        </div>
        <div class="form-item">
          <input 
            v-model="resetForm.confirmPassword"
            type="password" 
            placeholder="请确认新密码"
            class="input-field"
          />
        </div>
        <button class="submit-btn" @click="resetPassword" :disabled="loading">
          {{ loading ? '重置中...' : '重置密码' }}
        </button>
      </div>
      
      <!-- 错误提示 -->
      <div v-if="errorMsg" class="error-msg">{{ errorMsg }}</div>
      
      <!-- 返回登录 -->
      <div class="back-link">
        <span class="back-btn" @click="showLoginModal">返回登录</span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { sendCode as sendCodeApi, verifyCode as verifyCodeApi, resetPassword as resetPasswordApi } from '@/http/api/user.js'

const router = useRouter()
const emit = defineEmits(['close', 'show-login'])

// 关闭模态框
const closeModal = () => {
  emit('close')
}

// 显示登录模态框
const showLoginModal = () => {
  emit('show-login')
}

// 当前步骤
const currentStep = ref(1)

// 重置表单
const resetForm = reactive({
  email: '',
  code: '',
  newPassword: '',
  confirmPassword: '',
  token: ''
})

// 状态
const loading = ref(false)
const sendingCode = ref(false)
const errorMsg = ref('')
const countdown = ref(0)

// 倒计时定时器
let timer = null

// 步骤 1: 发送验证码并验证
const sendCode = async () => {
  if (!resetForm.email) {
    errorMsg.value = '请输入邮箱'
    return
  }
  
  // 验证邮箱格式
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!emailRegex.test(resetForm.email)) {
    errorMsg.value = '邮箱格式不正确'
    return
  }
  
  errorMsg.value = ''
  sendingCode.value = true
  
  try {
    const res = await sendCodeApi(resetForm.email)
    console.log('发送验证码响应:', res)
    // 后端返回 code: 1 表示成功
    if (res.code === 1 || res.code === 200) {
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

// 验证验证码并进入下一步
const verifyCode = async () => {
  if (!resetForm.email) {
    errorMsg.value = '请输入邮箱'
    return
  }
  
  if (!resetForm.code) {
    errorMsg.value = '请输入验证码'
    return
  }
  
  errorMsg.value = ''
  loading.value = true
  
  try {
    const res = await verifyCodeApi(resetForm.email, resetForm.code)
    console.log('验证验证码响应:', res)
    
    // 后端返回 code: 1 表示成功
    if (res.code === 1 || res.code === 200) {
      // 保存临时 token
      resetForm.token = res.data
      // 进入下一步
      currentStep.value = 2
    } else {
      errorMsg.value = res.msg || '验证码错误'
    }
  } catch (error) {
    console.error('验证验证码失败:', error)
    errorMsg.value = '验证失败，请稍后重试'
  } finally {
    loading.value = false
  }
}

// 步骤 3: 重置密码
const resetPassword = async () => {
  if (!resetForm.newPassword || !resetForm.confirmPassword) {
    errorMsg.value = '请填写密码'
    return
  }
  
  if (resetForm.newPassword !== resetForm.confirmPassword) {
    errorMsg.value = '两次输入的密码不一致'
    return
  }
  
  if (resetForm.newPassword.length < 6) {
    errorMsg.value = '密码长度不能少于 6 位'
    return
  }
  
  errorMsg.value = ''
  loading.value = true
  
  try {
    const res = await resetPasswordApi(resetForm.email, resetForm.token, resetForm.newPassword)
    console.log('重置密码响应:', res)
    
    // 后端返回 code: 1 表示成功
    if (res.code === 1 || res.code === 200) {
      alert('密码重置成功，请登录')
      // 使用事件切换到登录弹窗，而不是路由跳转
      emit('show-login')
    } else {
      errorMsg.value = res.msg || '重置失败'
    }
  } catch (error) {
    console.error('重置密码失败:', error)
    errorMsg.value = '重置失败，请稍后重试'
  } finally {
    loading.value = false
  }
}

// 返回登录页面 (保留以防直接使用路由)
const goToLogin = () => {
  router.push('/login')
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

.reset-modal {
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

.reset-title {
  text-align: center;
  font-size: 28px;
  color: #333;
  margin-bottom: 30px;
}

.steps {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 40px;
  padding: 0 10px;
}

.step {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}

.step-number {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background-color: #e0e0e0;
  color: #999;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 500;
  transition: all 0.3s;
}

.step.active .step-number {
  background-color: #667eea;
  color: #fff;
}

.step-text {
  font-size: 14px;
  color: #666;
}

.step.active .step-text {
  color: #667eea;
  font-weight: 500;
}

.step-line {
  width: 60px;
  height: 2px;
  background-color: #e0e0e0;
  margin: 0 10px;
}

.step-content {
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

.code-input-group {
  display: flex;
  gap: 10px;
}

.code-input-group .input-field {
  flex: 1;
}

.code-input-group .send-code-btn {
  padding: 12px 20px;
  background-color: #667eea;
  color: #fff;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-size: 14px;
  white-space: nowrap;
  transition: all 0.3s;
  min-width: 120px;
}

.code-input-group .send-code-btn:hover:not(:disabled) {
  background-color: #5568d3;
}

.code-input-group .send-code-btn:disabled {
  background-color: #ccc;
  cursor: not-allowed;
}

.error-msg {
  color: #f56c6c;
  font-size: 14px;
  text-align: center;
  margin-bottom: 20px;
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

.back-link {
  text-align: center;
  margin-top: 20px;
}

.back-btn {
  color: #667eea;
  cursor: pointer;
  font-size: 14px;
}

.back-btn:hover {
  text-decoration: underline;
}
</style>
