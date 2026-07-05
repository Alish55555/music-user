<template>
  <div class="playlist-recommend">
    <div class="section-header">
      <h2>{{ title }}</h2>
      <span class="more" @click="viewMore">查看更多 ›</span>
    </div>
    
    <div class="playlist-grid">
      <div 
        class="playlist-item" 
        v-for="(playlist, index) in displayPlaylists" 
        :key="playlist.id || index"
        @click="viewPlaylistDetail(playlist)"
      >
        <div class="playlist-cover">
          <img v-if="playlist.cover" :src="playlist.cover" alt="歌单封面" />
          <span v-else>🎶</span>
        </div>
        <div class="playlist-title">{{ playlist.title }}</div>
        <div class="playlist-count">{{ playlist.count }}首</div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { useRouter } from 'vue-router'
import { ref, computed, onMounted } from 'vue'
import playlistApi from '@/http/api/playlist.js'
import { processPlaylistList } from '@/utils/imageHelper.js'

const router = useRouter()

const props = defineProps({
  title: {
    type: String,
    default: '推荐歌单'
  },
  playlists: {
    type: Array,
    default: () => []
  }
})

const allPlaylists = ref([])

// 计算属性：显示前 14 个（两排，一排 7 个）
const displayPlaylists = computed(() => {
  return allPlaylists.value.slice(0, 14)
})

// 加载热门歌单
const loadTopPlaylists = async () => {
  try {
    const res = await playlistApi.getTop10Playlists(1)
    console.log('🎵 歌单 API 响应:', res)
    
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
      allPlaylists.value = processPlaylistList(rawPlaylistsData)
      console.log('✅ 歌单数据加载成功:', allPlaylists.value)
    } else {
      // 如果接口调用失败，使用默认数据
      allPlaylists.value = props.playlists
    }
  } catch (error) {
    console.error('加载热门歌单失败:', error)
    // 使用默认数据
    allPlaylists.value = props.playlists
  }
}

defineEmits(['select', 'viewMore'])

// 查看歌单详情
const viewPlaylistDetail = (playlist) => {
  console.log(' 点击歌单，跳转详情页:', playlist)
  router.push({
    path: `/playlist-detail/${playlist.id}`,
    query: { name: playlist.title }
  })
}

// 查看更多 - 跳转到全部歌单页面
const viewMore = () => {
  router.push('/all-playlists')
}

// 组件挂载时加载数据
onMounted(() => {
  loadTopPlaylists()
})
</script>

<style scoped>
.playlist-recommend {
  background: rgba(255, 255, 255, 0.95);
  border-radius: 12px;
  padding: 24px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.08);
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

.playlist-grid {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 20px;
}

.playlist-item {
  cursor: pointer;
  transition: all 0.3s;
}

.playlist-item:hover {
  transform: translateY(-4px);
}

.playlist-cover {
  width: 100%;
  aspect-ratio: 1;
  background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 48px;
  margin-bottom: 12px;
  box-shadow: 0 4px 12px rgba(240, 147, 251, 0.3);
  transition: all 0.3s;
  overflow: hidden;
}

.playlist-cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.playlist-item:hover .playlist-cover {
  box-shadow: 0 8px 20px rgba(240, 147, 251, 0.4);
  transform: scale(1.05);
}

.playlist-title {
  font-size: 14px;
  color: #333;
  margin-bottom: 4px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.playlist-count {
  font-size: 12px;
  color: #999;
}
</style>
