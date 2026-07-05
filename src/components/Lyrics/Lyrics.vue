<template>
  <div class="lyrics-modal" @click="closeLyrics">
    <div class="lyrics-overlay"></div>
    
    <div class="lyrics-container" @click.stop>
      <!-- 关闭按钮 -->
      <button class="close-btn" @click="closeLyrics">✕</button>
      
      <!-- 歌曲信息 -->
      <div class="song-header">
        <div class="song-cover">
          <img v-if="currentSong.cover" :src="currentSong.cover" alt="歌曲封面" />
          <span v-else>🎵</span>
        </div>
        <div class="song-details">
          <h2 class="song-title">{{ currentSong.title }}</h2>
          <p class="song-artist">{{ currentSong.artist }}</p>
        </div>
      </div>
      
      <!-- 歌词区域 -->
      <div class="lyrics-content">
        <div class="lyrics-wrapper" :style="{ transform: `translateY(${lyricsOffset}px)` }">
          <!-- 加载中 -->
          <div v-if="loading" class="loading">
            <span>🎵</span>
            <p>正在加载歌词...</p>
          </div>
          
          <!-- 无歌词 -->
          <div v-else-if="lyrics.length === 0" class="no-lyrics">
            <span>🎵</span>
            <p>暂无歌词</p>
          </div>
          
          <!-- 歌词列表 -->
          <div v-else class="lyrics-list">
            <div 
              v-for="(line, index) in lyrics" 
              :key="index"
              class="lyric-line"
              :class="{ active: index === currentIndex }"
              @click="seekTo(line.time)"
            >
              <p class="lyric-text">{{ line.text }}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { getBaseURL } from '@/http/request.js'

const props = defineProps({
  song: {
    type: Object,
    default: () => ({})
  },
  currentTime: {
    type: String,
    default: '0:00'
  },
  progress: {
    type: Number,
    default: 0
  }
})

const emit = defineEmits(['close', 'seek'])

const currentSong = ref(props.song)
const lyrics = ref([])
const currentIndex = ref(0)
const loading = ref(false)
const lyricsOffset = ref(0)

// 加载歌词后初始化偏移

// 加载歌词
const loadLyrics = async () => {
  if (!currentSong.value.lrc) {
    console.warn('⚠️ 歌词 URL 为空')
    lyrics.value = []
    return
  }
  
  loading.value = true
  
  try {
    // 检查是否已经是完整 URL
    let lrcUrl = currentSong.value.lrc
    if (!lrcUrl.startsWith('http://') && !lrcUrl.startsWith('https://')) {
      // 如果不是完整 URL，动态拼接后端地址
      const baseURL = getBaseURL()
      lrcUrl = `${baseURL}${lrcUrl}`
    }
    console.log('📝 歌词 URL:', lrcUrl)
    
    // 直接请求歌词文件
    const response = await fetch(lrcUrl)
    
    // 尝试使用 GBK 解码（中文歌词可能是 GBK 编码）
    const arrayBuffer = await response.arrayBuffer()
    let lrcText = ''
    
    // 尝试使用 TextDecoder 自动检测编码
    try {
      // 先尝试 UTF-8
      const decoder = new TextDecoder('utf-8')
      lrcText = decoder.decode(arrayBuffer)
      
      // 检测是否有乱码（如果有很多替换字符，可能是编码不对）
      if (lrcText.includes('') || lrcText.includes('ï')) {
        // 尝试 GBK 编码
        const gbkDecoder = new TextDecoder('gbk')
        lrcText = gbkDecoder.decode(arrayBuffer)
      }
    } catch (e) {
      // 如果解码失败，使用原始 text
      lrcText = await response.text()
    }
    
    console.log('📝 歌词内容:', lrcText)
    
    // 解析 LRC 格式歌词
    lyrics.value = parseLRC(lrcText)
    console.log('✅ 歌词加载成功:', lyrics.value.length, '行')
  } catch (error) {
    console.error('加载歌词失败:', error)
    lyrics.value = []
  } finally {
    loading.value = false
  }
}

// 解析 LRC 格式歌词
const parseLRC = (lrcText) => {
  if (!lrcText) return []
  
  const lines = []
  const lineRegex = /\[(\d{2}):(\d{2})\.(\d{2,3})\](.*)/g
  let match
  
  while ((match = lineRegex.exec(lrcText)) !== null) {
    const minutes = parseInt(match[1])
    const seconds = parseInt(match[2])
    const milliseconds = parseInt('0.' + match[3]) * 1000
    const time = minutes * 60 + seconds + milliseconds / 1000
    const text = match[4].trim()
    
    if (text) {
      lines.push({ time, text })
    }
  }
  
  return lines
}

// 根据时间跳转
const seekTo = (time) => {
  emit('seek', time)
}

// 更新当前歌词索引并自动滚动
const updateCurrentIndex = (time) => {
  for (let i = lyrics.value.length - 1; i >= 0; i--) {
    if (time >= lyrics.value[i].time) {
      currentIndex.value = i
      
      // 计算滚动偏移，让当前歌词保持在中间
      const lineHeight = 60 // 每行高度
      const containerCenter = 300 // 容器中心点
      lyricsOffset.value = -(i * lineHeight) + containerCenter - lineHeight / 2
      
      break
    }
  }
}

// 关闭歌词
const closeLyrics = () => {
  emit('close')
}

// 监听时间更新
const handleTimeUpdate = (event) => {
  const time = event.detail
  if (time && lyrics.value.length > 0) {
    updateCurrentIndex(time)
  }
}

onMounted(() => {
  console.log(' 歌词组件已挂载')
  loadLyrics()
  
  // 监听时间更新
  window.addEventListener('timeUpdate', handleTimeUpdate)
})

onUnmounted(() => {
  window.removeEventListener('timeUpdate', handleTimeUpdate)
})
</script>

<style scoped>
.lyrics-modal {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: calc(100% - 90px);
  z-index: 9999;
  display: flex;
  align-items: center;
  justify-content: center;
}

.lyrics-overlay {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(0, 0, 0, 0.85);
  backdrop-filter: blur(20px);
}

.lyrics-container {
  position: relative;
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  padding: 60px 40px 40px;
  z-index: 1;
}

.close-btn {
  position: absolute;
  top: 30px;
  right: 40px;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.2);
  border: none;
  color: #fff;
  font-size: 24px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.3s;
  z-index: 10;
}

.close-btn:hover {
  background: rgba(255, 255, 255, 0.3);
  transform: scale(1.1);
}

.song-header {
  display: flex;
  align-items: center;
  gap: 24px;
  margin-bottom: 40px;
}

.song-cover {
  width: 120px;
  height: 120px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 48px;
  box-shadow: 0 8px 24px rgba(102, 126, 234, 0.4);
  overflow: hidden;
  flex-shrink: 0;
}

.song-cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.song-details {
  text-align: left;
}

.song-title {
  font-size: 28px;
  color: #fff;
  margin: 0 0 8px 0;
  font-weight: bold;
}

.song-artist {
  font-size: 16px;
  color: rgba(255, 255, 255, 0.7);
  margin: 0;
}

.lyrics-content {
  flex: 1;
  width: 100%;
  max-width: 800px;
  overflow: hidden;
  position: relative;
  mask-image: linear-gradient(to bottom, 
    transparent 0%, 
    black 20%, 
    black 80%, 
    transparent 100%
  );
  -webkit-mask-image: -webkit-linear-gradient(to bottom, 
    transparent 0%, 
    black 20%, 
    black 80%, 
    transparent 100%
  );
}

.lyrics-wrapper {
  transition: transform 0.5s cubic-bezier(0.25, 0.46, 0.45, 0.94);
  will-change: transform;
}

.loading,
.no-lyrics {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 300px;
  color: rgba(255, 255, 255, 0.5);
}

.loading span,
.no-lyrics span {
  font-size: 64px;
  margin-bottom: 16px;
}

.loading p,
.no-lyrics p {
  font-size: 16px;
  margin: 0;
}

.lyrics-list {
  display: flex;
  flex-direction: column;
  gap: 24px;
  padding: 150px 0;
}

.lyric-line {
  cursor: pointer;
  transition: all 0.3s;
  text-align: center;
}

.lyric-line .lyric-text {
  font-size: 18px;
  color: rgba(255, 255, 255, 0.6);
  margin: 0;
  transition: all 0.3s;
  font-weight: 500;
}

.lyric-line.active .lyric-text {
  color: #fff;
  font-size: 22px;
  font-weight: bold;
  text-shadow: 0 0 10px rgba(255, 255, 255, 0.5);
}

.lyric-line:hover .lyric-text {
  color: rgba(255, 255, 255, 0.9);
}
</style>
