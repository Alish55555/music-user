<template>
  <Teleport to="body">
    <transition name="toast-fade">
      <div 
        v-if="visible" 
        class="toast-message" 
        :class="currentType"
        :style="{ top: offset + 'px' }"
      >
        <span class="toast-icon">{{ currentIcon }}</span>
        <span class="toast-text">{{ currentMessage }}</span>
      </div>
    </transition>
  </Teleport>
</template>

<script setup>
import { ref, computed, watch } from 'vue'

const props = defineProps({
  // 显示的消息内容
  message: {
    type: String,
    default: ''
  },
  // 是否显示
  modelValue: {
    type: Boolean,
    default: false
  },
  // 消息类型：success, error, warning, info
  type: {
    type: String,
    default: 'info',
    validator: (value) => ['success', 'error', 'warning', 'info'].includes(value)
  },
  // 自动消失时间（毫秒），0 表示不自动消失
  duration: {
    type: Number,
    default: 2000
  },
  // 距离顶部的偏移量
  offset: {
    type: Number,
    default: 80
  }
})

const emit = defineEmits(['update:modelValue', 'close'])

// 内部状态
const visible = ref(false)
const currentMessage = ref('')
const currentType = ref('info')
const currentDuration = ref(2000)
let timer = null

// 根据类型显示不同的图标
const currentIcon = computed(() => {
  const icons = {
    success: '✓',
    error: '✕',
    warning: '⚠',
    info: 'ℹ'
  }
  return icons[currentType.value] || icons.info
})

// 监听外部 modelValue 变化（如果使用 v-model）
watch(() => props.modelValue, (newVal) => {
  visible.value = newVal
  if (newVal) {
    startTimer()
  } else {
    clearTimer()
  }
})

// 启动自动消失定时器
const startTimer = () => {
  clearTimer()
  if (currentDuration.value > 0) {
    timer = setTimeout(() => {
      close()
    }, currentDuration.value)
  }
}

// 清除定时器
const clearTimer = () => {
  if (timer) {
    clearTimeout(timer)
    timer = null
  }
}

// 关闭提示
const close = () => {
  visible.value = false
  currentMessage.value = ''
  emit('update:modelValue', false)
  emit('close')
  clearTimer()
}

// 暴露方法给父组件
defineExpose({
  show: (msg, type = 'info', duration = 2000) => {
    currentMessage.value = msg || ''
    currentType.value = type
    currentDuration.value = duration
    visible.value = true
    startTimer()
  },
  close
})
</script>

<style scoped>
.toast-message {
  position: fixed;
  left: 50%;
  transform: translateX(-50%);
  background: rgba(30, 30, 30, 0.9);
  color: white;
  padding: 12px 24px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  gap: 8px;
  z-index: 10000;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.2);
  backdrop-filter: blur(10px);
  font-size: 14px;
  max-width: 80%;
  white-space: nowrap;
  animation: slideDown 0.3s ease-out;
}

.toast-icon {
  font-size: 16px;
  font-weight: bold;
  flex-shrink: 0;
}

.toast-text {
  flex: 1;
}

/* 不同类型的样式 */
.toast-message.success {
  background: rgba(52, 168, 83, 0.9);
  border: 1px solid rgba(52, 168, 83, 1);
}

.toast-message.error {
  background: rgba(245, 87, 108, 0.9);
  border: 1px solid rgba(245, 87, 108, 1);
}

.toast-message.warning {
  background: rgba(255, 193, 7, 0.9);
  border: 1px solid rgba(255, 193, 7, 1);
  color: #333;
}

.toast-message.info {
  background: rgba(102, 126, 234, 0.9);
  border: 1px solid rgba(102, 126, 234, 1);
}

/* 淡入淡出动画 */
.toast-fade-enter-active {
  animation: slideDown 0.3s ease-out;
}

.toast-fade-leave-active {
  animation: slideUp 0.3s ease-in;
}

@keyframes slideDown {
  from {
    opacity: 0;
    transform: translateX(-50%) translateY(-20px);
  }
  to {
    opacity: 1;
    transform: translateX(-50%) translateY(0);
  }
}

@keyframes slideUp {
  from {
    opacity: 1;
    transform: translateX(-50%) translateY(0);
  }
  to {
    opacity: 0;
    transform: translateX(-50%) translateY(-20px);
  }
}

/* 响应式 */
@media (max-width: 768px) {
  .toast-message {
    max-width: 90%;
    padding: 10px 20px;
    font-size: 13px;
  }
}
</style>
