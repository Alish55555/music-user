<template>
  <div class="song-actions">
    <!-- 下载按钮 -->
    <button class="action-btn" title="下载" @click.stop="handleDownload">
      <svg class="action-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>
      </svg>
    </button>
    
    <!-- 收藏按钮 -->
    <button class="action-btn" title="收藏" @click.stop="handleCollect">
      <svg class="action-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
      </svg>
    </button>
    
    <!-- 评论按钮 -->
    <button class="action-btn" title="评论" @click.stop="handleComment">
      <svg class="action-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
      </svg>
    </button>
    
    <!-- 更多按钮 -->
    <MoreButton 
      v-if="showMore" 
      :song="song"
      :model-value="currentSong?.id === song.id"
      @click="handleMoreClick"
    >
      <template #menu>
        <slot name="more-menu">
          <!-- 默认菜单项 -->
        </slot>
      </template>
    </MoreButton>

  </div>
</template>

<script setup>
import { ref } from 'vue'
import MoreButton from './MoreButton.vue'
import LikeButton from './LikeButton.vue'

const props = defineProps({
  // 歌曲对象
  song: {
    type: Object,
    required: true
  },
  // 是否显示更多按钮
  showMore: {
    type: Boolean,
    default: false
  },
  // 当前展开菜单的歌曲（用于关闭菜单）
  currentSong: {
    type: Object,
    default: null
  }
})

const emit = defineEmits(['download', 'collect', 'comment', 'more-click', 'like-success'])

// 喜欢成功回调
const handleLikeSuccess = ({ songId, isLiked }) => {
  emit('like-success', { songId, isLiked })
}

// 下载
const handleDownload = () => {
  emit('download', props.song)
}

// 收藏
const handleCollect = () => {
  emit('collect', props.song)
}

// 评论
const handleComment = () => {
  emit('comment', props.song)
}

// 更多
const handleMoreClick = ({ song, isOpen }) => {
  emit('more-click', song)
}
</script>

<style scoped>
.song-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  opacity: 0;
  transition: opacity 0.3s;
  flex-shrink: 0;
}

.song-item:hover .song-actions {
  opacity: 1;
}

.action-btn {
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

.action-btn:hover {
  background-color: rgba(102, 126, 234, 0.1);
  color: #667eea;
}

.action-icon {
  width: 18px;
  height: 18px;
}

/* 小尺寸变体（用于 SongRecommend 组件） */
.song-actions.small .action-btn {
  width: 24px;
  height: 24px;
}

.song-actions.small .action-icon {
  width: 15px;
  height: 15px;
}
</style>
