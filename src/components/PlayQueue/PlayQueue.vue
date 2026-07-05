<template>
  <Teleport to="body">
    <transition name="playqueue-slide">
      <div v-if="visible" class="playqueue-container">
        <!-- 遮罩层（点击关闭） -->
        <div class="overlay" @click="handleClose"></div>
        
        <!-- 弹出框 -->
        <div class="playqueue-popup">
          <!-- 顶部栏 -->
          <div class="playqueue-header">
          <h3 class="playqueue-title">播放列表 <span class="count">{{ songList.length }}</span></h3>
          <button 
            class="clear-btn" 
            :disabled="songList.length === 0"
            @click="handleClear"
          >
            <svg class="clear-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
            </svg>
            <span>清空</span>
          </button>
        </div>

        <!-- 空状态 -->
        <div v-if="songList.length === 0" class="empty-state">
          <div class="empty-icon">🎵</div>
          <p class="empty-text">播放列表为空</p>
        </div>

        <!-- 歌曲列表 -->
        <div v-else class="playqueue-content">
          <div 
            v-for="(song, index) in songList" 
            :key="song.id"
            class="playqueue-item"
            :class="{ 'is-playing': currentSongId === song.id, 'dragging': draggingIndex === index }"
            draggable="true"
            @click="handlePlaySong(song)"
            @mouseenter="handleMouseEnter(song.id)"
            @mouseleave="handleMouseLeave"
            @dragstart="handleDragStart(index, $event)"
            @dragover="handleDragOver(index, $event)"
            @dragend="handleDragEnd"
            style="pointer-events: auto;"
          >
            <!-- 歌曲封面 -->
            <div class="item-cover">
              <img v-if="song.cover" :src="song.cover" :alt="song.name" />
              <span v-else></span>
            </div>

            <!-- 歌曲信息 -->
            <div class="item-info">
              <div class="item-title">
                <span class="playing-indicator" v-if="currentSongId === song.id">
                  <svg viewBox="0 0 24 24" fill="currentColor" width="16" height="16">
                    <rect x="4" y="4" width="4" height="16">
                      <animate attributeName="height" values="16;8;16" dur="0.8s" repeatCount="indefinite"/>
                      <animate attributeName="y" values="4;8;4" dur="0.8s" repeatCount="indefinite"/>
                    </rect>
                    <rect x="10" y="4" width="4" height="16">
                      <animate attributeName="height" values="8;16;8" dur="0.8s" repeatCount="indefinite"/>
                      <animate attributeName="y" values="8;4;8" dur="0.8s" repeatCount="indefinite"/>
                    </rect>
                    <rect x="16" y="4" width="4" height="16">
                      <animate attributeName="height" values="16;8;16" dur="0.8s" repeatCount="indefinite"/>
                      <animate attributeName="y" values="4;8;4" dur="0.8s" repeatCount="indefinite"/>
                    </rect>
                  </svg>
                </span>
                {{ song.name }}
              </div>
              <div class="item-artist">{{ song.artistName }}</div>
            </div>

            <!-- 右侧区域：操作按钮 + 时长 -->
            <div class="item-right">
              <!-- 操作按钮（悬浮时显示） -->
              <div class="item-actions" v-show="hoveredSongId === song.id" @click.stop>
                <!-- 喜欢按钮 -->
                <LikeButton 
                  :song-id="song.id" 
                  :model-value="song.isLiked || false"
                  @change="handleLikeChange(song.id, $event.isLiked)"
                />
                
                <!-- 更多按钮 -->
                <button class="more-btn" @click="handleMoreClick(song.id, $event)">
                  <svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18">
                    <circle cx="12" cy="12" r="2"/>
                    <circle cx="19" cy="12" r="2"/>
                    <circle cx="5" cy="12" r="2"/>
                  </svg>
                </button>

                <!-- 更多菜单 -->
                <transition name="menu-fade">
                  <div v-if="moreMenuSongId === song.id" class="more-menu">
                    <button class="menu-item remove" @click="handleRemoveSong(song.id)">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16">
                        <path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                      </svg>
                      <span>从列表中移除</span>
                    </button>
                  </div>
                </transition>
              </div>

              <!-- 时长 -->
              <div class="item-duration">{{ formatDuration(song.duration) }}</div>
            </div>
          </div>
        </div>
        </div>
      </div>
    </transition>
  </Teleport>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import LikeButton from '@/components/Button/LikeButton.vue'
import playQueueApi from '@/http/api/playQueue.js'
import favoriteApi from '@/http/api/favorite.js'
import { getBaseURL } from '@/http/request.js'
import { processSongData } from '@/utils/imageHelper.js'

const router = useRouter()

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false
  },
  currentSongId: {
    type: [Number, String],
    default: null
  }
})

const emit = defineEmits(['update:modelValue', 'play-song'])

const visible = ref(props.modelValue)
const songList = ref([])
const loading = ref(false)
const hoveredSongId = ref(null)
const moreMenuSongId = ref(null)

// 拖动相关
const draggingIndex = ref(-1)
const dragOverIndex = ref(-1)

// 监听 modelValue 变化
watch(() => props.modelValue, (val) => {
  visible.value = val
  if (val) {
    fetchPlayQueue()
  }
})

watch(visible, (val) => {
  emit('update:modelValue', val)
})

// 获取播放队列
const fetchPlayQueue = async () => {
  loading.value = true
  try {
    const res = await playQueueApi.getPlayQueue()
    if (res.code === 0 || res.code === 1 || res.code === 200) {
      songList.value = (res.data || []).map(song => ({
        ...processSongData(song),
        isLiked: undefined,
        likedLoading: false
      }))
    }
  } catch (error) {
    console.error('❌ 获取播放队列失败:', error)
  } finally {
    loading.value = false
  }
}

// 清空播放列表
const handleClear = async () => {
  if (songList.value.length === 0) return
  
  if (!confirm('确定要清空播放列表吗？')) {
    return
  }
  
  // 乐观更新：先清空本地数据
  songList.value = []
  
  // 异步调用后端API（不阻塞界面）
  playQueueApi.clearPlayQueue().catch(error => {
    console.error('清空播放列表失败:', error)
    // 如果失败，重新获取数据
    fetchPlayQueue()
  })
}

// 删除单曲
const handleRemoveSong = async (songId) => {
  // 找到要删除的歌曲索引
  const index = songList.value.findIndex(song => song.id === songId)
  
  if (index === -1) return
  
  // 保存被删除的歌曲（用于失败时恢复）
  const removedSong = songList.value[index]
  
  // 乐观更新：先从本地数组移除
  songList.value.splice(index, 1)
  moreMenuSongId.value = null
  
  // 异步调用后端API（不阻塞界面）
  playQueueApi.removeSong(songId).catch(error => {
    console.error('删除歌曲失败:', error)
    // 如果失败，恢复数据
    fetchPlayQueue()
  })
}

// 播放歌曲
const handlePlaySong = (song) => {
  emit('play-song', song)
}

// 喜欢状态变化
const handleLikeChange = (songId, isLiked) => {
  const song = songList.value.find(s => s.id === songId)
  if (song) {
    song.isLiked = isLiked
  }
  
  // 如果未登录，LikeButton会提示登录
  const token = localStorage.getItem('token')
  if (!token) {
    // 恢复原状态
    if (song) {
      song.isLiked = !isLiked
    }
  }
}

// 鼠标悬浮时查询喜欢状态
const handleMouseEnter = async (songId) => {
  console.log('🎵 鼠标悬浮在歌曲上:', songId)
  hoveredSongId.value = songId
  
  const song = songList.value.find(s => s.id === songId)
  console.log('🔍 找到的歌曲:', song, '已查询状态:', song?.isLiked)
  
  if (!song || song.isLiked !== undefined) {
    console.log('⚠️ 歌曲未找到或已查询过，跳过')
    return
  }
  
  // 检查登录状态
  const token = localStorage.getItem('token')
  if (!token) {
    console.log('⚠️ 未登录，设置isLiked为false')
    song.isLiked = false
    return
  }
  
  console.log('🔄 开始查询喜欢状态...')
  try {
    const res = await favoriteApi.checkFavorite(songId)
    console.log('✅ 喜欢状态查询结果:', res)
    if (res.code === 1 || res.code === 200) {
      song.isLiked = res.data === true
    } else {
      song.isLiked = false
    }
  } catch (error) {
    console.error('❌ 查询喜欢状态失败:', error)
    song.isLiked = false
  }
}

const handleMouseLeave = () => {
  hoveredSongId.value = null
  moreMenuSongId.value = null
}

// 更多按钮点击
const handleMoreClick = (songId, event) => {
  event.stopPropagation()
  moreMenuSongId.value = moreMenuSongId.value === songId ? null : songId
}

// 关闭弹窗
const handleClose = () => {
  visible.value = false
  moreMenuSongId.value = null
}

// 格式化时长
const formatDuration = (seconds) => {
  if (!seconds) return '00:00'
  const minutes = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
}

// 拖动开始
const handleDragStart = (index, event) => {
  draggingIndex.value = index
  event.dataTransfer.effectAllowed = 'move'
  event.dataTransfer.setData('text/plain', index)
}

// 拖动经过
const handleDragOver = (index, event) => {
  event.preventDefault()
  event.dataTransfer.dropEffect = 'move'
  dragOverIndex.value = index
}

// 拖动结束
const handleDragEnd = async () => {
  if (draggingIndex.value === -1 || dragOverIndex.value === -1) {
    draggingIndex.value = -1
    dragOverIndex.value = -1
    return
  }
  
  const oldIndex = draggingIndex.value
  const newIndex = dragOverIndex.value
  
  // 如果位置没变，直接返回
  if (oldIndex === newIndex) {
    draggingIndex.value = -1
    dragOverIndex.value = -1
    return
  }
  
  const draggedSong = songList.value[oldIndex]
  
  // 乐观更新：先更新本地数组
  songList.value.splice(oldIndex, 1)
  songList.value.splice(newIndex, 0, draggedSong)
  
  // 重置拖动状态
  draggingIndex.value = -1
  dragOverIndex.value = -1
  
  // 异步调用后端 API 持久化
  try {
    await playQueueApi.moveSong(draggedSong.id, newIndex)
    console.log(' 排序更新成功')
  } catch (error) {
    console.error(' 排序更新失败:', error)
    // 失败则恢复原顺序
    fetchPlayQueue()
  }
}
</script>

<style scoped>
.playqueue-container {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 1000;
}

.playqueue-popup {
  position: fixed;
  top: 90px;
  bottom: 110px;
  right: 10px;
  width: 380px;
  background: white;
  border-radius: 12px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.15);
  z-index: 1001;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.playqueue-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 20px;
  border-bottom: 1px solid #e8e8e8;
  background: #fafafa;
}

.playqueue-title {
  font-size: 16px;
  font-weight: 600;
  color: #333;
  margin: 0;
}

.playqueue-title .count {
  font-size: 14px;
  color: #999;
  font-weight: normal;
}

.clear-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  border: 1px solid #ddd;
  background: white;
  border-radius: 6px;
  cursor: pointer;
  font-size: 13px;
  color: #666;
  transition: all 0.3s;
}

.clear-btn:hover:not(:disabled) {
  background: #ff4757;
  color: white;
  border-color: #ff4757;
}

.clear-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.clear-icon {
  width: 16px;
  height: 16px;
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
  font-size: 48px;
  margin-bottom: 16px;
  opacity: 0.3;
}

.empty-text {
  font-size: 14px;
  color: #999;
}

.playqueue-content {
  flex: 1;
  overflow-y: auto;
  padding: 8px;
}

.playqueue-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 12px;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.3s;
  position: relative;
  user-select: none;
}

.playqueue-item.dragging {
  opacity: 0.5;
  background: #e3f2fd;
}

.playqueue-item:hover {
  background: #f5f5f5;
}

.playqueue-item.is-playing {
  background: #fff3e0;
}

.playqueue-item.is-playing:hover {
  background: #ffe8c7;
}

.item-cover {
  width: 48px;
  height: 48px;
  border-radius: 6px;
  overflow: hidden;
  flex-shrink: 0;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  display: flex;
  align-items: center;
  justify-content: center;
}

.item-cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.item-cover span {
  font-size: 24px;
}

.item-info {
  flex: 1;
  min-width: 0;
}

.item-title {
  font-size: 14px;
  color: #333;
  font-weight: 500;
  margin-bottom: 4px;
  display: flex;
  align-items: center;
  gap: 6px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.playing-indicator {
  color: #ff4757;
  flex-shrink: 0;
}

.item-artist {
  font-size: 12px;
  color: #999;
}

/* 右侧区域：包含操作按钮和时长 */
.item-right {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  flex-shrink: 0;
}

.item-duration {
  font-size: 12px;
  color: #999;
  flex-shrink: 0;
}

.item-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
  position: relative;
}

.more-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border: none;
  background: none;
  cursor: pointer;
  border-radius: 4px;
  color: #999;
  transition: all 0.3s;
  padding: 0;
}

.more-btn:hover {
  background: rgba(0, 0, 0, 0.05);
  color: #666;
}

.more-menu {
  position: absolute;
  right: 0;
  bottom: -40px;
  background: white;
  border: 1px solid #e8e8e8;
  border-radius: 8px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.12);
  padding: 4px;
  z-index: 10;
  min-width: 140px;
}

.menu-item {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 10px 12px;
  border: none;
  background: none;
  cursor: pointer;
  border-radius: 6px;
  font-size: 13px;
  color: #333;
  transition: all 0.3s;
}

.menu-item:hover {
  background: #f5f5f5;
}

.menu-item.remove {
  color: #ff4757;
}

.menu-item.remove:hover {
  background: #fff3f3;
}

.overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: transparent;
  z-index: 1000;
}

/* 过渡动画 */
.playqueue-slide-enter-active,
.playqueue-slide-leave-active {
  transition: all 0.3s ease;
}

.playqueue-slide-enter-from {
  opacity: 0;
  transform: translateY(20px);
}

.playqueue-slide-leave-to {
  opacity: 0;
  transform: translateY(20px);
}

.menu-fade-enter-active,
.menu-fade-leave-active {
  transition: all 0.2s ease;
}

.menu-fade-enter-from,
.menu-fade-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}

/* 滚动条样式 */
.playqueue-content::-webkit-scrollbar {
  width: 6px;
}

.playqueue-content::-webkit-scrollbar-track {
  background: transparent;
}

.playqueue-content::-webkit-scrollbar-thumb {
  background: #d9d9d9;
  border-radius: 3px;
}

.playqueue-content::-webkit-scrollbar-thumb:hover {
  background: #bfbfbf;
}
</style>
