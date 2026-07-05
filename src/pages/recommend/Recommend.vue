<template>
  <div class="recommend-page">
    <!-- 顶部导航按钮 -->
    <div class="nav-bar">
      <button 
        :class="{ active: activeTab === 'discover' }"
        @click="changeTab('discover')"
      >
        精选
      </button>
      <button 
        :class="{ active: activeTab === 'artist' }"
        @click="changeTab('artist')"
      >
        歌手
      </button>
      <button 
        :class="{ active: activeTab === 'ranking' }"
        @click="changeTab('ranking')"
      >
        排行榜
      </button>
      <button 
        :class="{ active: activeTab === 'category' }"
        @click="changeTab('category')"
      >
        歌单分类
      </button>
    </div>

    <!-- 内容区域 -->
    <div class="content-wrapper">
      <!-- 精选内容 -->
      <div v-if="activeTab === 'discover'" class="tab-content">
        <!-- 轮播图组件 -->
        <Carousel />
        
        <!-- 歌曲推荐组件 -->
        <SongRecommend />
        
        <!-- 歌单推荐组件 -->
        <PlaylistRecommend />
      </div>

      <!-- 歌手内容 -->
      <div v-else-if="activeTab === 'artist'" class="tab-content">
        <ArtistContent />
      </div>

      <!-- 排行榜内容 -->
      <div v-else-if="activeTab === 'ranking'" class="tab-content">
        <RankingContent />
      </div>

      <!-- 歌单分类内容 -->
      <div v-else-if="activeTab === 'category'" class="tab-content">
        <PlaylistCategory />
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import Carousel from '@/pages/recommend/discover/components/Carousel.vue'
import SongRecommend from '@/pages/recommend/discover/components/SongRecommend.vue'
import PlaylistRecommend from '@/pages/recommend/discover/components/PlaylistRecommend.vue'
import ArtistContent from '@/pages/recommend/artist/Artist.vue'
import RankingContent from '@/pages/recommend/ranking/Ranking.vue'
import PlaylistCategory from '@/pages/recommend/playlist-category/PlaylistCategory.vue'

// 从 localStorage 恢复上次选择的标签页
const defaultTab = localStorage.getItem('recommend_active_tab') || 'discover'
const activeTab = ref(defaultTab)

// 监听标签页变化，保存到 localStorage
const changeTab = (tab) => {
  activeTab.value = tab
  localStorage.setItem('recommend_active_tab', tab)
}
</script>

<style scoped>
.recommend-page {
  padding: 0;
  background: linear-gradient(180deg, #fff 0%, #f8f9ff 100%);
  min-height: 100%;
  display: flex;
  flex-direction: column;
}

/* 顶部导航按钮 */
.nav-bar {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 16px;
  padding: 12px 30px;
  background: #fff;
  border-top: 1px solid #e0e0e0;
}

.nav-bar button {
  padding: 12px 32px;
  border: 2px solid transparent;
  background-color: #fff;
  border-radius: 24px;
  font-size: 15px;
  color: #666;
  cursor: pointer;
  transition: all 0.3s;
  font-weight: 500;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
}

.nav-bar button:hover {
  background-color: #f5f5f5;
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.12);
}

.nav-bar button.active {
  background-color: #1db954;
  color: #fff;
  border-color: #1db954;
  box-shadow: 0 4px 16px rgba(29, 185, 84, 0.3);
}

.content-wrapper {
  flex: 1;
  padding: 0 30px 30px 30px;
  overflow-y: auto;
}

.tab-content {
  animation: fadeIn 0.3s ease;
}

@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.page-header {
  margin-bottom: 30px;
}

.page-header h1 {
  font-size: 32px;
  color: #333;
  margin-bottom: 8px;
  font-weight: bold;
}

.page-header p {
  font-size: 14px;
  color: #999;
}

.simple-content {
  background: rgba(255, 255, 255, 0.95);
  border-radius: 12px;
  padding: 60px;
  text-align: center;
  color: #999;
  box-shadow: 0 4px 16px rgba(102, 126, 234, 0.1);
}

.content-grid {
  display: grid;
  gap: 24px;
}

.card {
  background: linear-gradient(135deg, #ffffff 0%, #f8f9ff 100%);
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 4px 16px rgba(102, 126, 234, 0.1);
  border: 1px solid rgba(102, 126, 234, 0.05);
  transition: all 0.3s;
}

.card:hover {
  box-shadow: 0 8px 24px rgba(102, 126, 234, 0.15);
  transform: translateY(-2px);
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px;
  border-bottom: 1px solid #f0f0f0;
}

.card-header h2 {
  font-size: 18px;
  color: #333;
  margin: 0;
}

.update-time {
  font-size: 12px;
  color: #999;
}

.card-body {
  padding: 20px;
}

.song-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.song-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.3s;
  background: linear-gradient(90deg, transparent 0%, rgba(102, 126, 234, 0.03) 100%);
}

.song-item:hover {
  background: linear-gradient(90deg, rgba(102, 126, 234, 0.05) 0%, rgba(102, 126, 234, 0.1) 100%);
  transform: translateX(4px);
}

.song-cover {
  width: 50px;
  height: 50px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
  box-shadow: 0 2px 8px rgba(102, 126, 234, 0.2);
}

.song-info {
  flex: 1;
}

.song-title {
  font-size: 14px;
  color: #333;
  margin-bottom: 4px;
}

.song-artist {
  font-size: 12px;
  color: #999;
}

.song-duration {
  font-size: 12px;
  color: #999;
}

.playlist-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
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
