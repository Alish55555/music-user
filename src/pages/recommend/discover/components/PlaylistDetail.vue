<template>
  <div class="playlist-detail">
    <div class="playlist-header" v-if="playlistInfo">
      <div class="cover-wrapper">
        <div class="cover-image">
          <img v-if="playlistInfo.cover" :src="playlistInfo.cover" alt="歌单封面" />
          <span v-else>🎶</span>
        </div>
      </div>
      <div class="info-wrapper">
        <h1 class="playlist-title">{{ playlistInfo.title }}</h1>
        <div class="playlist-meta">
          <span class="meta-item"> {{ playlistInfo.count }} 首歌曲</span>
        </div>
      </div>
    </div>

    <div class="song-list-section">
      <div v-if="songs.length > 0" class="song-list">
        <div 
          class="song-item" 
          v-for="song in songs" 
          :key="song.id"
          @dblclick="handlePlaySong(song)"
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
            :show-more="isMyPlaylist"
            :current-song="currentSong"
            @collect="handleCollect"
            @comment="handleComment"
            @more-click="showMoreMenu"
          >
            <template #more-menu>
              <div class="menu-item" @click="removeFromPlaylist(song)">
                <svg class="menu-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M3 6h18M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2M10 11v6M14 11v6"/>
                </svg>
                <span>从歌单中移除</span>
              </div>
            </template>
          </SongActions>
          <div class="song-duration">{{ song.duration }}</div>
          <LikeButton 
            :song-id="song.id" 
            v-model="song.isLiked"
            @success="handleLikeSuccess"
          />
        </div>
      </div>
      <div v-else class="empty-state">
        <span class="empty-icon">🎵</span>
        <p>该歌单暂无歌曲</p>
      </div>
    </div>

    <!-- 收藏到歌单弹窗 -->
    <AddPlaylist
      v-model="showCollectDialog" 
      :song="currentCollectSong"
      @success="handleCollectSuccess"
    />
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, watch, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import playlistApi from '@/http/api/playlist.js'
import playQueueApi from '@/http/api/playQueue.js'
import favoriteApi from '@/http/api/favorite.js'
import AddPlaylist from '@/components/Playlist/AddPlaylist.vue'
import LikeButton from '@/components/Button/LikeButton.vue'
import SongActions from '@/components/Button/SongActions.vue'
import ToastMessage from '@/components/Message/ToastMessage.vue'
import { playSong } from '@/utils/playSong.js'
import { getImageUrl, processSongList } from '@/utils/imageHelper.js'

const route = useRoute()
const router = useRouter()
const playlistInfo = ref(null)
const songs = ref([])
const currentSong = ref(null)

// 收藏弹窗相关
const showCollectDialog = ref(false)
const currentCollectSong = ref(null)
const toastRef = ref(null)

// 判断是否是我的歌单
const isMyPlaylist = computed(() => {
  return route.query.isMine === 'true'
})

// 加载歌单详情
const loadPlaylistDetail = async () => {
  try {
    const playlistId = route.params.id
    if (!playlistId) return
    
    console.log('🔄 开始加载歌单详情，ID:', playlistId)
    
    // 优先使用路由传递的歌单名称
    const playlistNameFromQuery = route.query.name
    
    const res = await playlistApi.getPlaylistDetail(playlistId)
    console.log('🎵 歌单详情 API 响应:', res)
    
    if (res.code === 200 || res.code === 1 || res.success) {
      const data = res.data
      console.log('🔍 原始数据:', data)
      
      // 适配后端返回的数据结构: { id, name, songs: [...] } 或直接数组
      let playlistData = {}
      let songsData = []
      
      if (data && Array.isArray(data)) {
        // 兼容旧接口直接返回数组的情况
        songsData = data
        playlistData = {
          id: playlistId,
          title: playlistNameFromQuery || '歌单',
          count: data.length,
          cover: getImageUrl(data[0]?.cover)
        }
      } else if (data && data.songs) {
        // 按照文档返回的对象结构
        playlistData = {
          id: data.id || playlistId,
          title: data.name || playlistNameFromQuery || '歌单',
          count: data.songs.length,
          cover: getImageUrl(data.cover)
        }
        songsData = data.songs
      } else if (data && data.id) {
        // 歌单信息对象，但无歌曲
        playlistData = {
          id: data.id,
          title: data.name || playlistNameFromQuery || '歌单',
          count: data.songCount || 0,
          cover: getImageUrl(data.cover)
        }
      }

      playlistInfo.value = playlistData
      
      // 处理歌曲列表
      const rawSongsData = songsData.map(song => ({
        id: song.id,
        title: song.name,
        artist: song.artistName,
        album: song.categoryName || song.albumName,
        cover: song.cover,
        duration: formatDuration(song.duration),
        url: song.url,
        lrc: song.lrc,
        isLiked: false
      }))
      songs.value = processSongList(rawSongsData)
      
      console.log('✅ 歌单详情加载成功:', playlistInfo.value)
      console.log('🎵 歌曲列表:', songs.value)
    } else {
      console.error('❌ 歌单详情加载失败:', res.message)
    }
  } catch (error) {
    console.error('加载歌单详情失败:', error)
  }
}

// 监听路由参数变化，实现切换歌单时自动刷新
watch(() => route.params.id, (newId) => {
  if (newId) {
    loadPlaylistDetail()
  }
})

// 格式化时长
const formatDuration = (duration) => {
  if (!duration) return '00:00'
  
  // 如果是秒数，转换为 mm:ss 格式
  const seconds = typeof duration === 'number' ? duration : parseInt(duration)
  const minutes = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

// 播放歌曲
const handlePlaySong = async (song) => {
  console.log('🖱️ 播放歌曲:', song)
  
  // 播放该歌曲
  playSong(song)
  
  // 将歌单的所有歌曲批量添加到播放队列
  await addPlaylistSongsToQueue()
}

// 将歌单的所有歌曲添加到播放队列
const addPlaylistSongsToQueue = async () => {
  // 检查登录状态
  const token = localStorage.getItem('token')
  if (!token) {
    console.log('未登录，跳过添加到播放队列')
    return
  }
  
  try {
    // 提取所有歌曲的ID
    const songIds = songs.value.map(song => song.id).filter(id => id)
    
    if (songIds.length === 0) {
      console.log('没有可添加的歌曲')
      return
    }
    
    // 调用API批量添加到播放队列
    const res = await playQueueApi.addSongsToQueue(songIds)
    if (res.code === 200 || res.code === 1 || res.success) {
      console.log('✅ 已将', songIds.length, '首歌曲添加到播放队列')
      
      // 显示提示气泡
      if (window.showAddedTooltipMessage) {
        window.showAddedTooltipMessage()
      }
    } else {
      console.error('添加到播放队列失败:', res)
    }
  } catch (error) {
    console.error('添加到播放队列失败:', error)
  }
}

// 显示更多菜单
const showMoreMenu = (song) => {
  if (currentSong.value?.id === song.id) {
    currentSong.value = null
  } else {
    currentSong.value = song
  }
}

// 点击其他地方关闭菜单
const closeMenu = (e) => {
  if (!e.target.closest('.more-wrapper')) {
    currentSong.value = null
  }
}

// 从歌单移除歌曲
const removeFromPlaylist = async (song) => {
  if (!playlistInfo.value?.id) return
  
  try {
    const res = await playlistApi.removeSongFromPlaylist(playlistInfo.value.id, song.id)
    if (res.code === 200 || res.code === 1 || res.success) {
      // 从列表中移除
      songs.value = songs.value.filter(s => s.id !== song.id)
      // 更新计数
      if (playlistInfo.value.count > 0) {
        playlistInfo.value.count--
      }
      currentSong.value = null
      console.log('✅ 已从歌单移除:', song.title)
    }
  } catch (error) {
    console.error('移除歌曲失败:', error)
    alert('移除失败，请重试')
  }
}

// 收藏歌曲
const handleCollect = (song) => {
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
  console.log('✅ 歌曲已添加到歌单:', playlist.name, song?.title || '未知歌曲')
}

// 喜欢成功回调
const handleLikeSuccess = ({ songId, isLiked }) => {
  console.log(`歌曲 ${songId} 喜欢状态变更为:`, isLiked)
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

onMounted(() => {
  loadPlaylistDetail()
  document.addEventListener('click', closeMenu)
})

// 组件卸载时清理事件
onUnmounted(() => {
  document.removeEventListener('click', closeMenu)
})
</script>

<style scoped>
.playlist-detail {
  padding: 24px;
  background: rgba(255, 255, 255, 0.95);
  border-radius: 12px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.08);
  min-height: 500px;
}

.playlist-header {
  display: flex;
  gap: 24px;
  margin-bottom: 32px;
  padding-bottom: 24px;
  border-bottom: 1px solid rgba(0, 0, 0, 0.1);
}

.cover-wrapper {
  flex-shrink: 0;
}

.cover-image {
  width: 200px;
  height: 200px;
  background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 80px;
  box-shadow: 0 8px 24px rgba(240, 147, 251, 0.3);
  overflow: hidden;
}

.cover-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.info-wrapper {
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.playlist-title {
  font-size: 32px;
  color: #333;
  margin: 0 0 16px 0;
  font-weight: bold;
}

.playlist-meta {
  display: flex;
  gap: 16px;
  flex-wrap: wrap;
}

.meta-item {
  font-size: 14px;
  color: #666;
  background: rgba(102, 126, 234, 0.1);
  padding: 6px 12px;
  border-radius: 6px;
}

.song-list-section {
  margin-top: 24px;
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px 20px;
  color: #999;
}

.empty-icon {
  font-size: 64px;
  margin-bottom: 16px;
  opacity: 0.5;
}

.empty-state p {
  font-size: 16px;
  margin: 0;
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

/* 更多菜单 */
.menu-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 16px;
  cursor: pointer;
  color: #ff4757;
  font-size: 13px;
  transition: background-color 0.2s;
}

.menu-item:hover {
  background-color: rgba(255, 71, 87, 0.05);
}

.menu-icon {
  width: 16px;
  height: 16px;
  flex-shrink: 0;
}
</style>
