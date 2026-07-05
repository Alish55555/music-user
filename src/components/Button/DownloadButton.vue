<template>
  <button 
    class="download-btn" 
    @click.stop
    title="下载"
  >
    <svg class="download-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>
    </svg>
  </button>
</template>

<script setup>
// 纯展示按钮，暂无功能实现
</script>

<style scoped>
.download-btn {
  width: 28px;
  height: 28px;
  border: none;
  background: none;
  cursor: pointer;
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.3s;
  color: #999;
  padding: 0;
  flex-shrink: 0;
}

.download-btn:hover {
  background-color: rgba(102, 126, 234, 0.1);
  color: #667eea;
}

.download-icon {
  width: 18px;
  height: 18px;
  transition: all 0.3s;
}

.download-btn:hover .download-icon {
  transform: scale(1.2);
}

/* 小尺寸变体 */
.download-btn.small {
  width: 24px;
  height: 24px;
}

.download-btn.small .download-icon {
  width: 15px;
  height: 15px;
}

/* 大尺寸变体 */
.download-btn.large {
  width: 36px;
  height: 36px;
}

.download-btn.large .download-icon {
  width: 24px;
  height: 24px;
}
</style>
