<template>
  <div class="artist-page">
    <!-- 筛选区域 -->
    <div class="filter-section">
      <!-- 地域筛选 -->
      <div class="filter-row">
        <span class="filter-label">地域</span>
        <div class="filter-options">
          <span 
            :class="['filter-item', { active: selectedRegion === null }]" 
            @click="selectRegion(null)"
          >
            全部
          </span>
          <span 
            v-for="region in regions" 
            :key="region.id" 
            :class="['filter-item', { active: selectedRegion === region.id }]" 
            @click="selectRegion(region.id)"
          >
            {{ region.name }}
          </span>
        </div>
      </div>

      <!-- 类型筛选 -->
      <div class="filter-row">
        <span class="filter-label">类型</span>
        <div class="filter-options">
          <span 
            :class="['filter-item', { active: selectedType === null }]" 
            @click="selectType(null)"
          >
            全部
          </span>
          <span 
            :class="['filter-item', { active: selectedType === 1 }]" 
            @click="selectType(1)"
          >
            男
          </span>
          <span 
            :class="['filter-item', { active: selectedType === 2 }]" 
            @click="selectType(2)"
          >
            女
          </span>
          <span 
            :class="['filter-item', { active: selectedType === 3 }]" 
            @click="selectType(3)"
          >
            组合
          </span>
        </div>
      </div>
    </div>

    <!-- 歌手列表 -->
    <div class="artist-list">
      <div 
        v-for="artist in artists" 
        :key="artist.id" 
        class="artist-item"
        @click="handleSelectArtist(artist)"
      >
        <div class="avatar-wrapper">
          <img 
            :src="getArtistAvatarUrl(artist.avatar)" 
            :alt="artist.name"
            class="artist-avatar"
          />
        </div>
        <div class="artist-info">
          <p class="artist-name">{{ artist.name }}</p>
          <p class="artist-songs" v-if="artist.songCount !== undefined">
            {{ artist.songCount }}首歌曲
          </p>
        </div>
      </div>
    </div>

    <!-- 空状态 -->
    <div v-if="artists.length === 0" class="empty-state">
      <p>暂无歌手数据</p>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import artistApi from '@/http/api/artist.js'
import { getArtistAvatarUrl } from '@/utils/imageHelper.js'

const router = useRouter()

const regions = ref([])
const artists = ref([])
const selectedRegion = ref(null)
const selectedType = ref(null)
const isLoading = ref(false)

// 加载地区列表
const loadRegions = async () => {
  try {
    console.log('🌍 开始加载地区列表...')
    const res = await artistApi.getRegionList()
    console.log('🌍 地区列表 API 响应:', res)
    
    if (res.code === 200 || res.code === 1 || res.success) {
      regions.value = res.data || []
      console.log('✅ 地区列表加载成功:', regions.value)
    } else {
      console.warn('⚠️ 地区列表响应异常:', res)
    }
  } catch (error) {
    console.error('❌ 加载地区列表失败:', error)
  }
}

// 加载歌手列表
const loadArtists = async () => {
  try {
    isLoading.value = true
    console.log('🎤 开始加载歌手列表...', { regionId: selectedRegion.value, type: selectedType.value })
    const res = await artistApi.getArtistList(selectedRegion.value, selectedType.value)
    console.log('🎤 歌手列表 API 响应:', res)
    
    if (res.code === 200 || res.code === 1 || res.success) {
      artists.value = res.data || []
      console.log('✅ 歌手列表加载成功，共', artists.value.length, '个歌手')
    } else {
      console.warn('⚠️ 歌手列表响应异常:', res)
      artists.value = []
    }
  } catch (error) {
    console.error('❌ 加载歌手列表失败:', error)
    artists.value = []
  } finally {
    isLoading.value = false
  }
}

// 选择地区
const selectRegion = (regionId) => {
  console.log('👆 选择地区:', regionId)
  selectedRegion.value = regionId
  loadArtists()
}

// 选择类型
const selectType = (type) => {
  console.log('👆 选择类型:', type)
  selectedType.value = type
  loadArtists()
}

// 选择歌手
const handleSelectArtist = (artist) => {
  console.log('🎤 选择歌手:', artist)
  // 跳转到歌手详情页面，传递歌手信息
  router.push({
    name: 'ArtistDetail',
    params: { id: artist.id },
    query: {
      name: artist.name,
      avatar: artist.avatar || ''
    }
  })
}

// 组件挂载时加载数据
onMounted(() => {
  console.log('🎤 Artist 组件已挂载')
  loadRegions()
  loadArtists()
})
</script>

<style scoped>
.artist-page {
  padding: 0;
  background: transparent;
}

/* 筛选区域 */
.filter-section {
  background-color: #fff;
  padding: 20px;
  border-radius: 12px;
  margin-bottom: 30px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
}

.filter-row {
  display: flex;
  align-items: flex-start;
  margin-bottom: 16px;
}

.filter-row:last-child {
  margin-bottom: 0;
}

.filter-label {
  flex-shrink: 0;
  width: 60px;
  font-size: 15px;
  color: #666;
  font-weight: 500;
  padding-top: 8px;
}

.filter-options {
  flex: 1;
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.filter-item {
  padding: 6px 16px;
  background-color: #f5f5f5;
  border-radius: 20px;
  font-size: 14px;
  color: #666;
  cursor: pointer;
  transition: all 0.3s;
  user-select: none;
}

.filter-item:hover {
  background-color: #e8e8e8;
  color: #333;
}

.filter-item.active {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: #fff;
  font-weight: 500;
}

/* 歌手列表 */
.artist-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
  gap: 30px 20px;
}

.artist-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  cursor: pointer;
  transition: transform 0.3s;
}

.artist-item:hover {
  transform: translateY(-5px);
}

.avatar-wrapper {
  position: relative;
  width: 140px;
  height: 140px;
  margin-bottom: 12px;
}

.artist-avatar {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  object-fit: cover;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  transition: box-shadow 0.3s;
}

.artist-item:hover .artist-avatar {
  box-shadow: 0 6px 20px rgba(102, 126, 234, 0.4);
}

.artist-info {
  text-align: center;
  width: 100%;
}

.artist-name {
  font-size: 15px;
  color: #333;
  font-weight: 500;
  margin: 0 0 4px 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.artist-songs {
  font-size: 13px;
  color: #999;
  margin: 0;
}

/* 空状态 */
.empty-state {
  text-align: center;
  padding: 80px 20px;
  color: #999;
  font-size: 16px;
}
</style>
