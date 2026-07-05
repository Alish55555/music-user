<template>
  <div class="ranking-page">
    <!-- 榜单类型切换 -->
    <div class="chart-tabs">
      <div 
        class="chart-tab"
        :class="{ active: chartType === 0 }"
        @click="switchChart(0)"
      >
        <div class="tab-header">热歌榜</div>
      </div>
      <div 
        class="chart-tab"
        :class="{ active: chartType === 1 }"
        @click="switchChart(1)"
      >
        <div class="tab-header">新歌榜</div>
      </div>
      <div 
        class="chart-tab"
        :class="{ active: chartType === 2 }"
        @click="switchChart(2)"
      >
        <div class="tab-header">下载榜</div>
      </div>
    </div>

    <!-- 操作按钮 -->
    <div class="chart-actions">
      <button class="action-btn primary" @click="playAll">
        <span>▶</span>
        <span>播放全部</span>
      </button>
      <button class="action-btn secondary">
        <span>＋</span>
        <span>添加到</span>
      </button>
      <button class="action-btn secondary">
        <span>↓</span>
        <span>下载</span>
      </button>
      <button class="action-btn secondary">
        <span>≡</span>
        <span>完整榜单</span>
      </button>
    </div>

    <!-- 歌曲列表 -->
    <div class="chart-content" v-if="songs.length > 0">
      <div class="chart-columns">
        <!-- 左列（1-5） -->
        <div class="chart-column">
          <div 
            v-for="(song, index) in leftSongs" 
            :key="song.id"
            class="song-row"
            @dblclick="handlePlaySong(song)"
          >
            <div class="song-rank">
              <span class="rank-num">{{ String(index + 1).padStart(2, '0') }}</span>
              <span class="rank-change">-</span>
            </div>
            <div class="song-cover">
              <img v-if="song.cover" :src="song.cover" :alt="song.name" />
              <span v-else></span>
            </div>
            <div class="song-title">{{ song.name }}</div>
            <div class="song-artist">{{ song.artistName }}</div>
            <div class="song-actions">
              <button class="icon-btn">＋</button>
              <button class="icon-btn">↓</button>
            </div>
          </div>
        </div>

        <!-- 右列（6-10） -->
        <div class="chart-column">
          <div 
            v-for="(song, index) in rightSongs" 
            :key="song.id"
            class="song-row"
            @dblclick="handlePlaySong(song)"
          >
            <div class="song-rank">
              <span class="rank-num">{{ String(index + 6).padStart(2, '0') }}</span>
              <span class="rank-change">-</span>
            </div>
            <div class="song-cover">
              <img v-if="song.cover" :src="song.cover" :alt="song.name" />
              <span v-else></span>
            </div>
            <div class="song-title">{{ song.name }}</div>
            <div class="song-artist">{{ song.artistName }}</div>
            <div class="song-actions">
              <button class="icon-btn">＋</button>
              <button class="icon-btn">↓</button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 空状态 -->
    <div v-else class="empty-state">
      <p>暂无数据</p>
    </div>

    <!-- 消息提示 -->
    <ToastMessage ref="toastRef" />
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import songApi from '@/http/api/song.js'
import playQueueApi from '@/http/api/playQueue.js'
import { playSong } from '@/utils/playSong.js'
import { processSongList } from '@/utils/imageHelper.js'
import ToastMessage from '@/components/Message/ToastMessage.vue'

const toastRef = ref(null)
const chartType = ref(2) // 默认热歌榜
const songs = ref([])
const loading = ref(false)

// 榜单类型名称
const chartNames = {
  0: '热歌榜',
  1: '新歌榜',
  2: '下载榜'
}

// 左列歌曲（1-5）
const leftSongs = computed(() => {
  return songs.value.slice(0, 5)
})

// 右列歌曲（6-10）
const rightSongs = computed(() => {
  return songs.value.slice(5, 10)
})

// 切换榜单
const switchChart = async (type) => {
  if (chartType.value === type) return
  chartType.value = type
  await loadChart()
}

// 加载榜单
const loadChart = async () => {
  try {
    loading.value = true
    console.log('🎵 加载榜单，类型:', chartType.value, '名称:', chartNames[chartType.value])
    
    const res = await songApi.getChart(chartType.value, 10)
    console.log(' 榜单 API 响应:', res)
    
    if (res.code === 200 || res.code === 1 || res.success) {
      const rawSongs = res.data || []
      songs.value = processSongList(rawSongs)
      console.log('✅ 榜单加载成功，共', songs.value.length, '首歌曲')
    } else {
      console.warn('⚠️ 榜单响应异常:', res)
      songs.value = []
    }
  } catch (error) {
    console.error('❌ 加载榜单失败:', error)
    songs.value = []
  } finally {
    loading.value = false
  }
}

// 播放单首歌曲
const handlePlaySong = async (song) => {
  console.log('🎵 播放歌曲:', song)
  
  // 先播放该歌曲
  playSong(song)
  
  // 将榜单的所有歌曲批量添加到播放队列
  await addAllSongsToQueue()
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

// 将榜单的所有歌曲添加到播放队列
const addAllSongsToQueue = async () => {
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

// 组件挂载时加载数据
onMounted(() => {
  console.log(' Ranking 组件已挂载')
  loadChart()
})
</script>

<style scoped>
.ranking-page {
  padding: 0;
  background: transparent;
  min-height: auto;
}

/* 榜单类型切换 */
.chart-tabs {
  display: flex;
  gap: 20px;
  margin-bottom: 24px;
}

.chart-tab {
  flex: 1;
  padding: 20px;
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.3s;
  text-align: center;
  color: #fff;
  font-weight: bold;
  position: relative;
  overflow: hidden;
}

.chart-tab:nth-child(1) {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.chart-tab:nth-child(2) {
  background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
}

.chart-tab:nth-child(3) {
  background: linear-gradient(135deg, #fa709a 0%, #fee140 100%);
}

.chart-tab:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.15);
}

.chart-tab.active {
  transform: scale(1.05);
  box-shadow: 0 12px 24px rgba(0, 0, 0, 0.2);
}

.chart-tab.active::after {
  content: '';
  position: absolute;
  bottom: -10px;
  left: 50%;
  transform: translateX(-50%);
  width: 0;
  height: 0;
  border-left: 10px solid transparent;
  border-right: 10px solid transparent;
  border-top: 10px solid #f8f9ff;
}

.tab-header {
  font-size: 24px;
}

/* 操作按钮 */
.chart-actions {
  display: flex;
  gap: 12px;
  margin-bottom: 24px;
}

.action-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 10px 20px;
  border-radius: 8px;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.3s;
  border: none;
}

.action-btn.primary {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: #fff;
}

.action-btn.primary:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
}

.action-btn.secondary {
  background: #fff;
  color: #666;
  border: 1px solid #e0e0e0;
}

.action-btn.secondary:hover {
  border-color: #667eea;
  color: #667eea;
}

/* 歌曲列表 */
.chart-content {
  background: #fff;
  border-radius: 12px;
  padding: 24px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
}

.chart-columns {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 40px;
}

.chart-column {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.song-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.3s;
  user-select: none;
}

.song-row:hover {
  background: linear-gradient(90deg, rgba(102, 126, 234, 0.05) 0%, rgba(102, 126, 234, 0.1) 100%);
}

.song-rank {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 50px;
  flex-shrink: 0;
}

.rank-num {
  font-size: 16px;
  font-weight: bold;
  color: #333;
}

.rank-change {
  font-size: 12px;
  color: #999;
}

.rank-change.up {
  color: #52c41a;
}

.rank-change.down {
  color: #ff4d4f;
}

.song-cover {
  width: 48px;
  height: 48px;
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  flex-shrink: 0;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.song-cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.song-title {
  flex: 1;
  font-size: 14px;
  color: #333;
  font-weight: 500;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.song-artist {
  font-size: 13px;
  color: #666;
  flex-shrink: 0;
}

.song-tags {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}

.tag {
  padding: 2px 6px;
  border-radius: 4px;
  font-size: 11px;
  color: #fff;
}

.tag.vip {
  background: linear-gradient(135deg, #ffa726 0%, #ff7043 100%);
}

.play-btn {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: linear-gradient(135deg, #ffa726 0%, #ff7043 100%);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 10px;
  cursor: pointer;
}

.song-actions {
  display: flex;
  gap: 8px;
  flex-shrink: 0;
}

.icon-btn {
  width: 28px;
  height: 28px;
  border: none;
  background: none;
  color: #999;
  cursor: pointer;
  border-radius: 4px;
  transition: all 0.3s;
  display: flex;
  align-items: center;
  justify-content: center;
}

.icon-btn:hover {
  color: #667eea;
  background: rgba(102, 126, 234, 0.1);
}

/* 空状态 */
.empty-state {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 80px 20px;
  text-align: center;
  color: #999;
  font-size: 16px;
}
</style>
