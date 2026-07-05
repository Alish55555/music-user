<template>
  <div class="all-playlists-page">
    <div class="page-header">
      <h1>推荐歌单</h1>
      <p>共 {{ playlists.length }} 个歌单</p>
    </div>
    
    <!-- 使用歌单列表子组件 -->
    <PlaylistListView :playlists="playlists" @select="handleSelect" />
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import playlistApi from '@/http/api/playlist.js'
import PlaylistListView from '@/components/PlaylistListView/PlaylistListView.vue'
import { processPlaylistList } from '@/utils/imageHelper.js'

const playlists = ref([])

// 加载所有歌单
const loadAllPlaylists = async () => {
  try {
    const res = await playlistApi.getTop10Playlists(1)
    console.log('🎵 全部歌单 API 响应:', res)
    
    if (res.code === 200 || res.code === 1 || res.success) {
      // 处理后端返回的数据结构
      const rawPlaylistsData = (res.data || []).map(item => ({
        id: item.id,
        title: item.name || item.title,
        count: item.songCount || 0,
        cover: item.cover,
        playCount: item.playCount,
        status: item.status
      }))
      // 使用工具函数批量处理图片URL
      playlists.value = processPlaylistList(rawPlaylistsData)
      console.log('✅ 全部歌单数据加载成功:', playlists.value)
    }
  } catch (error) {
    console.error('加载全部歌单失败:', error)
  }
}

// 处理歌单选择
const handleSelect = (playlist) => {
  console.log('选择歌单:', playlist)
  // TODO: 可以跳转到歌单详情页面
}

onMounted(() => {
  loadAllPlaylists()
})
</script>

<style scoped>
.all-playlists-page {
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
