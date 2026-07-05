<template>
  <div class="player" :class="{ 'player-with-lyrics': showLyrics }">
    <div class="player-content">
      <!-- 左侧歌曲信息 -->
      <div class="song-info">
        <div class="cover" @click="openLyrics">
          <img v-if="currentSong.cover" :src="currentSong.cover" alt="歌曲封面" />
          <span v-else>🎵</span>
        </div>
        <div class="info">
          <div class="title">{{ currentSong.title || '' }}</div>
          <div class="artist">{{ currentSong.artist || '' }}</div>
        </div>
        <SongActions 
          v-show="currentSong.id" 
          :song="currentSong" 
          class="song-actions-inline" 
          @collect="handleCollect"
          @comment="handleComment"
          @download="handleDownload"
        />
      </div>
      
      <!-- 中间播放控制 -->
      <div class="controls">
        <div class="control-buttons">
          <!-- 左侧：喜欢按钮 -->
          <div class="left-actions">
            <LikeButton :song-id="currentSong.id" :model-value="isLiked" @change="handleLikeChange" />
          </div>
          <!-- 中间：播放控制按钮组 -->
          <div class="play-controls">
            <button class="control-btn" @click="prevSong">⏮</button>
            <button class="control-btn play-btn" @click="togglePlay">
              <svg class="play-icon" viewBox="0 0 24 24" fill="white">
                <polygon v-if="!isPlaying" points="8,5 20,12 8,19"/>
                <template v-else>
                  <rect x="7" y="5" width="3" height="14"/>
                  <rect x="14" y="5" width="3" height="14"/>
                </template>
              </svg>
            </button>
            <button class="control-btn" @click="nextSong">⏭</button>
          </div>
          <!-- 右侧：播放模式按钮 -->
          <div class="right-actions-mode">
            <button class="control-btn mode-btn" @click="togglePlayMode" :title="playModeText">
              <svg class="mode-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <!-- 顺序播放图标：平行双箭头（更大、间隔更宽、更长） -->
                <template v-if="playMode === 0">
                  <path d="M3 7h14l-4-4"/>
                  <path d="M3 17h14l-4-4"/>
                  <path d="M14 3v8"/>
                  <path d="M14 13v8"/>
                </template>
                <!-- 列表循环图标：循环箭头 -->
                <template v-else-if="playMode === 1">
                  <path d="M17 1l4 4-4 4"/>
                  <path d="M3 11V9a4 4 0 0 1 4-4h14"/>
                  <path d="M7 23l-4-4 4-4"/>
                  <path d="M21 13v2a4 4 0 0 1-4 4H3"/>
                </template>
                <!-- 单曲循环图标：循环箭头 + 数字1 -->
                <template v-else-if="playMode === 2">
                  <path d="M17 1l4 4-4 4"/>
                  <path d="M3 11V9a4 4 0 0 1 4-4h14"/>
                  <path d="M7 23l-4-4 4-4"/>
                  <path d="M21 13v2a4 4 0 0 1-4 4H3"/>
                  <text x="12" y="16" text-anchor="middle" font-size="8" fill="currentColor" stroke="none">1</text>
                </template>
                <!-- 随机播放图标：交叉箭头 -->
                <template v-else>
                  <path d="M16 3h5v5"/>
                  <path d="M8 3H3v5"/>
                  <path d="M12 22v-3"/>
                  <path d="M3 16h5v5"/>
                  <path d="M16 21h5v-5"/>
                  <path d="M8 8l8 8"/>
                  <path d="M16 8l-8 8"/>
                </template>
              </svg>
            </button>
          </div>
        </div>
        <div class="progress-container">
          <span class="time">{{ currentTime }}</span>
          <div 
            class="progress-bar" 
            @mousedown="handleProgressMouseDown"
            @click="handleProgressClick"
          >
            <div class="progress-current" :style="{ width: progress + '%' }"></div>
            <div class="progress-handle" :style="{ left: progress + '%' }"></div>
          </div>
          <span class="time">{{ formatDuration(currentSong.duration) }}</span>
        </div>
      </div>
      
      <!-- 歌词详情弹窗 -->
      <Lyrics
        v-if="showLyrics" 
        :song="currentSong"
        :current-time="currentTime"
        :progress="progress"
        @close="showLyrics = false"
        @seek="handleSeek"
      />
      
      <!-- 收藏到歌单弹窗 -->
      <AddPlaylist
        v-model="showCollectDialog" 
        :song="currentCollectSong"
        @success="handleCollectSuccess"
      />
      
      <!-- 播放队列弹窗 -->
      <PlayQueue
        v-model="showPlayQueue"
        :current-song-id="currentSong.id"
        @play-song="handlePlaySongFromQueue"
      />
      
      <!-- 右侧操作按钮 -->
      <div class="right-actions">
        <button class="action-btn" title="音量">
          <svg class="action-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/>
            <path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"/>
          </svg>
        </button>
        <div class="volume-control">
          <div 
            class="volume-slider" 
            @mousedown="handleVolumeMouseDown"
            @click="handleVolumeClick"
          >
            <div class="volume-track">
              <div class="volume-fill" :style="{ width: volume + '%' }"></div>
            </div>
            <div class="volume-thumb" :style="{ left: volume + '%' }">
              <div class="volume-tooltip">{{ volume }}%</div>
            </div>
          </div>
        </div>
        <div class="playlist-btn-wrapper">
          <button class="action-btn" title="播放列表" @click="showPlayQueue = true">
            <svg class="action-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="8" y1="6" x2="21" y2="6"/>
              <line x1="8" y1="12" x2="21" y2="12"/>
              <line x1="8" y1="18" x2="21" y2="18"/>
              <line x1="3" y1="6" x2="3.01" y2="6"/>
              <line x1="3" y1="12" x2="3.01" y2="12"/>
              <line x1="3" y1="18" x2="3.01" y2="18"/>
            </svg>
          </button>
          
          <!-- 添加到播放队列提示气泡 -->
          <transition name="tooltip-fade">
            <div v-show="showAddedTooltip" class="added-tooltip">
              已添加至播放列表
            </div>
          </transition>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import Lyrics from '@/components/Lyrics/Lyrics.vue'
import SongActions from '@/components/Button/SongActions.vue'
import LikeButton from '@/components/Button/LikeButton.vue'
import AddPlaylist from '@/components/Playlist/AddPlaylist.vue'
import PlayQueue from '@/components/PlayQueue/PlayQueue.vue'
import playRecordApi from '@/http/api/playRecord'
import playlistApi from '@/http/api/playlist'
import favoriteApi from '@/http/api/favorite'
import playQueueApi from '@/http/api/playQueue'
import { processSongData } from '@/utils/imageHelper'

const router = useRouter()

// 当前播放的歌曲
const currentSong = ref({
  title: '',
  artist: '',
  cover: '',
  url: '',
  duration: '0:00',
  id: null
})

// 播放状态
const isPlaying = ref(false)
const currentTime = ref('0:00')
const progress = ref(0)
const volume = ref(70)
const isLiked = ref(false)

// 播放模式：0=顺序播放，1=列表循环，2=单曲循环，3=随机播放
const playMode = ref(0)
const playModeTexts = ['顺序播放', '列表循环', '单曲循环', '随机播放']

// 歌词弹窗
const showLyrics = ref(false)

// 收藏弹窗相关
const showCollectDialog = ref(false)
const currentCollectSong = ref(null)

// 播放队列弹窗
const showPlayQueue = ref(false)

// 添加到播放队列提示
const showAddedTooltip = ref(false)
let tooltipTimer = null

// 显示添加提示
const showAddedTooltipMessage = () => {
  showAddedTooltip.value = true
  if (tooltipTimer) {
    clearTimeout(tooltipTimer)
  }
  tooltipTimer = setTimeout(() => {
    showAddedTooltip.value = false
  }, 2000)
}

// 音频对象
let audio = null
let progressTimer = null

// 打开歌词
const openLyrics = () => {
  if (currentSong.value.id) {
    showLyrics.value = true
  }
}

// 处理跳转
const handleSeek = (time) => {
  if (audio) {
    audio.currentTime = time
  }
}

// 监听播放事件
const handlePlaySong = (event) => {
  const song = event.detail
  
  currentSong.value = {
    title: song.title || song.name,
    artist: song.artist || song.artistName,
    cover: song.cover || '',
    url: song.url || '',
    duration: song.duration || '0:00',
    id: song.id || null,
    lrc: song.lrc || ''
  }
  
  // 更新喜欢状态：优先使用传入的 isLiked，如果没有则查询后端
  if (song.isLiked !== undefined) {
    isLiked.value = song.isLiked
  } else if (song.id) {
    loadSongLikeStatus(song.id)
  }
  
  // 开始播放
  playAudio(song.url)
}

// 播放音频
const playAudio = (url) => {
  if (!url) {
    return
  }
  
  // 如果已有音频对象，先停止
  if (audio) {
    audio.pause()
    audio = null
  }
  
  // 创建新的音频对象
  audio = new Audio(url)
  audio.volume = volume.value / 100
  
  // 监听音频事件
  audio.addEventListener('loadedmetadata', () => {
    // 音频已加载
  })
  
  audio.addEventListener('ended', async () => {
    isPlaying.value = false
    currentTime.value = '0:00'
    progress.value = 0
    if (progressTimer) {
      clearInterval(progressTimer)
      progressTimer = null
    }
    
    // 根据播放模式处理下一首
    await handleSongEnded()
  })
  
  audio.addEventListener('timeupdate', () => {
    currentTime.value = formatTime(audio.currentTime)
    if (audio.duration) {
      progress.value = (audio.currentTime / audio.duration) * 100
    }
    
    // 发送时间更新事件给歌词组件
    const event = new CustomEvent('timeUpdate', {
      detail: audio.currentTime,
      bubbles: true,
      cancelable: true
    })
    window.dispatchEvent(event)
  })
  
  audio.addEventListener('error', (e) => {
    console.error(' 音频播放失败:', e)
    isPlaying.value = false
  })
  
  // 开始播放
  audio.play().then(() => {
    console.log('开始播放')
    isPlaying.value = true
    currentTime.value = '0:00'
    progress.value = 0
    
    // 添加歌曲到最近播放记录
    if (currentSong.value.id) {
      addToRecentPlay(currentSong.value.id)
    }
    
    // 启动进度定时器
    if (progressTimer) {
      clearInterval(progressTimer)
    }
    progressTimer = setInterval(() => {
      if (audio && audio.currentTime) {
        currentTime.value = formatTime(audio.currentTime)
        if (audio.duration) {
          progress.value = (audio.currentTime / audio.duration) * 100
        }
      }
    }, 500)
  }).catch(err => {
    console.error(' 播放失败:', err)
    isPlaying.value = false
  })
}

// 添加歌曲到最近播放
const addToRecentPlay = async (songId) => {
  const token = localStorage.getItem('token')
  if (!token) {
    return
  }
  
  try {
    await playRecordApi.addPlayRecord(songId)
  } catch (error) {
    if (error.message !== '请先登录') {
      console.error(' 添加最近播放记录失败:', error)
    }
  }
}

// 加载歌曲的喜欢状态
const loadSongLikeStatus = async (songId) => {
  const token = localStorage.getItem('token')
  if (!token) {
    isLiked.value = false
    return
  }
  
  try {
    const res = await favoriteApi.checkFavorite(songId)
    if (res.code === 1 || res.code === 200 || res.success) {
      isLiked.value = res.data === true
    }
  } catch (error) {
    if (error.message !== '请先登录') {
      console.error(' 查询喜欢状态失败:', error)
    }
    isLiked.value = false
  }
}

// 格式化时间（秒转分钟）
const formatDuration = (duration) => {
  if (!duration) return '0:00'
  
  // 如果已经是字符串格式（包含冒号），直接返回
  if (typeof duration === 'string' && duration.includes(':')) {
    return duration
  }
  
  // 如果是数字（秒数），转换成分钟格式
  const secs = parseInt(duration)
  if (isNaN(secs)) return '0:00'
  
  const mins = Math.floor(secs / 60)
  const remainingSecs = secs % 60
  return `${mins}:${remainingSecs.toString().padStart(2, '0')}`
}

// 格式化时间（用于当前播放时间）
const formatTime = (seconds) => {
  if (!seconds || isNaN(seconds)) return '0:00'
  const mins = Math.floor(seconds / 60)
  const secs = Math.floor(seconds % 60)
  return `${mins}:${secs.toString().padStart(2, '0')}`
}

// 切换播放/暂停
const togglePlay = () => {
  if (!audio) {
    return
  }
  
  if (isPlaying.value) {
    audio.pause()
    isPlaying.value = false
    console.log('已暂停')
  } else {
    audio.play()
    isPlaying.value = true
  }
}

// 切换播放模式
const togglePlayMode = () => {
  playMode.value = (playMode.value + 1) % 4
}

const playModeText = computed(() => playModeTexts[playMode.value])

// 歌曲播放结束后的处理逻辑
const handleSongEnded = async () => {
  try {
    // 获取播放队列
    const res = await playQueueApi.getPlayQueue()
    if (res.code !== 0 && res.code !== 1 && res.code !== 200) {
      return
    }
    
    const queue = res.data || []
    if (queue.length === 0) {
      return
    }
    
    const currentIndex = queue.findIndex(song => song.id === currentSong.value.id)
    if (currentIndex === -1) {
      return
    }
    
    // 根据播放模式处理
    switch(playMode.value) {
      case 0: // 顺序播放
        // 如果不是最后一首，播放下一首
        if (currentIndex < queue.length - 1) {
          await playSongByIndex(queue, currentIndex + 1)
        }
        break
        
      case 1: // 列表循环
        // 播放下一首（循环）
        const nextIndex = (currentIndex + 1) % queue.length
        await playSongByIndex(queue, nextIndex)
        break
        
      case 2: // 单曲循环
        // 重新播放当前歌曲
        if (audio) {
          audio.currentTime = 0
          audio.play()
          isPlaying.value = true
        }
        break
        
      case 3: // 随机播放
        // 随机选择一首（避免重复当前歌曲）
        let randomIndex
        if (queue.length > 1) {
          do {
            randomIndex = Math.floor(Math.random() * queue.length)
          } while (randomIndex === currentIndex)
        } else {
          randomIndex = 0
        }
        await playSongByIndex(queue, randomIndex)
        break
    }
  } catch (error) {
    console.error(' 歌曲结束后处理失败:', error)
  }
}

// 根据索引播放歌曲
const playSongByIndex = async (queue, index) => {
  const songData = queue[index]
  const processedSong = processSongData(songData)
  
  const event = new CustomEvent('playSong', {
    detail: {
      id: processedSong.id,
      title: processedSong.name || processedSong.title,
      artist: processedSong.artistName || processedSong.artist,
      cover: processedSong.cover,
      url: processedSong.url,
      duration: processedSong.duration,
      lrc: processedSong.lrc
    },
    bubbles: true,
    cancelable: true
  })
  window.dispatchEvent(event)
}

// 上一首
const prevSong = async () => {
  console.log('切换到前一首')
  
  if (!currentSong.value.id) {
    return
  }
  
  try {
    // 获取播放队列
    const res = await playQueueApi.getPlayQueue()
    if (res.code === 0 || res.code === 1 || res.code === 200) {
      const queue = res.data || []
      if (queue.length === 0) {
        return
      }
      
      const currentIndex = queue.findIndex(song => song.id === currentSong.value.id)
      
      if (currentIndex === -1) {
        return
      }
      
      // 计算上一首的索引（循环）
      const prevIndex = currentIndex === 0 ? queue.length - 1 : currentIndex - 1
      const prevSongData = queue[prevIndex]
            
      // 处理 URL（拼接完整地址）
      const processedSong = processSongData(prevSongData)
            
      // 触发播放事件
      const songData = {
        id: processedSong.id,
        title: processedSong.name || processedSong.title,
        artist: processedSong.artistName || processedSong.artist,
        cover: processedSong.cover,
        url: processedSong.url,
        duration: processedSong.duration,
        lrc: processedSong.lrc
      }
      
      const event = new CustomEvent('playSong', {
        detail: songData,
        bubbles: true,
        cancelable: true
      })
      window.dispatchEvent(event)
    }
  } catch (error) {
    console.error(' 切换到前一首失败:', error)
  }
}

// 下一首
const nextSong = async () => {
  console.log('切换到下一首')
  
  if (!currentSong.value.id) {
    return
  }
  
  try {
    // 获取播放队列
    const res = await playQueueApi.getPlayQueue()
    if (res.code === 0 || res.code === 1 || res.code === 200) {
      const queue = res.data || []
      if (queue.length === 0) {
        return
      }
      
      const currentIndex = queue.findIndex(song => song.id === currentSong.value.id)
      
      if (currentIndex === -1) {
        return
      }
      
      // 计算下一首的索引（循环）
      const nextIndex = (currentIndex + 1) % queue.length
      const nextSongData = queue[nextIndex]
      
      // 处理 URL（拼接完整地址）
      const processedSong = processSongData(nextSongData)
      
      // 触发播放事件
      const songData = {
        id: processedSong.id,
        title: processedSong.name || processedSong.title,
        artist: processedSong.artistName || processedSong.artist,
        cover: processedSong.cover,
        url: processedSong.url,
        duration: processedSong.duration,
        lrc: processedSong.lrc
      }
      
      const event = new CustomEvent('playSong', {
        detail: songData,
        bubbles: true,
        cancelable: true
      })
      window.dispatchEvent(event)
    }
  } catch (error) {
    console.error('❌ 切换到下一首失败:', error)
  }
}

// 处理喜欢状态变化
const handleLikeChange = (data) => {
  isLiked.value = data.isLiked
}

// 处理进度条点击
const handleProgressClick = (e) => {
  if (!audio || !audio.duration) return
  const rect = e.currentTarget.getBoundingClientRect()
  const percent = (e.clientX - rect.left) / rect.width
  audio.currentTime = percent * audio.duration
}

// 进度条拖拽状态
let isDraggingProgress = false

// 处理进度条拖拽开始
const handleProgressMouseDown = (e) => {
  if (!audio || !audio.duration) return
  
  isDraggingProgress = true
  
  // 更新进度
  updateProgressFromEvent(e)
  
  // 监听鼠标移动和松开事件
  document.addEventListener('mousemove', handleProgressMouseMove)
  document.addEventListener('mouseup', handleProgressMouseUp)
  
  // 防止文本选中
  e.preventDefault()
}

// 处理进度条拖拽移动
const handleProgressMouseMove = (e) => {
  if (!isDraggingProgress) return
  updateProgressFromEvent(e)
}

// 处理进度条拖拽结束
const handleProgressMouseUp = () => {
  isDraggingProgress = false
  document.removeEventListener('mousemove', handleProgressMouseMove)
  document.removeEventListener('mouseup', handleProgressMouseUp)
}

// 从事件更新进度
const updateProgressFromEvent = (e) => {
  const progressBar = document.querySelector('.progress-bar')
  if (!progressBar || !audio || !audio.duration) return
  
  const rect = progressBar.getBoundingClientRect()
  const percent = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width))
  
  // 更新进度显示
  progress.value = percent * 100
  
  // 更新播放时间
  audio.currentTime = percent * audio.duration
  currentTime.value = formatTime(audio.currentTime)
}

// 处理音量条点击
const handleVolumeClick = (e) => {
  const rect = e.currentTarget.getBoundingClientRect()
  const percent = (e.clientX - rect.left) / rect.width
  volume.value = Math.max(0, Math.min(100, percent * 100))
  if (audio) {
    audio.volume = volume.value / 100
  }
}

// 音量拖拽状态
let isDraggingVolume = false

// 处理音量拖拽开始
const handleVolumeMouseDown = (e) => {
  isDraggingVolume = true
  
  // 更新音量
  updateVolumeFromEvent(e)
  
  // 监听鼠标移动和松开事件
  document.addEventListener('mousemove', handleVolumeMouseMove)
  document.addEventListener('mouseup', handleVolumeMouseUp)
  
  // 防止文本选中
  e.preventDefault()
}

// 处理音量拖拽移动
const handleVolumeMouseMove = (e) => {
  if (!isDraggingVolume) return
  updateVolumeFromEvent(e)
}

// 处理音量拖拽结束
const handleVolumeMouseUp = () => {
  isDraggingVolume = false
  document.removeEventListener('mousemove', handleVolumeMouseMove)
  document.removeEventListener('mouseup', handleVolumeMouseUp)
}

// 从事件更新音量
const updateVolumeFromEvent = (e) => {
  const slider = document.querySelector('.volume-slider')
  if (!slider) return
  
  const rect = slider.getBoundingClientRect()
  const percent = (e.clientX - rect.left) / rect.width
  volume.value = Math.max(0, Math.min(100, Math.round(percent * 100)))
  
  if (audio) {
    audio.volume = volume.value / 100
  }
}

// 收藏歌曲
const handleCollect = (song) => {
  // 检查登录状态
  const token = localStorage.getItem('token')
  if (!token) {
    alert('请先登录')
    return
  }
  
  currentCollectSong.value = song
  showCollectDialog.value = true
}

// 收藏成功回调
const handleCollectSuccess = ({ playlist, song }) => {
  // 收藏成功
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

// 下载歌曲（假下载，仅提示）
const handleDownload = (song) => {
  alert('该功能暂未开放，敬请期待！')
}

// 从播放队列播放歌曲
const handlePlaySongFromQueue = (song) => {
  const songData = {
    id: song.id,
    title: song.name,
    artist: song.artistName,
    cover: song.cover,
    url: song.url,
    duration: song.duration,
    lrc: song.lrc
  }
  
  // 触发播放事件
  const event = new CustomEvent('playSong', {
    detail: songData,
    bubbles: true,
    cancelable: true
  })
  window.dispatchEvent(event)
}

onMounted(() => {
  window.addEventListener('playSong', handlePlaySong)
  
  // 暴露显示提示的方法
  window.showAddedTooltipMessage = showAddedTooltipMessage
})

onUnmounted(() => {
  // 清理事件监听
  window.removeEventListener('playSong', handlePlaySong)
  window.showAddedTooltipMessage = null
  
  // 清理音频
  if (audio) {
    audio.pause()
    audio = null
  }
  
  // 清理定时器
  if (progressTimer) {
    clearInterval(progressTimer)
    progressTimer = null
  }
})
</script>

<style scoped>
.player {
  height: 90px;
  background-color: #fff;
  border-top: 1px solid #e0e0e0;
  padding: 0 20px;
  display: flex;
  align-items: center;
  width: 100%;
  flex-shrink: 0;
  transition: all 0.3s ease;
  position: relative;
}

/* 当歌词页面打开时，播放器背景与歌词页面背景一致 */
.player.player-with-lyrics {
  background: rgba(0, 0, 0, 0.85);
  border-top: 1px solid rgba(255, 255, 255, 0.1);
}

.player.player-with-lyrics .info .title,
.player.player-with-lyrics .info .artist,
.player.player-with-lyrics .time,
.player.player-with-lyrics .control-btn,
.player.player-with-lyrics .play-btn,
.player.player-with-lyrics .action-btn {
  color: rgba(255, 255, 255, 0.9);
}

.player.player-with-lyrics .progress-bar,
.player.player-with-lyrics .volume-bar {
  background-color: rgba(255, 255, 255, 0.2);
}

.player.player-with-lyrics .control-btn:hover,
.player.player-with-lyrics .action-btn:hover {
  background-color: rgba(255, 255, 255, 0.1);
}

.player-content {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  width: 100%;
}

/* 左侧歌曲信息 */
.song-info {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 300px;
}

.cover {
  width: 56px;
  height: 56px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
  box-shadow: 0 2px 8px rgba(102, 126, 234, 0.3);
  overflow: hidden;
  flex-shrink: 0;
  cursor: pointer;
  transition: all 0.3s;
}

.cover:hover {
  transform: scale(1.05);
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.5);
}

.cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.info .title {
  font-size: 14px;
  color: #333;
  font-weight: 500;
  margin-bottom: 4px;
}

.info .artist {
  font-size: 12px;
  color: #999;
}

.like-btn {
  background: none;
  border: none;
  cursor: pointer;
  font-size: 18px;
  padding: 4px;
  transition: all 0.3s;
}

.like-btn:hover {
  transform: scale(1.2);
}

/* 使用 :deep() 修改 SongActions 组件内部样式 */
.song-actions-inline {
  display: flex;
  gap: 8px;
  align-items: center;
  opacity: 1 !important;
}

.song-actions-inline :deep(.song-actions) {
  opacity: 1 !important;
}

.song-actions-inline :deep(.action-btn) {
  width: 32px;
  height: 32px;
  padding: 0;
  background: none !important;
  color: #666;
}

.song-actions-inline :deep(.action-btn:hover) {
  background-color: #f0f0f0 !important;
  color: #667eea;
}

.song-actions-inline :deep(.action-icon) {
  width: 20px;
  height: 20px;
}

/* 中间播放控制 */
.controls {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  max-width: none;
}

.control-buttons {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 100%;
  position: relative;
}

/* 左侧操作区域 */
.left-actions {
  display: flex;
  justify-content: center;
  align-items: center;
  margin-right: 16px;
  margin-top: 4px;
}

/* 播放控制按钮组，相对于整个播放器居中 */
.play-controls {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
  position: relative;
  left: 0;
}

/* 播放列表按钮包裹器 */
.playlist-btn-wrapper {
  position: relative;
  display: inline-flex;
  align-items: center;
}

/* 添加到播放队列提示气泡 */
.added-tooltip {
  position: absolute;
  bottom: 100%;
  left: 50%;
  transform: translateX(-50%);
  margin-bottom: 8px;
  background-color: #fff;
  color: #666;
  padding: 6px 12px;
  border-radius: 6px;
  font-size: 12px;
  white-space: nowrap;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
  z-index: 1000;
  pointer-events: none;
}

.added-tooltip::after {
  content: '';
  position: absolute;
  top: 100%;
  left: 50%;
  transform: translateX(-50%);
  border-left: 6px solid transparent;
  border-right: 6px solid transparent;
  border-top: 6px solid #fff;
}

/* 提示气泡过渡动画 */
.tooltip-fade-enter-active,
.tooltip-fade-leave-active {
  transition: all 0.3s ease;
}

.tooltip-fade-enter-from {
  opacity: 0;
  transform: translateX(-50%) translateY(5px);
}

.tooltip-fade-leave-to {
  opacity: 0;
  transform: translateX(-50%) translateY(-5px);
}

/* 右侧播放模式按钮区域 */
.right-actions-mode {
  display: flex;
  justify-content: center;
  align-items: center;
  margin-left: 16px;
  margin-top: 4px;
}

.control-btn {
  background: none;
  border: none;
  cursor: pointer;
  font-size: 20px;
  padding: 8px;
  border-radius: 50%;
  transition: all 0.3s;
  color: #666;
}

.control-btn:hover {
  background-color: #f0f0f0;
  transform: scale(1.1);
}

/* 播放模式按钮样式 */
.mode-btn {
  position: relative;
  font-size: 18px;
  padding: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.mode-btn:hover {
  background-color: rgba(102, 126, 234, 0.1);
  color: #667eea;
}

.mode-icon {
  width: 18px;
  height: 18px;
  display: inline-block;
  transition: all 0.3s;
}

.play-btn {
  width: 40px;
  height: 40px;
  background-color: #ff4757 !important;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  transition: all 0.3s;
}

.play-btn:hover {
  background-color: #ff6b81 !important;
  transform: scale(1.05);
}

.play-icon {
  width: 24px;
  height: 24px;
}

.mode-btn {
  font-size: 16px;
  background: none !important;
}

.progress-container {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  max-width: 600px;
}

.time {
  font-size: 11px;
  color: #999;
  min-width: 40px;
}

.progress-bar {
  flex: 1;
  height: 4px;
  background-color: #e0e0e0;
  border-radius: 2px;
  position: relative;
  cursor: pointer;
}

.progress-bar:hover {
  height: 6px;
}

.progress-current {
  width: 30%;
  height: 100%;
  background-color: #ff6b81;
  border-radius: 2px;
  position: relative;
}

.progress-handle {
  width: 12px;
  height: 12px;
  background-color: #ff6b81;
  border-radius: 50%;
  position: absolute;
  right: -6px;
  top: 50%;
  transform: translateY(-50%);
  opacity: 0;
  transition: opacity 0.3s;
}

.progress-bar:hover .progress-handle {
  opacity: 1;
}

/* 右侧操作按钮 */
.right-actions {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 280px;
  justify-content: flex-end;
}

/* 播放模式按钮样式 */
.mode-btn {
  font-size: 16px;
  background: none !important;
}

.action-btn {
  background: none;
  border: none;
  cursor: pointer;
  font-size: 18px;
  padding: 6px;
  border-radius: 4px;
  transition: all 0.3s;
  color: #666;
  display: flex;
  align-items: center;
  justify-content: center;
}

.action-icon {
  width: 20px;
  height: 20px;
}

.action-btn:hover {
  background-color: #f0f0f0;
  transform: scale(1.1);
}

.volume-control {
  display: flex;
  align-items: center;
  position: relative;
}

.volume-slider {
  width: 100px;
  height: 20px;
  display: flex;
  align-items: center;
  position: relative;
  cursor: pointer;
}

.volume-track {
  width: 100%;
  height: 4px;
  background-color: #e0e0e0;
  border-radius: 2px;
  position: relative;
}

.volume-fill {
  height: 100%;
  background-color: #ff4757;
  border-radius: 2px;
  transition: width 0.1s;
}

.volume-thumb {
  position: absolute;
  top: 50%;
  transform: translate(-50%, -50%);
  width: 12px;
  height: 12px;
  background-color: #fff;
  border: 2px solid #ff4757;
  border-radius: 50%;
  cursor: pointer;
  transition: all 0.2s;
  z-index: 2;
}

.volume-thumb:hover {
  transform: translate(-50%, -50%) scale(1.2);
}

.volume-tooltip {
  position: absolute;
  bottom: 100%;
  left: 50%;
  transform: translateX(-50%);
  background-color: rgba(0, 0, 0, 0.8);
  color: #fff;
  padding: 4px 8px;
  border-radius: 4px;
  font-size: 12px;
  white-space: nowrap;
  opacity: 0;
  transition: opacity 0.2s;
  pointer-events: none;
  margin-bottom: 8px;
}

.volume-thumb:hover .volume-tooltip {
  opacity: 1;
}
</style>
