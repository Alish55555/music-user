<template>
  <div class="recent-play-page">
    <div class="page-header">
      <div class="header-content">
        <div class="cover">🕐</div>
        <div class="info">
          <h1>最近播放</h1>
          <p>共 {{ songs.length }} 首歌曲</p>
        </div>
      </div>
      <div class="actions">
        <button class="play-btn" @click="handlePlayAll">▶️ 播放全部</button>
        <button class="action-btn" @click="handleClearAll" title="清空所有">🗑️</button>
      </div>
    </div>

    <div class="song-table">
      <div class="table-body">
        <div 
          class="song-row" 
          v-for="(song, index) in songs" 
          :key="song.id"
          @dblclick="handlePlay(song)"
          @mouseenter="hoveredSongId = song.id"
          @mouseleave="hoveredSongId = null"
        >
          <div class="col-title">
            <div class="song-cover">
              <img v-if="song.cover" :src="song.cover" alt="歌曲封面" />
              <span v-else>🎵</span>
            </div>
            <div class="song-info">
              <div class="song-name">{{ song.title }}</div>
              <div class="song-artist">{{ song.artist }}</div>
            </div>
          </div>
          <div class="col-actions">
            <SongActions 
              :song="song"
              :show-more="true"
              :current-song="currentMoreSongId === song.id ? { id: song.id } : null"
              @collect="handleCollect"
              @comment="handleComment"
              @more-click="handleMoreClick"
            >
              <template #more-menu>
                <div class="menu-item remove-item" @click="removeFromRecent(song)">
                  <svg class="menu-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <polyline points="3 6 5 6 21 6"/>
                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                    <line x1="10" y1="11" x2="10" y2="17"/>
                    <line x1="14" y1="11" x2="14" y2="17"/>
                  </svg>
                  <span>从列表中移除</span>
                </div>
              </template>
            </SongActions>
            <div class="song-duration">{{ formatDuration(song.duration) }}</div>
            <LikeButton 
              :song-id="song.id" 
              v-model="song.isLiked"
              @success="handleLikeSuccess"
            />
            <div class="play-time">{{ formatPlayTime(song.playTime) }}</div>
          </div>
        </div>
      </div>
      
      <!-- 空状态：只在已登录但没有播放记录时显示 -->
      <div v-if="songs.length === 0 && !loading && isLoggedIn" class="empty-state">
        <div class="empty-icon"></div>
        <p>暂无播放记录</p>
        <p class="empty-tip">快去听歌吧，你的播放记录将在这里显示~</p>
      </div>
    </div>

    <!-- Toast 提示 -->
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
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import playRecordApi from '@/http/api/playRecord'
import playQueueApi from '@/http/api/playQueue'
import favoriteApi from '@/http/api/favorite'
import LikeButton from '@/components/Button/LikeButton.vue'
import SongActions from '@/components/Button/SongActions.vue'
import ToastMessage from '@/components/Message/ToastMessage.vue'
import AddPlaylist from '@/components/Playlist/AddPlaylist.vue'
import { playSong } from '@/utils/playSong'
import { processSongData } from '@/utils/imageHelper'

const router = useRouter()
const toastRef = ref(null)
const songs = ref([])
const currentMoreSongId = ref(null)
const hoveredSongId = ref(null)
const loading = ref(false)

// 判断是否已登录
const isLoggedIn = ref(false)

// 格式化时长（秒转为分：秒格式）
const formatDuration = (seconds) => {
  if (!seconds) return '00:00'
  const min = Math.floor(seconds / 60)
  const sec = seconds % 60
  return `${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}`
}

// 格式化播放时间（只显示年月日）
const formatPlayTime = (playTime) => {
  if (!playTime) return '-'
  const date = new Date(playTime)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

// 收藏弹窗相关
const showCollectDialog = ref(false)
const currentCollectSong = ref(null)

// 加载最近播放记录
const loadRecentSongs = async () => {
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
    const res = await playRecordApi.getMyRecentSongs()
    if (res.code === 1 || res.code === 200 || res.success) {
      const songsData = (res.data || []).map(song => ({
        id: song.id,
        title: song.name || song.title,
        artist: song.artistName || song.artist,
        album: song.categoryName || song.album,
        duration: song.duration,
        cover: song.cover,
        url: song.url,
        lrc: song.lrc,
        ...processSongData(song),
        isLiked: false // 默认未喜欢
      }))
      
      songs.value = songsData
      
      // 批量加载喜欢状态
      await loadFavoriteStatus()
    }
  } catch (error) {
    // 未登录时拦截器已提示，这里静默处理
    if (error.message !== '请先登录') {
      console.error('加载最近播放记录失败:', error)
      toastRef.value?.show('加载最近播放记录失败', 'error', 2000)
    }
  } finally {
    loading.value = false
  }
}

// 批量加载喜欢状态
const loadFavoriteStatus = async () => {
  try {
    // 使用 Promise.all 并发请求所有歌曲的喜欢状态
    const requests = songs.value.map(song => favoriteApi.checkFavorite(song.id))
    const results = await Promise.allSettled(requests)
    
    results.forEach((result, index) => {
      if (result.status === 'fulfilled' && result.value) {
        const res = result.value
        // 后端返回 code: 1 表示成功，data 为 boolean
        if (res.code === 1 || res.code === 200 || res.success) {
          // 直接修改 songs.value 中的对象，确保响应式更新
          songs.value[index].isLiked = res.data === true
        }
      }
    })
    console.log('✅ 喜欢状态加载完成')
  } catch (error) {
    console.error('加载喜欢状态失败:', error)
  }
}

// 播放全部
const handlePlayAll = async () => {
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

// 双击播放
const handlePlay = (song) => {
  playSong(song, songs.value)
}

// 清空所有播放记录
const handleClearAll = async () => {
  if (songs.value.length === 0) {
    toastRef.value?.show('暂无播放记录', 'warning', 2000)
    return
  }
  
  if (!confirm('确定要清空所有播放记录吗？')) {
    return
  }
  
  try {
    const res = await playRecordApi.clearAllRecentSongs()
    if (res.code === 1 || res.code === 200 || res.success) {
      songs.value = []
      toastRef.value?.show('已清空所有播放记录', 'success', 2000)
    }
  } catch (error) {
    // 未登录时拦截器已提示，这里静默处理
    if (error.message !== '请先登录') {
      console.error('清空播放记录失败:', error)
      toastRef.value?.show('清空播放记录失败', 'error', 2000)
    }
  }
}

// 从最近播放中移除
const removeFromRecent = async (song) => {
  try {
    const res = await playRecordApi.deleteRecentSong(song.id)
    if (res.code === 1 || res.code === 200 || res.success) {
      // 从列表中移除该歌曲
      const index = songs.value.findIndex(s => s.id === song.id)
      if (index !== -1) {
        songs.value.splice(index, 1)
      }
      toastRef.value?.show(`已从最近播放中移除 ${song.title}`, 'success', 2000)
      // 关闭菜单
      currentMoreSongId.value = null
    }
  } catch (error) {
    // 未登录时拦截器已提示，这里静默处理
    if (error.message !== '请先登录') {
      console.error('移除播放记录失败:', error)
      toastRef.value?.show('移除播放记录失败', 'error', 2000)
    }
  }
}

// 切换更多菜单
const handleMoreClick = (song) => {
  if (currentMoreSongId.value === song.id) {
    currentMoreSongId.value = null
  } else {
    currentMoreSongId.value = song.id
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

// 喜欢成功回调
const handleLikeSuccess = ({ songId, isLiked }) => {
  console.log(`歌曲 ${songId} 喜欢状态变更为:`, isLiked)
}

// 收藏成功回调
const handleCollectSuccess = () => {
  console.log('收藏成功')
}

// 组件挂载时加载数据
onMounted(() => {
  loadRecentSongs()
})
</script>

<style scoped>
.recent-play-page {
  padding: 30px;
  background: linear-gradient(180deg, #fff 0%, #f0f8ff 100%);
  min-height: 100%;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 30px;
  padding: 30px;
  background: linear-gradient(135deg, #4a90e2 0%, #67a3f0 100%);
  border-radius: 12px;
  box-shadow: 0 4px 16px rgba(74, 144, 226, 0.3);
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
  width: 44px;
  height: 44px;
  background-color: #f5f5f5;
  border: none;
  border-radius: 50%;
  cursor: pointer;
  font-size: 18px;
  transition: all 0.3s;
}

.action-btn:hover {
  background-color: #e0e0e0;
  transform: scale(1.05);
}

.song-table {
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(10px);
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.08);
  border: 1px solid rgba(74, 144, 226, 0.1);
}

.table-header {
  display: flex;
  padding: 16px 20px;
  background-color: #f9f9f9;
  border-bottom: 1px solid #e0e0e0;
  font-size: 13px;
  color: #999;
}

.col-title {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 12px;
}

.song-info {
  flex: 1;
  min-width: 0;
}

.song-name {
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

.col-actions {
  width: 280px;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
}

.play-time {
  font-size: 12px;
  color: #999;
  flex-shrink: 0;
  min-width: 80px;
  text-align: center;
}

.table-body {
  display: flex;
  flex-direction: column;
}

.song-row {
  display: flex;
  padding: 14px 20px;
  align-items: center;
  cursor: pointer;
  transition: all 0.3s;
  border-bottom: 1px solid #f5f5f5;
  background: #fff;
}

.song-row:hover {
  background: linear-gradient(90deg, rgba(74, 144, 226, 0.05) 0%, rgba(74, 144, 226, 0.1) 100%);
  transform: translateX(4px);
}

/* 鼠标悬停时显示操作按钮 */
.song-row:hover .song-actions {
  opacity: 1;
}

.song-row:last-child {
  border-bottom: none;
}

/* 歌曲操作区域 */
.song-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.song-duration {
  font-size: 12px;
  color: #999;
  flex-shrink: 0;
  margin-right: 8px;
}

/* 更多按钮和菜单 - 使用 SongActions 组件自带的样式 */

.menu-item {
  padding: 12px 16px;
  font-size: 13px;
  color: #333;
  cursor: pointer;
  transition: all 0.3s;
  display: flex;
  align-items: center;
  gap: 8px;
}

.menu-item:hover {
  background-color: #f5f5f5;
  color: #667eea;
}

/* 移除项特殊样式 */
.menu-item.remove-item {
  color: #ff4757;
}

.menu-item.remove-item:hover {
  background-color: #fff5f5;
  color: #ff4757;
}

.menu-icon {
  width: 16px;
  height: 16px;
  flex-shrink: 0;
}

.song-cover {
  width: 50px;
  height: 50px;
  background-color: #f0f0f0;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  overflow: hidden;
  flex-shrink: 0;
}

.song-cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.col-artist,
.col-album {
  font-size: 13px;
  color: #666;
}

.col-duration {
  font-size: 13px;
  color: #999;
  text-align: right;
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
  width: 120px;
  height: 120px;
  margin-bottom: 24px;
  background: linear-gradient(135deg, #4a90e2 0%, #67a3f0 100%);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 48px;
  opacity: 0.3;
  position: relative;
}

.empty-icon::before {
  content: '🎵';
  font-size: 48px;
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
