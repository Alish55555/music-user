<template>
  <div>
    <!-- 收藏到歌单弹窗 -->
    <div v-if="showCollectDialog" class="collect-dialog-overlay" @click.self="closeCollectDialog">
      <div class="collect-dialog">
        <div class="dialog-header">
          <h3>收藏到歌单</h3>
          <span class="close-btn" @click="closeCollectDialog">×</span>
        </div>
        <div class="dialog-body">
          <!-- 创建新歌单 -->
          <div class="create-playlist-btn" @click="handleShowCreateDialog">
            <div class="create-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <line x1="12" y1="5" x2="12" y2="19"/>
                <line x1="5" y1="12" x2="19" y2="12"/>
              </svg>
            </div>
            <span>创建新歌单</span>
          </div>
          
          <!-- 歌单列表 -->
          <div 
            v-for="playlist in userPlaylists" 
            :key="playlist.id" 
            class="playlist-option"
            @click="addToPlaylist(playlist)"
          >
            <div class="playlist-cover-small">
              <img v-if="playlist.cover" :src="getCoverUrl(playlist.cover)" :alt="playlist.name" />
              <div v-else class="cover-placeholder">
                <svg viewBox="0 0 24 24" fill="white">
                  <path d="M12 3v10.55A4 4 0 1 0 14 17V7h4V3h-6z"/>
                </svg>
              </div>
            </div>
            <div class="playlist-option-info">
              <div class="playlist-option-name">{{ playlist.name }}</div>
              <div class="playlist-option-count">{{ playlist.songCount || 0 }}首音乐</div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 创建新歌单弹窗 -->
    <div v-if="showCreateDialog" class="create-dialog-overlay" @click.self="closeCreateDialog">
      <div class="create-dialog">
        <div class="dialog-header">
          <h3>创建歌单</h3>
          <span class="close-btn" @click="closeCreateDialog">×</span>
        </div>
        <div class="dialog-body">
          <div class="form-item">
            <label><span class="required">*</span>歌单名称</label>
            <input v-model="createFormData.name" type="text" placeholder="请输入歌单名称" @keyup.enter="handleCreatePlaylist" />
          </div>
          <div class="form-item">
            <label>简介（可选）</label>
            <textarea v-model="createFormData.description" placeholder="请输入歌单简介" rows="3"></textarea>
          </div>
          <div class="form-item">
            <label><span class="required">*</span>歌单分类</label>
            <select v-model="createFormData.categoryId">
              <option value="">请选择分类</option>
              <option v-for="category in categories" :key="category.id" :value="category.id">
                {{ category.name }}
              </option>
            </select>
          </div>
        </div>
        <div class="dialog-footer">
          <button class="btn btn-cancel" @click="closeCreateDialog">取消</button>
          <button class="btn btn-submit" @click="handleCreatePlaylist">确定</button>
        </div>
      </div>
    </div>

    <!-- 消息提示 -->
    <ToastMessage ref="toastRef" />
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'
import playlistApi from '@/http/api/playlist.js'
import request from '@/http/request.js'
import ToastMessage from '../Message/ToastMessage.vue'

const props = defineProps({
  // 是否显示收藏弹窗
  modelValue: {
    type: Boolean,
    default: false
  },
  // 当前要收藏的歌曲
  song: {
    type: Object,
    default: null
  },
  // API基础URL（动态获取）
  baseUrl: {
    type: String,
    default: (() => {
      if (import.meta.env.VITE_API_BASE_URL) {
        return import.meta.env.VITE_API_BASE_URL
      }
      const { protocol, hostname } = window.location
      return `${protocol}//${hostname}:8088`
    })()
  }
})

const emit = defineEmits(['update:modelValue', 'success', 'close'])

// 状态管理
const showCollectDialog = ref(false)
const showCreateDialog = ref(false)
const currentCollectSong = ref(null)
const userPlaylists = ref([])
const categories = ref([])
const toastRef = ref(null)

// 创建歌单表单
const createFormData = ref({
  name: '',
  description: '',
  categoryId: ''
})

// 监听 modelValue 变化
watch(() => props.modelValue, (newVal) => {
  showCollectDialog.value = newVal
  if (newVal && props.song) {
    currentCollectSong.value = props.song
    loadUserPlaylists()
  }
})

// 监听 showCollectDialog 变化
watch(showCollectDialog, (newVal) => {
  emit('update:modelValue', newVal)
  if (!newVal) {
    emit('close')
  }
})

// 获取封面URL
const getCoverUrl = (cover) => {
  if (!cover) return ''
  if (cover.startsWith('http')) return cover
  return `${props.baseUrl}${cover}`
}

// 加载用户歌单列表
const loadUserPlaylists = async () => {
  try {
    const res = await playlistApi.getUserPlaylists()
    if (res.code === 200 || res.code === 1 || res.success) {
      const records = res.data?.records || res.data || []
      userPlaylists.value = records.map(item => ({
        id: item.id,
        name: item.name || item.title,
        cover: item.cover,
        songCount: item.songCount || 0
      }))
    }
  } catch (error) {
    console.error('加载用户歌单失败:', error)
  }
}

// 关闭收藏弹窗
const closeCollectDialog = () => {
  showCollectDialog.value = false
  currentCollectSong.value = null
}

// 添加到歌单
const addToPlaylist = async (playlist) => {
  if (!currentCollectSong.value) return
  
  try {
    const res = await playlistApi.addSongToPlaylist(playlist.id, currentCollectSong.value.id)
    if (res.code === 200 || res.code === 1 || res.success) {
      // 保存歌曲信息（在关闭弹窗前）
      const songInfo = { ...currentCollectSong.value }
      
      // 显示成功提示
      toastRef.value.show('已收藏到歌单', 'success', 1500)
      // 更新歌曲数量
      playlist.songCount = (playlist.songCount || 0) + 1
      // 立即关闭弹窗
      closeCollectDialog()
      // 触发成功事件
      emit('success', { playlist, song: songInfo })
    } else {
      // 显示后端返回的错误信息
      toastRef.value.show(res.msg || '添加失败', 'error', 2000)
    }
  } catch (error) {
    console.error('添加歌曲到歌单失败:', error)
    toastRef.value.show('添加失败，请重试', 'error', 2000)
  }
}

// 显示创建歌单弹窗
const handleShowCreateDialog = async () => {
  // 先关闭收藏弹窗
  showCollectDialog.value = false
  
  showCreateDialog.value = true
  // 加载分类
  if (categories.value.length === 0) {
    try {
      const res = await request({
        url: '/user/category/list/playlist',
        method: 'get'
      })
      if (res.code === 200 || res.code === 1 || res.success) {
        categories.value = res.data || []
      }
    } catch (error) {
      console.error('加载分类失败:', error)
    }
  }
}

// 关闭创建歌单弹窗
const closeCreateDialog = () => {
  showCreateDialog.value = false
  createFormData.value = { name: '', description: '', categoryId: '' }
}

// 创建歌单
const handleCreatePlaylist = async () => {
  if (!createFormData.value.name.trim()) {
    alert('请输入歌单名称')
    return
  }
  
  if (!createFormData.value.categoryId) {
    alert('请选择歌单分类')
    return
  }
  
  try {
    const res = await playlistApi.createPlaylist({
      name: createFormData.value.name,
      description: createFormData.value.description || null,
      categoryId: createFormData.value.categoryId
    }, 1)
    
    if (res.code === 200 || res.code === 1 || res.success) {
      // 获取创建的歌单 ID
      const newPlaylistId = res.data
      
      // 如果当前有要收藏的歌曲，自动添加到新歌单
      if (currentCollectSong.value && newPlaylistId) {
        try {
          // 保存歌曲信息（在关闭弹窗前）
          const songInfo = { ...currentCollectSong.value }
          
          const addRes = await playlistApi.addSongToPlaylist(newPlaylistId, currentCollectSong.value.id)
          if (addRes.code === 200 || addRes.code === 1 || addRes.success) {
            toastRef.value.show('已收藏到歌单', 'success', 1500)
            // 更新歌曲数量
            userPlaylists.value.push({
              id: newPlaylistId,
              name: createFormData.value.name,
              cover: null,
              songCount: 1
            })
            // 关闭所有弹窗
            closeCreateDialog()
            closeCollectDialog()
            // 触发成功事件
            emit('success', { 
              playlist: {
                id: newPlaylistId,
                name: createFormData.value.name,
                cover: null,
                songCount: 1
              },
              song: songInfo 
            })
          } else {
            toastRef.value.show(addRes.msg || '歌曲添加失败', 'error', 2000)
          }
        } catch (error) {
          console.error('添加歌曲到歌单失败:', error)
          toastRef.value.show('添加歌曲失败，请重试', 'error', 2000)
        }
      } else {
        // 没有要收藏的歌曲，只是创建歌单
        toastRef.value.show('创建成功', 'success', 1500)
        // 重新加载用户歌单列表
        await loadUserPlaylists()
        closeCreateDialog()
      }
    } else {
      alert('创建失败：' + (res.message || '未知错误'))
    }
  } catch (error) {
    console.error('创建歌单失败:', error)
    alert('创建失败，请重试')
  }
}

// 暴露方法给父组件
defineExpose({
  open: (song) => {
    currentCollectSong.value = song
    showCollectDialog.value = true
    loadUserPlaylists()
  },
  close: closeCollectDialog
})
</script>

<style scoped>
/* 收藏弹窗遮罩 */
.collect-dialog-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.collect-dialog {
  background: white;
  border-radius: 12px;
  width: 420px;
  max-height: 80vh;
  overflow: hidden;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.15);
}

.collect-dialog .dialog-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 20px;
  border-bottom: 1px solid #f0f0f0;
}

.collect-dialog .dialog-header h3 {
  margin: 0;
  font-size: 16px;
  color: #333;
}

.collect-dialog .close-btn {
  font-size: 24px;
  color: #999;
  cursor: pointer;
  line-height: 1;
  transition: color 0.2s;
}

.collect-dialog .close-btn:hover {
  color: #333;
}

.collect-dialog .dialog-body {
  padding: 12px 0;
  max-height: 60vh;
  overflow-y: auto;
}

/* 创建新歌单按钮 */
.create-playlist-btn {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 20px;
  cursor: pointer;
  transition: background-color 0.2s;
}

.create-playlist-btn:hover {
  background-color: #f5f5f5;
}

.create-icon {
  width: 48px;
  height: 48px;
  background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.create-icon svg {
  width: 24px;
  height: 24px;
  color: white;
}

.create-playlist-btn span {
  font-size: 14px;
  color: #333;
}

/* 歌单选项 */
.playlist-option {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 20px;
  cursor: pointer;
  transition: background-color 0.2s;
}

.playlist-option:hover {
  background-color: #f5f5f5;
}

.playlist-cover-small {
  width: 48px;
  height: 48px;
  border-radius: 8px;
  overflow: hidden;
  flex-shrink: 0;
}

.playlist-cover-small img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.cover-placeholder {
  width: 100%;
  height: 100%;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  display: flex;
  align-items: center;
  justify-content: center;
}

.cover-placeholder svg {
  width: 24px;
  height: 24px;
}

.playlist-option-info {
  flex: 1;
  min-width: 0;
}

.playlist-option-name {
  font-size: 14px;
  color: #333;
  margin-bottom: 4px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.playlist-option-count {
  font-size: 12px;
  color: #999;
}

/* 创建歌单弹窗 */
.create-dialog-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1001;
}

.create-dialog {
  background: white;
  border-radius: 12px;
  width: 420px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.15);
}

.create-dialog .dialog-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 20px;
  border-bottom: 1px solid #f0f0f0;
}

.create-dialog .dialog-header h3 {
  margin: 0;
  font-size: 16px;
  color: #333;
}

.create-dialog .dialog-body {
  padding: 20px;
}

.form-item {
  margin-bottom: 16px;
}

.form-item label {
  display: block;
  font-size: 14px;
  color: #333;
  margin-bottom: 8px;
}

.required {
  color: #f5576c;
  margin-right: 4px;
}

.form-item input,
.form-item textarea,
.form-item select {
  width: 100%;
  padding: 8px 12px;
  border: 1px solid #ddd;
  border-radius: 6px;
  font-size: 14px;
  outline: none;
  transition: border-color 0.2s;
}

.form-item input:focus,
.form-item textarea:focus,
.form-item select:focus {
  border-color: #667eea;
}

.form-item textarea {
  resize: vertical;
  font-family: inherit;
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  padding: 16px 20px;
  border-top: 1px solid #f0f0f0;
}

.btn {
  padding: 8px 20px;
  border: none;
  border-radius: 6px;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-cancel {
  background: #f5f5f5;
  color: #666;
}

.btn-cancel:hover {
  background: #e5e5e5;
}

.btn-submit {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
}

.btn-submit:hover {
  opacity: 0.9;
  transform: translateY(-1px);
}

</style>
