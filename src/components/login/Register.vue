<template>
  <div class="modal-overlay" @click.self="closeModal">
    <div class="register-modal">
      <button class="close-btn" @click="closeModal">×</button>
      <h2 class="register-title">注册账号</h2>
      
      <div class="register-form">
        <div class="form-item">
          <input 
            v-model="registerForm.username"
            type="text" 
            placeholder="请输入用户名"
            class="input-field"
          />
        </div>
        <div class="form-item">
          <input 
            v-model="registerForm.password"
            type="password" 
            placeholder="请输入密码"
            class="input-field"
          />
        </div>
        <div class="form-item">
          <input 
            v-model="registerForm.confirmPassword"
            type="password" 
            placeholder="请确认密码"
            class="input-field"
          />
        </div>
        
        <!-- 错误提示 -->
        <div v-if="errorMsg" class="error-msg">{{ errorMsg }}</div>
        
        <button class="submit-btn" @click="handleRegister" :disabled="loading">
          {{ loading ? '注册中...' : '注册' }}
        </button>
      </div>
      
      <!-- 登录链接 -->
      <div class="login-link">
        已有账号？<span class="login-btn" @click="showLoginModal">立即登录</span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { register } from '@/http/api/user.js'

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

// 注册表单
const registerForm = reactive({
  username: '',
  password: '',
  confirmPassword: ''
})

// 状态
const loading = ref(false)
const errorMsg = ref('')

// 注册
const handleRegister = async () => {
  // 验证输入
  if (!registerForm.username || !registerForm.password || !registerForm.confirmPassword) {
    errorMsg.value = '请填写所有字段'
    return
  }
  
  if (registerForm.password !== registerForm.confirmPassword) {
    errorMsg.value = '两次输入的密码不一致'
    return
  }
  
  if (registerForm.password.length < 6) {
    errorMsg.value = '密码长度不能少于 6 位'
    return
  }
  
  errorMsg.value = ''
  loading.value = true
  
  try {
    const res = await register(registerForm.username, registerForm.password)
    console.log('注册响应:', res)
    
    if (res.code === 1 || res.code === 200) {
      alert('注册成功，请登录')
      // 使用事件切换到登录弹窗，而不是路由跳转
      emit('show-login')
    } else {
      errorMsg.value = res.msg || '注册失败'
    }
  } catch (error) {
    console.error('注册失败:', error)
    errorMsg.value = '注册失败，请稍后重试'
  } finally {
    loading.value = false
  }
}

// 跳转到登录页面 (保留以防直接使用路由)
const goToLogin = () => {
  router.push('/login')
}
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

.register-modal {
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

.register-title {
  text-align: center;
  font-size: 28px;
  color: #333;
  margin-bottom: 30px;
}

.register-form {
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

.login-link {
  text-align: center;
  color: #666;
  font-size: 14px;
}

.login-btn {
  color: #667eea;
  cursor: pointer;
  font-weight: 500;
}

.login-btn:hover {
  text-decoration: underline;
}
</style>
