<template>
  <div class="playlist-grid">
    <div 
      class="playlist-item" 
      v-for="playlist in playlists" 
      :key="playlist.id"
      @click="handleSelect(playlist)"
    >
      <div class="playlist-cover">
        <img v-if="playlist.cover" :src="playlist.cover" alt="歌单封面" />
        <span v-else>🎶</span>
      </div>
      <div class="playlist-title">{{ playlist.title }}</div>
      <div class="playlist-count">{{ playlist.count }}首</div>
    </div>
  </div>
</template>

<script setup>
const props = defineProps({
  playlists: {
    type: Array,
    default: () => []
  }
})

const emit = defineEmits(['select'])

// 点击选择歌单
const handleSelect = (playlist) => {
  emit('select', playlist)
}
</script>

<style scoped>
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
