<template>
  <div class="playlist-category-page">
    <!-- 分类筛选标签 -->
    <div class="category-filter">
      <div class="filter-label">选择分类</div>
      <div class="filter-tags">
        <div 
          class="tag-item" 
          :class="{ active: selectedCategory === null }"
          @click="selectCategory(null)"
        >
          全部
        </div>
        <div 
          class="tag-item" 
          v-for="category in categories" 
          :key="category.id"
          :class="{ active: selectedCategory === category.id }"
          @click="selectCategory(category.id)"
        >
          {{ category.name }}
        </div>
      </div>
    </div>

    <!-- 歌单列表 -->
    <div class="playlist-grid" v-if="filteredPlaylists.length > 0">
      <div 
        class="playlist-item" 
        v-for="playlist in filteredPlaylists" 
        :key="playlist.id"
        @click="viewPlaylistDetail(playlist)"
      >
        <div class="playlist-cover">
          <img v-if="playlist.cover" :src="playlist.cover" alt="歌单封面" />
          <span v-else>🎶</span>
          <div class="play-count">
            <span>▶</span>
            <span>{{ formatPlayCount(playlist.playCount) }}</span>
          </div>
        </div>
        <div class="playlist-title">{{ playlist.title }}</div>
        <div class="playlist-creator">{{ playlist.creator }}</div>
      </div>
    </div>

    <!-- 空状态 -->
    <div v-else-if="!loading" class="empty-state">
      <p>暂无歌单数据</p>
    </div>

    <!-- 加载状态 -->
    <div v-if="loading" class="loading-state">
      <p>加载中...</p>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import playlistApi from '@/http/api/playlist.js'
import { processPlaylistList } from '@/utils/imageHelper.js'

const router = useRouter()
const categories = ref([])
const allPlaylists = ref([])
const selectedCategory = ref(null)
const loading = ref(false)

// 根据选中的分类筛选歌单（已改为直接查询，不再需要前端筛选）
const filteredPlaylists = computed(() => {
  return allPlaylists.value
})

// 选择分类
const selectCategory = async (categoryId) => {
  selectedCategory.value = categoryId
  // 根据选中的分类重新加载歌单
  await loadPlaylists(categoryId)
}

// 格式化播放量
const formatPlayCount = (count) => {
  if (!count) return '0'
  if (count >= 10000) {
    return (count / 10000).toFixed(1) + '万'
  }
  return count.toString()
}

// 加载歌单分类
const loadCategories = async () => {
  try {
    console.log(' 开始加载歌单分类...')
    const res = await playlistApi.getPlaylistCategories()
    console.log('🎵 歌单分类 API 响应:', res)
    
    if (res.code === 200 || res.code === 1 || res.success) {
      categories.value = res.data || []
      console.log('✅ 歌单分类加载成功:', categories.value)
    } else {
      console.warn('⚠️ 歌单分类响应异常:', res)
    }
  } catch (error) {
    console.error('❌ 加载歌单分类失败:', error)
  }
}

// 加载歌单列表
const loadPlaylists = async (categoryId = null) => {
  try {
    loading.value = true
    console.log('🎵 开始加载歌单列表，分类ID:', categoryId)
    const res = await playlistApi.getPlaylistsByCategory(categoryId)
    console.log('🎵 歌单列表 API 响应:', res)
    
    if (res.code === 200 || res.code === 1 || res.success) {
      const rawPlaylistsData = (res.data || []).map(item => ({
        id: item.id,
        title: item.name || item.title,
        count: item.songCount || 0,
        cover: item.cover,
        playCount: item.playCount || 0,
        categoryId: item.categoryId,
        creator: item.creator || item.userName,
        status: item.status
      }))
      allPlaylists.value = processPlaylistList(rawPlaylistsData)
      console.log('✅ 歌单列表加载成功:', allPlaylists.value.length, '个歌单')
    } else {
      console.warn('⚠️ 歌单列表响应异常:', res)
    }
  } catch (error) {
    console.error('❌ 加载歌单列表失败:', error)
  } finally {
    loading.value = false
  }
}

// 查看歌单详情
const viewPlaylistDetail = (playlist) => {
  console.log(' 点击歌单，跳转详情页:', playlist)
  router.push({
    path: `/playlist-detail/${playlist.id}`,
    query: { name: playlist.title }
  })
}

onMounted(() => {
  loadCategories()
  loadPlaylists()
})
</script>

<style scoped>
.playlist-category-page {
  padding: 20px;
  background: linear-gradient(180deg, #fff 0%, #f8f9ff 100%);
  min-height: calc(100vh - 90px);
}

/* 分类筛选 */
.category-filter {
  margin-bottom: 24px;
  padding: 16px;
  background: rgba(255, 255, 255, 0.95);
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
}

.filter-label {
  font-size: 14px;
  color: #666;
  margin-bottom: 12px;
  font-weight: 500;
}

.filter-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.tag-item {
  padding: 6px 16px;
  background: #f5f5f5;
  border-radius: 20px;
  font-size: 13px;
  color: #666;
  cursor: pointer;
  transition: all 0.3s;
  user-select: none;
}

.tag-item:hover {
  background: #e8e8e8;
  transform: translateY(-2px);
}

.tag-item.active {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: #fff;
  box-shadow: 0 2px 8px rgba(102, 126, 234, 0.3);
}

/* 歌单网格 */
.playlist-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
  gap: 24px;
}

.playlist-item {
  cursor: pointer;
  transition: all 0.3s;
}

.playlist-item:hover {
  transform: translateY(-4px);
}

.playlist-cover {
  position: relative;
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
  transform: scale(1.02);
}

.play-count {
  position: absolute;
  bottom: 8px;
  right: 8px;
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 4px 8px;
  background: rgba(0, 0, 0, 0.6);
  border-radius: 12px;
  color: #fff;
  font-size: 12px;
}

.playlist-title {
  font-size: 14px;
  color: #333;
  margin-bottom: 4px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-weight: 500;
}

.playlist-creator {
  font-size: 12px;
  color: #999;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* 空状态和加载状态 */
.empty-state,
.loading-state {
  text-align: center;
  padding: 60px 20px;
  color: #999;
  font-size: 14px;
}
</style>
