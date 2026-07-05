<template>
  <div class="my-love-page">
    <div class="page-header">
      <div class="header-content">
        <div class="cover">
          <img v-if="coverImage" :src="coverImage" alt="封面" />
          <span v-else>❤️</span>
        </div>
        <div class="info">
          <h1>我的喜欢</h1>
          <p>共 {{ songs.length }} 首歌曲</p>
        </div>
      </div>
      <div class="actions">
        <button class="play-btn" @click="playAll">▶️ 播放全部</button>
      </div>
    </div>

    <div class="song-list">
      <div 
        class="song-item" 
        v-for="(song) in songs" 
        :key="song.id"
        @dblclick="handlePlay(song)"
      >
        
        <div class="song-cover">
          <img v-if="song.cover" :src="song.cover" alt="封面" />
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
                
        <div class="song-duration">{{ formatDuration(song.duration) }}</div>
        <LikeButton 
          :song-id="song.id" 
          v-model="song.isLiked"
          @success="handleLikeSuccess"
        />
      </div>
      
      <!-- 空状态：只在已登录但没有歌曲时显示 -->
      <div v-if="songs.length === 0 && !loading && isLoggedIn" class="empty-state">
        <div class="empty-icon">💔</div>
        <p>还没有喜欢的歌曲</p>
        <p class="empty-tip">去发现页添加你喜欢的音乐吧~</p>
      </div>
    </div>
    
    <!-- 收藏到歌单弹窗 -->
    <AddPlaylist
      v-model="showCollectDialog" 
      :song="currentCollectSong"
      @success="handleCollectSuccess"
    />
    
    <!-- 消息提示 -->
    <ToastMessage ref="toastRef" />
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import favoriteApi from '@/http/api/favorite'
import playQueueApi from '@/http/api/playQueue'
import LikeButton from '@/components/Button/LikeButton.vue'
import SongActions from '@/components/Button/SongActions.vue'
import AddPlaylist from '@/components/Playlist/AddPlaylist.vue'
import ToastMessage from '@/components/Message/ToastMessage.vue'
import { playSong } from '@/utils/playSong'
import { getImageUrl, processSongData } from '@/utils/imageHelper'
import { useRouter } from 'vue-router'

const router = useRouter()
const songs = ref([])
const loading = ref(false)
const coverImage = ref('')

// 判断是否已登录
const isLoggedIn = ref(false)

// 收藏弹窗相关
const showCollectDialog = ref(false)
const currentCollectSong = ref(null)
const toastRef = ref(null)

// 加载喜欢的歌曲
const loadMyFavoriteSongs = async () => {
  // 检查登录状态
  const token = localStorage.getItem('token')
  isLoggedIn.value = !!token
  
  // 未登录时直接返回，不显示空状态提示
  if (!token) {
    loading.value = false
    return
  }
  
  loading.value = true
  try {
    // 调用新的 /user/favorite/my 接口
    const res = await favoriteApi.getMyFavorites()
    if (res.code === 1 || res.code === 200 || res.success) {
      const rawSongsData = (res.data || []).map(item => ({
        id: item.id,
        title: item.name || item.title,
        artist: item.artistName || item.artist || '未知歌手',
        album: item.albumName || item.categoryName || '',
        duration: item.duration,
        cover: item.cover,
        url: item.url,
        lrc: item.lrc,
        ...processSongData(item),
        isLiked: true // 在我的喜欢页面，所有歌曲都是已喜欢状态
      }))
      songs.value = rawSongsData
      
      // 设置封面为第一首歌的封面
      if (rawSongsData.length > 0 && rawSongsData[0].cover) {
        coverImage.value = rawSongsData[0].cover
      }
    }
  } catch (error) {
    // 未登录时拦截器已提示，这里静默处理
    if (error.message !== '请先登录') {
      console.error('加载喜欢的歌曲失败:', error)
    }
  } finally {
    loading.value = false
  }
}

// 格式化时长
const formatDuration = (seconds) => {
  if (!seconds) return '0:00'
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${mins}:${secs.toString().padStart(2, '0')}`
}

// 双击播放
const handlePlay = (song) => {
  playSong(song, songs.value)
}

// 播放全部
const playAll = async () => {
  if (songs.value.length === 0) {
    toastRef.value?.show('暂无歌曲可播放', 'warning', 2000)
    return
  }
  
  try {
    // 批量添加所有歌曲到播放队列
    const songIds = songs.value.map(song => song.id).filter(id => id)
    const res = await playQueueApi.addSongsToQueue(songIds)
    
    if (res.code === 200 || res.code === 1 || res.success) {
      console.log('✅ 已将', songIds.length, '首歌曲添加到播放队列')
      
      // 显示提示气泡
      if (window.showAddedTooltipMessage) {
        window.showAddedTooltipMessage()
      }
      
      // 播放第一首
      playSong(songs.value[0], songs.value)
    } else {
      console.error('添加到播放队列失败:', res)
      // 即使添加失败也继续播放
      playSong(songs.value[0], songs.value)
    }
  } catch (error) {
    console.error('添加到播放队列失败:', error)
    // 即使添加失败也继续播放
    playSong(songs.value[0], songs.value)
  }
}

// 喜欢成功回调
const handleLikeSuccess = ({ songId, isLiked }) => {
  if (!isLiked) {
    // 取消喜欢后从列表中移除
    songs.value = songs.value.filter(s => s.id !== songId)
    console.log('已从我的喜欢中移除')
  }
}

// 收藏歌曲
const handleCollect = (song) => {
  currentCollectSong.value = song
  showCollectDialog.value = true
}

// 评论歌曲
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

// 收藏成功回调
const handleCollectSuccess = () => {
  console.log('收藏成功')
}

onMounted(() => {
  loadMyFavoriteSongs()
})
</script>

<style scoped>
.my-love-page {
  padding: 30px;
  background: linear-gradient(180deg, #fff 0%, #fff5f5 100%);
  min-height: 100%;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 30px;
  padding: 30px;
  background: linear-gradient(135deg, #ff6b6b 0%, #ff8e8e 100%);
  border-radius: 12px;
  box-shadow: 0 4px 16px rgba(255, 107, 107, 0.3);
}

.header-content {
  display: flex;
  align-items: center;
  gap: 20px;
}

.cover {
  width: 120px;
  height: 120px;
  background: rgba(255, 255, 255, 0.2);
  backdrop-filter: blur(10px);
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 48px;
  box-shadow: 0 4px 12px rgba(255, 255, 255, 0.3);
  overflow: hidden;
}

.cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.info h1 {
  font-size: 32px;
  color: #fff;
  margin-bottom: 8px;
  font-weight: bold;
  text-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
}

.info p {
  font-size: 14px;
  color: rgba(255, 255, 255, 0.9);
}

.actions {
  display: flex;
  gap: 12px;
}

.play-btn {
  padding: 12px 32px;
  background-color: #1db954;
  color: #fff;
  border: none;
  border-radius: 24px;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.3s;
  font-weight: 500;
}

.play-btn:hover {
  background-color: #1ed760;
  transform: scale(1.05);
}

.action-btn {
  width: 32px;
  height: 32px;
  background: none;
  border: none;
  cursor: pointer;
  font-size: 16px;
  transition: all 0.3s;
  color: #666;
  display: flex;
  align-items: center;
  justify-content: center;
}

.action-btn:hover {
  background-color: rgba(102, 126, 234, 0.1);
  transform: scale(1.1);
}

.song-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.song-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.3s;
  background: #fff;
  user-select: none;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
}

.song-item:hover {
  background: linear-gradient(90deg, rgba(255, 107, 107, 0.05) 0%, rgba(255, 107, 107, 0.1) 100%);
  transform: translateX(4px);
  box-shadow: 0 4px 12px rgba(255, 107, 107, 0.15);
}

/* 鼠标悬停时显示操作按钮 */
.song-item:hover .song-actions {
  opacity: 1;
}



.song-cover {
  width: 48px;
  height: 48px;
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  overflow: hidden;
  flex-shrink: 0;
  background: linear-gradient(135deg, #ff6b6b 0%, #ff8e8e 100%);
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
  font-weight: 500;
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

/* 空状态样式 */
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 80px 20px;
  text-align: center;
}

.empty-icon {
  font-size: 64px;
  margin-bottom: 20px;
  opacity: 0.5;
}

.empty-state p {
  font-size: 16px;
  color: #999;
  margin: 8px 0;
}

.empty-tip {
  font-size: 14px;
  color: #ccc;
}
</style>
