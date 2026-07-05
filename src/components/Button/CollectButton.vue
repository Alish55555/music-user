<template>
  <button class="collect-btn" :title="title" @click.stop="handleCollect">
    <svg class="collect-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
    </svg>
  </button>
</template>

<script setup>
import { ref } from 'vue'

const props = defineProps({
  // 歌曲对象
  song: {
    type: Object,
    required: true
  },
  // 按钮标题
  title: {
    type: String,
    default: '收藏'
  },
  // 提示消息引用（用于显示登录提示）
  toastRef: {
    type: Object,
    default: null
  }
})

const emit = defineEmits(['collect', 'click'])

// 点击收藏按钮
const handleCollect = async () => {
  // 检查登录状态
  const token = localStorage.getItem('token')
  if (!token) {
    // 显示登录提示
    if (props.toastRef && props.toastRef.value) {
      props.toastRef.value.show('请先登录', 'warning', 2000)
    } else {
      alert('请先登录')
    }
    return
  }
  
  emit('collect', props.song)
  emit('click', props.song)
}
</script>

<style scoped>
.collect-btn {
  width: 28px;
  height: 28px;
  border: none;
  background: none;
  cursor: pointer;
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.3s;
  color: #999;
  padding: 0;
}

.collect-btn:hover {
  background-color: rgba(102, 126, 234, 0.1);
  color: #667eea;
}

.collect-icon {
  width: 18px;
  height: 18px;
}

/* 小尺寸变体 */
.collect-btn.small {
  width: 24px;
  height: 24px;
}

.collect-btn.small .collect-icon {
  width: 15px;
  height: 15px;
}
</style>
