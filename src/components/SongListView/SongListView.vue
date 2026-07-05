<template>
  <div class="song-list-container">
    <div class="section-header" v-if="showHeader">
      <h2>{{ title }}</h2>
    </div>
    
    <div class="song-list">
      <div 
        class="song-item" 
        v-for="song in songs" 
        :key="song.id"
        @dblclick="handlePlay(song)"
      >
        <div class="song-cover">
          <img v-if="song.cover" :src="song.cover" alt="歌曲封面" />
          <span v-else>🎵</span>
        </div>
        <div class="song-info">
          <div class="song-title">{{ song.title }}</div>
          <div class="song-artist">{{ song.artist }}</div>
        </div>
        <SongActions 
          :song="song"
          @collect="handleCollect"
          @comment="handleComment"
        />
        <div class="song-duration">{{ song.duration }}</div>
        <LikeButton 
          :song-id="song.id" 
          v-model="song.isLiked"
          @success="handleLikeSuccess"
        />
      </div>
    </div>

    <!-- 消息提示（独立于弹窗） -->
    <ToastMessage ref="toastRef" />

    <!-- 收藏到歌单弹窗 -->
    <AddPlaylist
      v-model="showCollectDialog" 
      :song="currentCollectSong"
      @success="handleCollectSuccess"
    />
  </div>
</template>

<script setup>
import { useRouter } from 'vue-router'
import { watch, ref } from 'vue'
import favoriteApi from '@/http/api/favorite.js'
import AddPlaylist from '../Playlist/AddPlaylist.vue'
import LikeButton from '../Button/LikeButton.vue'
import ToastMessage from '../Message/ToastMessage.vue'
import SongActions from '../Button/SongActions.vue'
import { playSong } from '@/utils/playSong.js'

const router = useRouter()

const props = defineProps({
  songs: {
    type: Array,
    default: () => []
  },
  title: {
    type: String,
    default: ''
  },
  showHeader: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['play'])

// Toast 提示组件引用
const toastRef = ref(null)

// 双击播放
const handlePlay = (song) => {
  console.log('🖱️ 双击播放:', song)
  playSong(song)
  emit('play', song)
}

// 点击评论按钮跳转到评论页面
const handleComment = (song) => {
  router.push({
    path: `/comment/${song.id}`,
    query: {
      songTitle: song.title,
      songArtist: song.artist,
      songCover: song.cover
    }
  })
}
const loadFavoriteStatus = async (songs) => {
  if (!songs || songs.length === 0) return
  try {
    // 使用 Promise.allSettled 并发请求所有歌曲的喜欢状态
    const requests = songs.map(song => favoriteApi.checkFavorite(song.id))
    const results = await Promise.allSettled(requests)
    
    results.forEach((result, index) => {
      if (result.status === 'fulfilled' && result.value) {
        const res = result.value
        // 后端返回 code: 1 表示成功，data 为 boolean
        if (res.code === 1 || res.code === 200 || res.success) {
          songs[index].isLiked = res.data === true
        }
      }
    })
    console.log('✅ 喜欢状态加载完成')
  } catch (error) {
    console.error('加载喜欢状态失败:', error)
  }
}

// 监听 songs 变化，自动加载喜欢状态
watch(() => props.songs, (newSongs) => {
  if (newSongs && newSongs.length > 0) {
    // 初始化 isLiked 字段
    newSongs.forEach(song => {
      if (song.isLiked === undefined) {
        song.isLiked = false
      }
    })
    loadFavoriteStatus(newSongs)
  }
}, { immediate: true, deep: true })

// 喜欢成功回调
const handleLikeSuccess = ({ songId, isLiked }) => {
  console.log(`歌曲 ${songId} 喜欢状态变更为:`, isLiked)
}

// 收藏弹窗相关
const showCollectDialog = ref(false)
const currentCollectSong = ref(null)

// 点击收藏按钮
const handleCollect = async (song) => {
  // 检查登录状态
  const token = localStorage.getItem('token')
  if (!token) {
    toastRef.value.show('请先登录', 'warning', 2000)
    return
  }
  
  currentCollectSong.value = song
  showCollectDialog.value = true
}

// 收藏成功回调
const handleCollectSuccess = ({ playlist, song }) => {
  console.log('✅ 歌曲已添加到歌单:', playlist.name, song.title)
}
</script>

<style scoped>
.song-list-container {
  width: 100%;
}

.section-header {
  margin-bottom: 20px;
}

.section-header h2 {
  font-size: 20px;
  color: #333;
  font-weight: bold;
}

.song-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.song-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.3s;
  background: linear-gradient(90deg, transparent 0%, rgba(102, 126, 234, 0.03) 100%);
  user-select: none;
}

.song-item:hover {
  background: linear-gradient(90deg, rgba(102, 126, 234, 0.05) 0%, rgba(102, 126, 234, 0.1) 100%);
  transform: translateX(4px);
}

.song-cover {
  width: 50px;
  height: 50px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
  box-shadow: 0 2px 8px rgba(102, 126, 234, 0.2);
  overflow: hidden;
  flex-shrink: 0;
}

.song-cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.song-info {
  flex: 1;
  min-width: 0;
}

.song-title {
  font-size: 14px;
  color: #333;
  margin-bottom: 4px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.song-artist {
  font-size: 12px;
  color: #999;
}

.song-duration {
  font-size: 12px;
  color: #999;
  flex-shrink: 0;
  margin-right: 16px;
}

</style>
