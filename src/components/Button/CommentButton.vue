<template>
  <button class="comment-btn" :title="title" @click.stop="handleComment">
    <svg class="comment-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
    </svg>
  </button>
</template>

<script setup>
import { useRouter } from 'vue-router'

const router = useRouter()

const props = defineProps({
  // 歌曲对象
  song: {
    type: Object,
    required: true
  },
  // 按钮标题
  title: {
    type: String,
    default: '评论'
  }
})

const emit = defineEmits(['click'])

// 点击评论按钮跳转到评论页面
const handleComment = () => {
  console.log('💬 点击评论按钮:', props.song)
  
  // 跳转到评论页面
  router.push({
    path: `/comment/${props.song.id}`,
    query: {
      songTitle: props.song.title,
      songArtist: props.song.artist,
      songCover: props.song.cover
    }
  })
  
  emit('click', props.song)
}
</script>

<style scoped>
.comment-btn {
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

.comment-btn:hover {
  background-color: rgba(102, 126, 234, 0.1);
  color: #667eea;
}

.comment-icon {
  width: 18px;
  height: 18px;
}

/* 小尺寸变体 */
.comment-btn.small {
  width: 24px;
  height: 24px;
}

.comment-btn.small .comment-icon {
  width: 15px;
  height: 15px;
}
</style>
