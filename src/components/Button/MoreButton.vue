<template>
  <div class="more-wrapper">
    <button 
      class="more-btn" 
      @click.stop="handleClick" 
      title="更多"
    >
      <svg class="more-icon" viewBox="0 0 24 24" fill="currentColor">
        <circle cx="12" cy="12" r="2"/>
        <circle cx="19" cy="12" r="2"/>
        <circle cx="5" cy="12" r="2"/>
      </svg>
    </button>
    
    <!-- 更多菜单 -->
    <div v-if="isOpen" class="more-menu" @click.stop>
      <slot name="menu">
        <!-- 默认菜单项 -->
      </slot>
    </div>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'

const props = defineProps({
  // 是否打开菜单（外部控制）
  modelValue: {
    type: Boolean,
    default: false
  },
  // 歌曲对象（可选，用于传递给父组件）
  song: {
    type: Object,
    default: null
  }
})

const emit = defineEmits(['update:modelValue', 'click'])

// 内部状态
const isOpen = ref(props.modelValue)

// 监听外部传入的值变化
watch(() => props.modelValue, (newVal) => {
  isOpen.value = newVal
})

// 点击更多按钮
const handleClick = () => {
  isOpen.value = !isOpen.value
  emit('update:modelValue', isOpen.value)
  emit('click', { song: props.song, isOpen: isOpen.value })
}
</script>

<style scoped>
.more-wrapper {
  position: relative;
}

.more-btn {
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

.more-btn:hover {
  background-color: rgba(102, 126, 234, 0.1);
  color: #667eea;
}

.more-icon {
  width: 18px;
  height: 18px;
  transition: all 0.3s;
}

.more-btn:hover .more-icon {
  transform: scale(1.2);
}

/* 更多菜单 */
.more-menu {
  position: absolute;
  top: 100%;
  right: 0;
  margin-top: 4px;
  background: white;
  border-radius: 8px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.15);
  z-index: 100;
  overflow: hidden;
  min-width: 150px;
}

/* 小尺寸变体 */
.more-btn.small {
  width: 24px;
  height: 24px;
}

.more-btn.small .more-icon {
  width: 15px;
  height: 15px;
}

/* 大尺寸变体 */
.more-btn.large {
  width: 36px;
  height: 36px;
}

.more-btn.large .more-icon {
  width: 24px;
  height: 24px;
}
</style>
