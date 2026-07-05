<template>
  <div class="carousel">
    <div class="carousel-viewport">
      <div class="carousel-track">
        <!-- 固定三个位置，只显示 3 张卡片 -->
        <div 
          v-for="(banner, posIndex) in visibleBanners" 
          :key="banner ? banner.id || posIndex : posIndex"
          :class="['carousel-item', getCardClass(posIndex)]"
        >
          <div v-if="banner" class="banner-image" :style="{ backgroundColor: banner.color || '#667eea' }">
            <img :src="banner.imageUrl" :alt="banner.title || '轮播图'" />
          </div>
        </div>
      </div>
    </div>
    
    <!-- 左右箭头 -->
    <button class="carousel-arrow carousel-prev" @click="prevSlide">
      ‹
    </button>
    <button class="carousel-arrow carousel-next" @click="nextSlide">
      ›
    </button>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import carouselApi from '@/http/api/carousel.js'
import { getImageUrl } from '@/utils/imageHelper.js'

const props = defineProps({
  banners: {
    type: Array,
    default: () => []
  },
  autoPlay: {
    type: Boolean,
    default: true
  },
  interval: {
    type: Number,
    default: 8000  // 8 秒切换一次
  }
})

const currentIndex = ref(0)
const timer = ref(null)
const banners = ref([]) // 从后端获取的数据

// 显示的数据列表（可能超过 3 张）
const displayList = ref([])

// 固定显示 3 张卡片，但内容会根据 currentIndex 切换
const visibleBanners = computed(() => {
  if (displayList.value.length === 0) return [null, null, null]
  
  const len = displayList.value.length
  // 获取当前应该显示的三张卡片（循环取数据）
  const leftIndex = (currentIndex.value - 1 + len) % len
  const centerIndex = currentIndex.value
  const rightIndex = (currentIndex.value + 1) % len
  
  return [
    displayList.value[leftIndex],
    displayList.value[centerIndex],
    displayList.value[rightIndex]
  ]
})

// 计算轨道偏移 - 固定居中显示，不需要移动
const trackStyle = computed(() => {
  return {
    transform: 'translateX(0)',
    transition: 'none'
  }
})

// 获取卡片样式 - 固定三个位置，只改变内容
const getCardClass = (positionIndex) => {
  // positionIndex: 0=左边，1=中间，2=右边
  if (positionIndex === 1) {
    return { active: true } // 中间清晰放大
  } else {
    return { side: true } // 两边模糊缩小
  }
}

// 加载轮播图数据
const loadCarousels = async () => {
  try {
    console.log('开始加载轮播图数据...')
    const result = await carouselApi.listActiveCarousels()
    console.log('后端返回数据:', result)
    
    // 后端返回 code: 1 表示成功
    if (result.code === 1 || result.code === 200 || result.success) {
      // 按 sortOrder 排序，并拼接完整的图片 URL
      const list = (result.data || []).sort((a, b) => a.sortOrder - b.sortOrder)
      displayList.value = list.map(item => ({
        ...item,
        imageUrl: getImageUrl(item.imageUrl)
      }))
      console.log('处理后的轮播图数据:', displayList.value)
    } else {
      console.warn('后端返回失败:', result)
      displayList.value = props.banners
    }
  } catch (error) {
    console.error('加载轮播图失败:', error)
    // 使用默认数据
    displayList.value = props.banners
  }
}

const nextSlide = () => {
  if (displayList.value.length === 0) return
  currentIndex.value = (currentIndex.value + 1) % displayList.value.length
}

const prevSlide = () => {
  if (displayList.value.length === 0) return
  currentIndex.value = (currentIndex.value - 1 + displayList.value.length) % displayList.value.length
}

const goToSlide = (index) => {
  currentIndex.value = index
}

// 自动播放
const startAutoPlay = () => {
  if (!props.autoPlay) return
  timer.value = setInterval(() => {
    nextSlide()
  }, props.interval)
}

const stopAutoPlay = () => {
  if (timer.value) {
    clearInterval(timer.value)
    timer.value = null
  }
}

onMounted(() => {
  loadCarousels() // 加载数据
  startAutoPlay()
})

onUnmounted(() => {
  stopAutoPlay()
})
</script>

<style scoped>
.carousel {
  position: relative;
  width: 100%;
  height: 400px;
  overflow: hidden;
  margin-bottom: 8px;
}

.carousel-viewport {
  width: 100%;
  height: 100%;
  overflow: hidden;
}

.carousel-track {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  gap: 16px;
  padding: 0 60px;
}

.carousel-item {
  flex: 0 0 500px;
  height: 350px;
  transition: all 0.5s ease;
  cursor: pointer;
  position: relative;
}

/* 两边的卡片 - 稍微暗一点 */
.carousel-item.side {
  opacity: 0.7;
  transform: scale(0.85);
  filter: brightness(0.85);
}

/* 中间的卡片 - 清晰放大 */
.carousel-item.active {
  opacity: 1;
  transform: scale(1);
  filter: blur(0);
  z-index: 10;
}

.banner-image {
  width: 100%;
  height: 100%;
  border-radius: 12px;
  overflow: hidden;
  position: relative;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.2);
}

.banner-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.5s ease;
}

.carousel-item.active .banner-image img {
  transform: scale(1.05);
}

.carousel-arrow {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  width: 50px;
  height: 50px;
  border-radius: 50%;
  background-color: rgba(255, 255, 255, 0.9);
  border: none;
  font-size: 32px;
  cursor: pointer;
  transition: all 0.3s;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #333;
  z-index: 20;
}

.carousel-arrow:hover {
  background-color: #fff;
  transform: translateY(-50%) scale(1.1);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
}

.carousel-prev {
  left: 20px;
}

.carousel-next {
  right: 20px;
}
</style>
