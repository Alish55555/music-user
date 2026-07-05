<template>
  <div class="discover-page">
    <!-- 轮播图组件 -->
    <Carousel />
    
    <!-- 歌曲推荐组件 -->
    <SongRecommend @play="handlePlay" @viewMore="handleViewMore" />
    
    <!-- 歌单推荐组件 -->
    <PlaylistRecommend />
  </div>
</template>

<script setup>
import Carousel from './components/Carousel.vue'
import SongRecommend from './components/SongRecommend.vue'
import PlaylistRecommend from './components/PlaylistRecommend.vue'
import { playSong } from '@/utils/playSong.js'

// 处理播放事件
const handlePlay = (song) => {
  console.log('📀 discover 页面收到播放请求:', song)
  console.log('📀 歌曲详情:', JSON.stringify(song, null, 2))
  
  // 使用全局事件通知 Player 组件
  playSong(song)
}

// 处理查看更多事件
const handleViewMore = () => {
  console.log('查看更多歌曲')
}
</script>

<style scoped>
.discover-page {
  padding: 20px;
  background: linear-gradient(180deg, #fff 0%, #f8f9ff 100%);
  min-height: 100%;
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.content-grid {
  display: grid;
  gap: 24px;
}
</style>
