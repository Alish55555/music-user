<template>
  <div class="user-playlist-section">
    <div class="section-title-with-action">
      <span class="section-title-left">
        <span>创建的歌单({{ playlists.length }})</span>
        <span 
          :class="['arrow-icon', { collapsed: !isExpanded }]" 
          @click="toggleExpand"
        >
          ▼
        </span>
      </span>
      <div class="action-icons">
        <span class="action-icon" @click="showCreateDialog" title="创建歌单">+</span>
      </div>
    </div>

    <div v-if="isExpanded" class="playlist-items">
      <div 
        v-for="playlist in playlists" 
        :key="playlist.id"
        :class="['playlist-item', { active: route.path === `/playlist-detail/${playlist.id}` }]"
        @click="handlePlaylistClick(playlist)"
        @contextmenu.prevent="handleContextMenu($event, playlist)"
      >
        <div class="playlist-cover-wrapper">
          <img 
            v-if="playlist.cover"
            :src="getImageUrl(playlist.cover)" 
            :alt="playlist.name"
            class="playlist-cover"
          />
          <div v-else class="playlist-cover-default">
            <svg viewBox="0 0 24 24" class="music-icon">
              <path d="M12 3v10.55A4 4 0 1 0 14 17V7h4V3h-6z" />
              <path d="M17 11v6.55A4 4 0 1 0 19 21v-6.55a4 4 0 1 0-2 0z" />
              <path d="M7 7v6.55A4 4 0 1 0 9 17V7a4 4 0 1 0-2 0z" />
            </svg>
          </div>
          <div v-if="playlist.privacy" class="privacy-badge">
            <span class="lock-icon">🔒</span>
          </div>
        </div>
        <div class="playlist-info">
          <span class="playlist-name">{{ playlist.name }}</span>
        </div>
      </div>

      <!-- 空状态 -->
      <div v-if="playlists.length === 0" class="empty-state">
        <p>还没有创建歌单</p>
      </div>
    </div>

    <!-- 右键菜单 -->
    <div 
      v-if="contextMenu.visible" 
      class="context-menu"
      :style="{ top: contextMenu.y + 'px', left: contextMenu.x + 'px' }"
    >
      <div class="context-menu-item" @click="editPlaylist">
        <span class="menu-icon">✏️</span>
        <span>编辑歌单</span>
      </div>
      <div class="context-menu-item danger" @click="deletePlaylist">
        <span class="menu-icon">🗑️</span>
        <span>删除歌单</span>
      </div>
    </div>

    <!-- 创建/编辑歌单对话框 -->
    <div v-if="dialogVisible" class="dialog-overlay" @click.self="closeDialog">
      <div class="dialog">
        <div class="dialog-header">
          <h3>{{ isEditMode ? '编辑歌单' : '创建歌单' }}</h3>
          <span class="close-btn" @click="closeDialog">×</span>
        </div>
        <div class="dialog-body">
          <div class="form-item">
            <label><span class="required">*</span>歌单名称</label>
            <input 
              v-model="formData.name" 
              type="text" 
              placeholder="请输入歌单名称"
              @keyup.enter="handleSubmit"
            />
          </div>
          <div class="form-item">
            <label>简介（可选）</label>
            <textarea 
              v-model="formData.description" 
              placeholder="请输入歌单简介"
              rows="3"
            ></textarea>
          </div>
          <div class="form-item">
            <label><span class="required">*</span>歌单分类</label>
            <select v-model="formData.categoryId">
              <option value="">请选择分类</option>
              <option v-for="category in categories" :key="category.id" :value="category.id">
                {{ category.name }}
              </option>
            </select>
          </div>
          <div v-if="!isEditMode" class="form-item checkbox-item">
            <label class="checkbox-label">
              <input type="checkbox" v-model="formData.isPrivate" />
              <span>设为隐私歌单</span>
            </label>
          </div>
        </div>
        <div class="dialog-footer">
          <button class="btn btn-cancel" @click="closeDialog">取消</button>
          <button class="btn btn-submit" @click="handleSubmit">确定</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import playlistApi from '@/http/api/playlist'
import request from '@/http/request.js'
import { getImageUrl } from '@/utils/imageHelper'

const route = useRoute()
const router = useRouter()
const playlists = ref([])
const isExpanded = ref(true)
const categories = ref([])

// 右键菜单状态
const contextMenu = ref({
  visible: false,
  x: 0,
  y: 0,
  playlist: null
})

// 对话框状态
const dialogVisible = ref(false)
const isEditMode = ref(false)
const formData = ref({
  id: null,
  name: '',
  description: '',
  categoryId: '',
  isPrivate: false
})

// 加载歌单分类
const loadCategories = async () => {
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

// 切换展开/收起
const toggleExpand = () => {
  isExpanded.value = !isExpanded.value
}

// 加载用户创建的歌单列表
const loadUserPlaylists = async () => {
  try {
    const res = await playlistApi.getUserPlaylists()
    console.log('📋 用户歌单列表 API 响应:', res)
    
    if (res.code === 200 || res.code === 1 || res.success) {
      // 兼容分页数据结构 { records: [...] } 或直接数组
      const records = res.data?.records || res.data || []
      playlists.value = records.map(item => ({
        id: item.id,
        name: item.name || item.title,
        cover: item.cover,
        songCount: item.songCount || 0,
        status: item.status,
        description: item.description,
        categoryId: item.categoryId,
        categoryName: item.categoryName
      }))
      console.log('✅ 用户歌单列表加载成功，共', playlists.value.length, '个歌单')
    }
  } catch (error) {
    console.error('❌ 加载用户歌单列表失败:', error)
  }
}

// 点击歌单
const handlePlaylistClick = (playlist) => {
  console.log('点击歌单:', playlist)
  router.push({
    path: `/playlist-detail/${playlist.id}`,
    query: { 
      name: playlist.name,
      isMine: 'true'  // 标记为用户自己的歌单
    }
  })
}

// 显示创建歌单对话框
const showCreateDialog = async () => {
  isEditMode.value = false
  formData.value = { id: null, name: '', description: '', categoryId: '', isPrivate: false }
  dialogVisible.value = true
  // 点击新增时加载分类
  await loadCategories()
}

// 处理右键菜单
const handleContextMenu = (event, playlist) => {
  event.preventDefault()
  contextMenu.value = {
    visible: true,
    x: event.clientX,
    y: event.clientY,
    playlist: playlist
  }
}

// 编辑歌单
const editPlaylist = async () => {
  const playlist = contextMenu.value.playlist
  if (!playlist) return
  
  isEditMode.value = true
  
  // 确保分类列表已加载
  if (categories.value.length === 0) {
    await loadCategories()
  }
  
  // 根据后端返回的分类名称查找对应的 categoryId
  let categoryId = ''
  if (playlist.categoryName && categories.value.length > 0) {
    const foundCategory = categories.value.find(c => String(c.id) === String(playlist.categoryId) || c.name === playlist.categoryName)
    if (foundCategory) {
      categoryId = foundCategory.id
    }
  }
  
  console.log('编辑歌单 - 原始数据:', playlist)
  console.log('编辑歌单 - 分类列表:', categories.value)
  console.log('编辑歌单 - 查找到的 categoryId:', categoryId)
  
  formData.value = {
    id: playlist.id,
    name: playlist.name,
    description: playlist.description || '',
    categoryId: categoryId,
    isPrivate: playlist.status === 0
  }
  dialogVisible.value = true
  contextMenu.value.visible = false
}

// 删除歌单
const deletePlaylist = async () => {
  const playlist = contextMenu.value.playlist
  if (!playlist) return
  
  if (!confirm(`确定要删除歌单「${playlist.name}」吗？`)) {
    return
  }
  
  try {
    const res = await playlistApi.deletePlaylist(playlist.id)
    if (res.code === 200 || res.code === 1 || res.success) {
      alert('删除成功')
      // 重新加载歌单列表
      await loadUserPlaylists()
      // 如果删除的是当前选中的歌单，跳转到推荐页
      if (route.path === `/playlist-detail/${playlist.id}`) {
        router.push('/recommend')
      }
    } else {
      alert('删除失败：' + (res.message || '未知错误'))
    }
  } catch (error) {
    console.error('❌ 删除歌单失败:', error)
    alert('删除失败：' + error.message)
  }
  
  contextMenu.value.visible = false
}

// 提交表单（创建或编辑）
const handleSubmit = async () => {
  if (!formData.value.name.trim()) {
    alert('请输入歌单名称')
    return
  }
  
  // 创建歌单时必须选择分类
  if (!isEditMode.value && !formData.value.categoryId) {
    alert('请选择歌单分类')
    return
  }
  
  try {
    if (isEditMode.value) {
      // 编辑歌单
      const res = await playlistApi.updatePlaylist({
        id: formData.value.id,
        name: formData.value.name,
        description: formData.value.description || null,
        categoryId: formData.value.categoryId || null
      })
      
      if (res.code === 200 || res.code === 1 || res.success) {
        alert('修改成功')
        await loadUserPlaylists()
        closeDialog()
      } else {
        alert('修改失败：' + (res.message || '未知错误'))
      }
    } else {
      // 创建歌单
      const status = formData.value.isPrivate ? 0 : 1
      const res = await playlistApi.createPlaylist({
        name: formData.value.name,
        description: formData.value.description || null,
        categoryId: formData.value.categoryId || null
      }, status)
      
      if (res.code === 200 || res.code === 1 || res.success) {
        alert('创建成功')
        await loadUserPlaylists()
        closeDialog()
      } else {
        alert('创建失败：' + (res.message || '未知错误'))
      }
    }
  } catch (error) {
    console.error('❌ 操作失败:', error)
    alert('操作失败：' + error.message)
  }
}

// 关闭对话框
const closeDialog = () => {
  dialogVisible.value = false
  formData.value = { id: null, name: '', description: '', categoryId: '', isPrivate: false }
}

// 点击其他地方关闭右键菜单
const handleClickOutside = () => {
  contextMenu.value.visible = false
}

// 组件挂载时检查登录状态并加载数据
onMounted(() => {
  // 如果已登录，加载用户歌单列表
  if (localStorage.getItem('token')) {
    loadUserPlaylists()
  }
  
  document.addEventListener('click', handleClickOutside)
  
  // 监听登录成功事件，登录后才加载用户歌单列表
  window.addEventListener('login-status-changed', loadUserPlaylists)
})

onUnmounted(() => {
  document.removeEventListener('click', handleClickOutside)
  window.removeEventListener('login-status-changed', loadUserPlaylists)
})
</script>

<style scoped>
.user-playlist-section {
  padding-bottom: 16px;
}

.section-title-with-action {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 13px;
  color: #999;
  padding: 8px 20px;
  font-weight: 500;
}

.section-title-left {
  display: flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  user-select: none;
}

.section-title-left:hover {
  color: #666;
}

.arrow-icon {
  font-size: 10px;
  transition: transform 0.3s;
  display: inline-block;
}

.arrow-icon.collapsed {
  transform: rotate(-90deg);
}

.action-icons {
  display: flex;
  gap: 8px;
}

.action-icon {
  cursor: pointer;
  font-size: 16px;
  color: #999;
  width: 20px;
  height: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  transition: all 0.3s;
}

.action-icon:hover {
  background-color: #e0e0e0;
  color: #666;
}

.playlist-items {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 0 12px;
}

.playlist-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 6px 8px;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;
  background: transparent;
}

.playlist-item:hover {
  background-color: rgba(255, 77, 77, 0.1);
}

.playlist-item.active {
  background: linear-gradient(135deg, #ff4d4d 0%, #ff6b6b 100%);
}

.playlist-item.active .playlist-name {
  color: #fff;
}

.playlist-cover-wrapper {
  position: relative;
  width: 40px;
  height: 40px;
  flex-shrink: 0;
  border-radius: 6px;
  overflow: hidden;
}

.playlist-cover {
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: 6px;
}

.playlist-cover-default {
  width: 100%;
  height: 100%;
  background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 2px 8px rgba(240, 147, 251, 0.3);
}

.playlist-cover-default .music-icon {
  width: 24px;
  height: 24px;
  fill: white;
  filter: drop-shadow(0 1px 2px rgba(0, 0, 0, 0.1));
}

.privacy-badge {
  position: absolute;
  top: 0;
  right: 0;
  background: rgba(0, 0, 0, 0.5);
  border-radius: 0 6px 0 6px;
  padding: 2px;
}

.lock-icon {
  font-size: 10px;
}

.playlist-info {
  flex: 1;
  overflow: hidden;
}

.playlist-name {
  font-size: 14px;
  color: #333;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  display: block;
}

.empty-state {
  text-align: center;
  padding: 20px;
  color: #999;
  font-size: 13px;
}

/* 右键菜单 */
.context-menu {
  position: fixed;
  background: white;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  padding: 6px 0;
  z-index: 2000;
  min-width: 120px;
}

.context-menu-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 16px;
  cursor: pointer;
  font-size: 13px;
  color: #333;
  transition: all 0.2s;
}

.context-menu-item:hover {
  background-color: #f5f5f5;
}

.context-menu-item.danger {
  color: #ff4d4f;
}

.context-menu-item.danger:hover {
  background-color: #fff1f0;
}

.menu-icon {
  font-size: 14px;
}

/* 对话框遮罩 */
.dialog-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 3000;
}

.dialog {
  background: white;
  border-radius: 12px;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.2);
  width: 400px;
  max-width: 90%;
}

.dialog-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 20px;
  border-bottom: 1px solid #f0f0f0;
}

.dialog-header h3 {
  margin: 0;
  font-size: 16px;
  color: #333;
}

.close-btn {
  font-size: 24px;
  color: #999;
  cursor: pointer;
  line-height: 1;
  transition: color 0.2s;
}

.close-btn:hover {
  color: #333;
}

.dialog-body {
  padding: 20px;
}

.form-item {
  margin-bottom: 16px;
}

.form-item:last-child {
  margin-bottom: 0;
}

.form-item label {
  display: block;
  font-size: 13px;
  color: #666;
  margin-bottom: 6px;
}

.required {
  color: #ff4d4f;
  margin-right: 4px;
}

.form-item input {
  width: 100%;
  padding: 8px 12px;
  border: 1px solid #e0e0e0;
  border-radius: 6px;
  font-size: 14px;
  outline: none;
  transition: border-color 0.2s;
}

.form-item input:focus {
  border-color: #ff4d4f;
}

.form-item textarea,
.form-item select {
  width: 100%;
  padding: 8px 12px;
  border: 1px solid #e0e0e0;
  border-radius: 6px;
  font-size: 14px;
  outline: none;
  transition: border-color 0.2s;
  resize: vertical;
  font-family: inherit;
}

.form-item textarea:focus,
.form-item select:focus {
  border-color: #ff4d4f;
}

.checkbox-item {
  margin-bottom: 0;
}

.checkbox-label {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  font-size: 14px;
  color: #666;
  user-select: none;
}

.checkbox-label input[type="checkbox"] {
  width: 16px;
  height: 16px;
  cursor: pointer;
  accent-color: #ff4d4f;
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  padding: 12px 20px;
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
  background: #e8e8e8;
}

.btn-submit {
  background: linear-gradient(135deg, #ff4d4d 0%, #ff6b6b 100%);
  color: white;
}

.btn-submit:hover {
  transform: scale(1.02);
  box-shadow: 0 4px 12px rgba(255, 77, 77, 0.3);
}
</style>
