<template>
  <div class="artist-detail-page">
    <!-- 加载状态 -->
    <div v-if="isLoading" class="loading-state">
      <p>加载中...</p>
    </div>

    <!-- 内容区域 -->
    <template v-else-if="artistInfo">
      <!-- 歌手头部信息 -->
      <div class="artist-header">
        <div class="artist-avatar-wrapper">
          <img 
            :src="getArtistAvatarUrl(artistInfo.avatar)" 
            :alt="artistInfo.name"
            class="artist-avatar"
          />
        </div>
        <div class="artist-info-header">
          <h1 class="artist-name">{{ artistInfo.name }}</h1>
          <div class="artist-meta">
            <span class="meta-item">单曲：{{ songs.length }}</span>
          </div>
          <div class="artist-actions">
            <button class="action-btn collect-btn">
              <span></span>
              <span>收藏</span>
            </button>
            <button class="action-btn radio-btn">
              <span>📻</span>
              <span>电台</span>
            </button>
          </div>
        </div>
      </div>

      <!-- 歌曲列表区域 -->
      <div class="songs-section">
        <!-- 操作按钮 -->
        <div class="songs-actions">
          <button class="play-all-btn" @click="playAll">
            <span>▶</span>
            <span>播放全部</span>
          </button>
          <div class="action-buttons">
            <button class="secondary-btn">
              <span>＋</span>
              <span>添加到</span>
            </button>
            <button class="secondary-btn">
              <span>↓</span>
              <span>下载</span>
            </button>
          </div>
        </div>

        <!-- 歌曲列表 -->
        <div class="song-list" v-if="songs.length > 0">
          <div 
            v-for="(song, index) in songs" 
            :key="song.id"
            class="song-item"
            @dblclick="handlePlaySong(song)"
            @mouseenter="handleSongHover(song)"
            @mouseleave="handleSongLeave"
          >
            <div class="song-index">
              <span class="index-number">{{ String(index + 1).padStart(2, '0') }}</span>
            </div>
            <div class="song-cover">
              <img v-if="song.cover" :src="song.cover" :alt="song.name" />
              <span v-else></span>
            </div>
            <div class="song-info">
              <div class="song-title">{{ song.name }}</div>
            </div>
            <div class="song-actions-wrapper">
              <SongActions 
                :song="song" 
                :show-more="false"
                @collect="handleCollect"
                @comment="handleComment"
                @download="handleDownload"
              />
              <button 
                v-if="hoveredSongId === song.id"
                class="like-btn-inline" 
                @click.stop="handleToggleLike(song)"
                :class="{ 'liked': song.isLiked }"
              >
                <svg class="heart-icon" viewBox="0 0 24 24" :fill="song.isLiked ? '#ff4757' : 'none'" :stroke="song.isLiked ? '#ff4757' : 'currentColor'" stroke-width="2">
                  <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
                </svg>
              </button>
            </div>
            <div class="song-duration">{{ formatDuration(song.duration) }}</div>
          </div>
        </div>

        <!-- 空状态 -->
        <div v-else class="empty-state">
          <p>暂无歌曲</p>
        </div>
      </div>
    </template>

    <!-- 错误状态 -->
    <div v-else class="error-state">
      <p>加载失败</p>
    </div>
    
    <!-- 收藏到歌单弹窗 -->
    <AddPlaylist
      v-model="showCollectDialog" 
      :song="currentCollectSong"
    />
    
    <!-- 消息提示 -->
    <ToastMessage ref="toastRef" />
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import songApi from '@/http/api/song.js'
import favoriteApi from '@/http/api/favorite.js'
import playQueueApi from '@/http/api/playQueue.js'
import { getArtistAvatarUrl, processSongList } from '@/utils/imageHelper.js'
import { playSong } from '@/utils/playSong.js'
import SongActions from '@/components/Button/SongActions.vue'
import LikeButton from '@/components/Button/LikeButton.vue'
import AddPlaylist from '@/components/Playlist/AddPlaylist.vue'
import ToastMessage from '@/components/Message/ToastMessage.vue'

const route = useRoute()
const router = useRouter()
const artistInfo = ref(null)
const songs = ref([])
const isLoading = ref(false)

// 收藏弹窗相关
const showCollectDialog = ref(false)
const currentCollectSong = ref(null)
const toastRef = ref(null)

// 悬浮的歌曲ID
const hoveredSongId = ref(null)

// 格式化时长（秒转为分:秒格式）
const formatDuration = (seconds) => {
  if (!seconds) return '0:00'
  const min = Math.floor(seconds / 60)
  const sec = seconds % 60
  return `${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}`
}

// 鼠标悬浮歌曲，查询是否喜欢
const handleSongHover = async (song) => {
  hoveredSongId.value = song.id
  
  // 如果已经查询过，不再重复请求
  if (song.isLikedChecked) return
  
  const token = localStorage.getItem('token')
  if (!token) {
    song.isLiked = false
    song.isLikedChecked = true
    return
  }
  
  try {
    const response = await favoriteApi.checkFavorite(song.id)
    if (response.code === 200 || response.code === 1 || response.success) {
      song.isLiked = response.data === true
    } else {
      song.isLiked = false
    }
  } catch (error) {
    console.error('查询喜欢状态失败:', error)
    song.isLiked = false
  }
  song.isLikedChecked = true
}

// 鼠标离开歌曲
const handleSongLeave = () => {
  hoveredSongId.value = null
}

// 加载歌手歌曲
const loadArtistSongs = async () => {
  try {
    isLoading.value = true
    const artistId = route.params.id
    console.log('🎤 加载歌手歌曲，歌手ID:', artistId)
    
    // 优先使用路由query传递的歌手信息
    if (route.query.name) {
      artistInfo.value = {
        id: parseInt(artistId),
        name: route.query.name,
        avatar: route.query.avatar || ''
      }
      console.log(' 使用路由传递的歌手信息:', artistInfo.value)
    }
    
    const res = await songApi.getSongsByArtistId(artistId)
    console.log('🎵 歌手歌曲 API 响应:', res)
    
    if (res.code === 200 || res.code === 1 || res.success) {
      // 处理歌曲列表，添加完整的图片URL
      const rawSongs = res.data || []
      songs.value = processSongList(rawSongs)
      
      // 如果没有从路由获取到歌手信息，则从歌曲信息中获取
      if (!artistInfo.value && songs.value.length > 0) {
        const firstSong = songs.value[0]
        artistInfo.value = {
          id: parseInt(artistId),
          name: firstSong.artistName || '未知歌手',
          avatar: firstSong.artistAvatar || ''
        }
      }
      console.log('✅ 歌手歌曲加载成功，共', songs.value.length, '首')
      console.log(' 歌手信息:', artistInfo.value)
    } else {
      console.warn('⚠️ 歌手歌曲响应异常:', res)
      songs.value = []
    }
  } catch (error) {
    console.error('❌ 加载歌手歌曲失败:', error)
    songs.value = []
  } finally {
    isLoading.value = false
  }
}

// 播放单首歌曲
const handlePlaySong = (song) => {
  console.log('🎵 播放歌曲:', song)
  playSong(song)
}

// 播放全部 - 批量添加歌曲到播放队列并播放第一首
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
      playSong(songs.value[0])
    } else {
      console.error('添加到播放队列失败:', res)
      // 即使添加失败也继续播放
      playSong(songs.value[0])
    }
  } catch (error) {
    console.error('添加到播放队列失败:', error)
    // 即使添加失败也继续播放
    playSong(songs.value[0])
  }
}

// 收藏歌曲 - 弹出收藏弹窗
const handleCollect = (song) => {
  console.log('收藏歌曲:', song)
  currentCollectSong.value = song
  showCollectDialog.value = true
}

// 评论 - 跳转到评论页面并传递歌曲信息
const handleComment = (song) => {
  console.log('查看评论:', song)
  // 跳转到歌曲评论页面，通过query传递歌曲信息
  router.push({ 
    name: 'Comment', 
    params: { songId: song.id },
    query: {
      songTitle: song.name,
      songArtist: song.artistName || '',
      songCover: song.cover || ''
    }
  })
}

// 下载（空按钮）
const handleDownload = (song) => {
  console.log('下载歌曲:', song)
  // 空功能
}

// 切换喜欢状态
const handleToggleLike = async (song) => {
  console.log('切换喜欢状态:', song)
  
  const token = localStorage.getItem('token')
  if (!token) {
    console.warn('未登录，无法切换喜欢状态')
    return
  }
  
  try {
    const res = await favoriteApi.toggleFavorite(song.id)
    if (res.code === 200 || res.code === 1 || res.success) {
      // 切换成功，更新本地状态
      song.isLiked = !song.isLiked
      console.log(' 喜欢状态已更新:', song.isLiked)
    } else {
      console.error('切换喜欢状态失败:', res)
    }
  } catch (error) {
    console.error('切换喜欢状态失败:', error)
  }
}

// 组件挂载时加载数据
onMounted(() => {
  console.log('🎤 ArtistDetail 组件已挂载')
  loadArtistSongs()
})
</script>

<style scoped>
.artist-detail-page {
  padding: 24px;
  background: linear-gradient(180deg, #fff 0%, #f8f9ff 100%);
  min-height: calc(100vh - 90px);
}

/* 加载状态 */
.loading-state,
.error-state {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 80px 20px;
  text-align: center;
  color: #999;
  font-size: 16px;
}

/* 歌手头部 */
.artist-header {
  display: flex;
  gap: 24px;
  align-items: flex-start;
  padding: 24px;
  background: #fff;
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
  margin-bottom: 24px;
}

.artist-avatar-wrapper {
  flex-shrink: 0;
}

.artist-avatar {
  width: 150px;
  height: 150px;
  border-radius: 50%;
  object-fit: cover;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.artist-info-header {
  flex: 1;
}

.artist-name {
  font-size: 32px;
  color: #333;
  margin: 0 0 12px 0;
  font-weight: bold;
}

.artist-meta {
  display: flex;
  gap: 16px;
  margin-bottom: 16px;
}

.meta-item {
  font-size: 14px;
  color: #666;
}

.artist-actions {
  display: flex;
  gap: 12px;
}

.action-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 20px;
  border: 1px solid #e0e0e0;
  border-radius: 20px;
  background: #fff;
  color: #666;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.3s;
}

.action-btn:hover {
  border-color: #667eea;
  color: #667eea;
}

/* 歌曲区域 */
.songs-section {
  background: #fff;
  border-radius: 12px;
  padding: 24px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
}

.songs-actions {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.play-all-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 24px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: #fff;
  border: none;
  border-radius: 24px;
  font-size: 15px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s;
}

.play-all-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
}

.action-buttons {
  display: flex;
  gap: 12px;
}

.secondary-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  border: 1px solid #e0e0e0;
  border-radius: 20px;
  background: #fff;
  color: #666;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.3s;
}

.secondary-btn:hover {
  border-color: #667eea;
  color: #667eea;
}

/* 歌曲列表 */
.song-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.song-item {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 12px 16px;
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

/* 鼠标悬停时显示操作按钮 */
.song-item:hover .song-actions-wrapper {
  opacity: 1;
}

.song-index {
  width: 40px;
  text-align: center;
  flex-shrink: 0;
}

.index-number {
  font-size: 14px;
  color: #999;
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
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.song-cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.song-info {
  flex: 1;
}

.song-title {
  font-size: 14px;
  color: #333;
  font-weight: 500;
}

.song-duration {
  font-size: 12px;
  color: #999;
  flex-shrink: 0;
  margin-left: auto;
}

.song-actions-wrapper {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
  opacity: 0;
  transition: opacity 0.3s;
}

.like-btn-inline {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border: none;
  background: none;
  cursor: pointer;
  color: #999;
  transition: all 0.3s;
  padding: 0;
}

.like-btn-inline:hover {
  color: #ff4757;
  transform: scale(1.1);
}

.like-btn-inline.liked {
  color: #ff4757;
}

.heart-icon {
  width: 20px;
  height: 20px;
}

/* 空状态 */
.empty-state {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 60px 20px;
  text-align: center;
  color: #999;
  font-size: 16px;
}
</style>
