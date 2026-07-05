<template>
  <div class="all-songs-page">
    <div class="page-header">
      <h1>热门歌曲 TOP20</h1>
      <p>共 {{ songs.length }} 首歌曲</p>
    </div>
    
    <!-- 使用歌曲列表子组件 -->
    <SongListView :songs="songs" />
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import songApi from '@/http/api/song.js'
import SongListView from '@/components/SongListView/SongListView.vue'
import { processSongList } from '@/utils/imageHelper.js'

const songs = ref([])

// 加载热门歌曲
const loadTopSongs = async () => {
  try {
    const res = await songApi.getTop20Songs(1)
    if (res.code === 200 || res.code === 1 || res.success) {
      const rawSongsData = (res.data || []).map(item => ({
        id: item.id,
        title: item.name || item.title,
        artist: item.artistName || item.artist,
        duration: formatDuration(item.duration),
        cover: item.cover,
        url: item.url,
        lrc: item.lrc,
        playCount: item.playCount,
        status: item.status
      }))
      songs.value = processSongList(rawSongsData)
    }
  } catch (error) {
    console.error('加载热门歌曲失败:', error)
  }
}

// 格式化时长
const formatDuration = (seconds) => {
  if (!seconds) return '0:00'
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${mins}:${secs.toString().padStart(2, '0')}`
}

onMounted(() => {
  loadTopSongs()
})
</script>

<style scoped>
.all-songs-page {
  padding: 24px;
  background: linear-gradient(180deg, #fff 0%, #f8f9ff 100%);
  min-height: calc(100vh - 90px);
}

.page-header {
  margin-bottom: 30px;
}

.page-header h1 {
  font-size: 28px;
  color: #333;
  margin: 0 0 8px 0;
  font-weight: bold;
}

.page-header p {
  font-size: 14px;
  color: #999;
  margin: 0;
}
</style>
