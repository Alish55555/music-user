<template>
  <div class="song-recommend">
    <div class="section-header">
      <h2>{{ title }}</h2>
      <span class="more" @click="viewMore">查看更多 ›</span>
    </div>
    
    <div class="song-list">
      <div 
        class="song-item" 
        v-for="(song, index) in displaySongs" 
        :key="song.id || index"
        @dblclick="handleDblClick(song)"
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
          class="small"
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
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import songApi from '@/http/api/song.js'
import favoriteApi from '@/http/api/favorite.js'
import playQueueApi from '@/http/api/playQueue.js'
import AddPlaylist from '@/components/Playlist/AddPlaylist.vue'
import LikeButton from '@/components/Button/LikeButton.vue'
import ToastMessage from '@/components/Message/ToastMessage.vue'
import SongActions from '@/components/Button/SongActions.vue'
import { playSong } from '@/utils/playSong.js'
import { processSongList } from '@/utils/imageHelper.js'

const router = useRouter()

const props = defineProps({
  title: {
    type: String,
    default: '每日推荐'
  },
  songs: {
    type: Array,
    default: () => []
  }
})

const emit = defineEmits(['play', 'viewMore'])

// Toast 提示组件引用
const toastRef = ref(null)

// 所有歌曲数据
const allSongs = ref([])
// 是否显示全部歌曲
const showAll = ref(false)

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
  console.log('✅ 歌曲已添加到歌单:', playlist.name, song?.title || '未知歌曲')
}

// 加载热门歌曲
const loadTopSongs = async () => {
  try {
    const res = await songApi.getTop20Songs(1)
    // 后端返回 code: 1 表示成功
    if (res.code === 200 || res.code === 1 || res.success) {
      // 处理后端返回的数据结构，映射字段名
      const rawSongsData = (res.data || []).map(item => ({
        id: item.id,
        title: item.name || item.title,
        artist: item.artistName || item.artist,
        duration: formatDuration(item.duration),
        cover: item.cover,
        url: item.url,
        lrc: item.lrc,
        playCount: item.playCount,
        status: item.status,
        isLiked: false // 默认未喜欢
      }))
      
      // 使用工具函数批量处理图片URL
      const songsData = processSongList(rawSongsData)
      
      // 先批量检查喜欢状态，然后再赋值给 allSongs
      await loadFavoriteStatus(songsData)
      
      allSongs.value = songsData
    } else {
      // 如果接口调用失败，使用默认数据
      allSongs.value = props.songs
    }
  } catch (error) {
    console.error('加载热门歌曲失败:', error)
    allSongs.value = props.songs
  }
}

// 批量加载喜欢状态
const loadFavoriteStatus = async (songs) => {
  try {
    // 使用 Promise.all 并发请求所有歌曲的喜欢状态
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

// 格式化时长（秒转为分：秒格式）
const formatDuration = (seconds) => {
  if (!seconds) return '0:00'
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${mins}:${secs.toString().padStart(2, '0')}`
}

// 计算属性：控制显示前 10 首还是全部
const displaySongs = computed(() => {
  if (showAll.value) {
    return allSongs.value
  }
  return allSongs.value.slice(0, 10)
})

// 查看更多 - 跳转到全部歌曲页面
const viewMore = () => {
  router.push('/all-songs')
}

// 双击歌曲行播放
const handleDblClick = async (song) => {
  console.log('🖱️ 双击歌曲行:', song)
  
  // 先播放该歌曲
  playSong(song)
  
  // 将每日推荐的所有歌曲批量添加到播放队列
  await addAllRecommendSongsToQueue()
}

// 将每日推荐的所有歌曲添加到播放队列
const addAllRecommendSongsToQueue = async () => {
  // 检查登录状态
  const token = localStorage.getItem('token')
  if (!token) {
    console.log('未登录，跳过添加到播放队列')
    return
  }
  
  try {
    // 提取所有歌曲的ID
    const songIds = allSongs.value.map(song => song.id).filter(id => id)
    
    if (songIds.length === 0) {
      console.log('没有可添加的歌曲')
      return
    }
    
    // 调用API批量添加到播放队列
    const res = await playQueueApi.addSongsToQueue(songIds)
    if (res.code === 200 || res.code === 1 || res.success) {
      console.log('✅ 已将', songIds.length, '首歌曲添加到播放队列')
      // 调用播放器的提示方法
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

// 组件挂载时加载数据
onMounted(() => {
  if (allSongs.value.length === 0) {
    loadTopSongs()
  }
})

// 喜欢成功回调
const handleLikeSuccess = ({ songId, isLiked }) => {
  console.log(`歌曲 ${songId} 喜欢状态变更为:`, isLiked)
}
</script>

<style scoped>
.song-recommend {
  background: rgba(255, 255, 255, 0.95);
  border-radius: 12px;
  padding: 24px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.08);
  margin-bottom: 30px;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.section-header h2 {
  font-size: 20px;
  color: #333;
  margin: 0;
  font-weight: bold;
}

.more {
  font-size: 14px;
  color: #667eea;
  cursor: pointer;
  transition: all 0.3s;
}

.more:hover {
  color: #764ba2;
  transform: translateX(4px);
}

.song-list {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 12px;
}

.song-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 10px;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.3s;
  background: linear-gradient(90deg, transparent 0%, rgba(102, 126, 234, 0.03) 100%);
  user-select: none; /* 防止双击时选中文本 */
}

.song-item:hover {
  background: linear-gradient(90deg, rgba(102, 126, 234, 0.05) 0%, rgba(102, 126, 234, 0.1) 100%);
  transform: translateX(4px);
}

.song-cover {
  width: 45px;
  height: 45px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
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
  font-size: 13px;
  color: #333;
  margin-bottom: 2px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.song-artist {
  font-size: 11px;
  color: #999;
}

.song-duration {
  font-size: 11px;
  color: #999;
  flex-shrink: 0;
  margin-right: 12px;
}

</style>
