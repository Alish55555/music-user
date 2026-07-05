<template>
  <button 
    class="like-btn" 
    @click.stop="handleToggleLike" 
    :title="isLiked ? '取消喜欢' : '喜欢'"
    :class="{ 'liked': isLiked }"
  >
    <svg class="heart-icon" viewBox="0 0 24 24" :fill="isLiked ? '#ff4757' : 'none'" :stroke="isLiked ? '#ff4757' : 'currentColor'" stroke-width="2">
      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
    </svg>
  </button>
</template>

<script setup>
import { ref, watch } from 'vue'
import favoriteApi from '@/http/api/favorite.js'

const props = defineProps({
  // 歌曲ID（必填）
  songId: {
    type: [Number, String],
    required: true
  },
  // 初始喜欢状态
  modelValue: {
    type: Boolean,
    default: false
  },
  // 是否需要检查登录状态（默认需要）
  checkLogin: {
    type: Boolean,
    default: true
  },
  // 成功后的回调函数
  onSuccess: {
    type: Function,
    default: null
  },
  // 失败后的回调函数
  onError: {
    type: Function,
    default: null
  }
})

const emit = defineEmits(['update:modelValue', 'change', 'success', 'error'])

// 内部状态
const isLiked = ref(props.modelValue)

// 监听外部传入的值变化
watch(() => props.modelValue, (newVal) => {
  isLiked.value = newVal
})

// 切换喜欢状态
const handleToggleLike = async () => {
  // 检查登录状态
  if (props.checkLogin) {
    const token = localStorage.getItem('token')
    if (!token) {
      alert('请先登录')
      return
    }
  }
  
  try {
    const res = await favoriteApi.toggleFavorite(props.songId)
    if (res.code === 1 || res.code === 200 || res.success) {
      const newStatus = res.data === true
      isLiked.value = newStatus
      
      // 更新 v-model
      emit('update:modelValue', newStatus)
      
      // 触发 change 事件
      emit('change', { songId: props.songId, isLiked: newStatus })
      
      // 触发 success 事件
      emit('success', { songId: props.songId, isLiked: newStatus })
      
      // 调用自定义成功回调
      if (props.onSuccess) {
        props.onSuccess({ songId: props.songId, isLiked: newStatus })
      }
      
      console.log(newStatus ? '❤️ 已喜欢' : '💔 取消喜欢')
    }
  } catch (error) {
    console.error('切换喜欢状态失败:', error)
    
    // 失败时回退本地状态
    isLiked.value = !isLiked.value
    
    // 触发 error 事件
    emit('error', { songId: props.songId, error })
    
    // 调用自定义失败回调
    if (props.onError) {
      props.onError({ songId: props.songId, error })
    }
  }
}
</script>

<style scoped>
.like-btn {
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
  flex-shrink: 0;
}

.like-btn:hover {
  background-color: rgba(255, 71, 87, 0.1);
}

.like-btn.liked {
  color: #ff4757;
}

.heart-icon {
  width: 18px;
  height: 18px;
  transition: all 0.3s;
}

.like-btn:hover .heart-icon {
  transform: scale(1.2);
}

/* 小尺寸变体 */
.like-btn.small {
  width: 24px;
  height: 24px;
}

.like-btn.small .heart-icon {
  width: 16px;
  height: 16px;
}

/* 大尺寸变体 */
.like-btn.large {
  width: 36px;
  height: 36px;
}

.like-btn.large .heart-icon {
  width: 24px;
  height: 24px;
}
</style>
