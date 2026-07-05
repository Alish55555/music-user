<template>
  <div class="message-center-wrapper" @click.stop>
    <!-- 消息中心入口 -->
    <div class="message-center-entry" @click="toggleMessagePanel">
      <span class="envelope-icon">✉️</span>
      <span class="unread-badge" v-if="totalUnread > 0">{{ totalUnread }}</span>
    </div>

    <!-- 遮罩层 -->
    <div class="message-overlay" v-if="showPanel" @click="closePanel"></div>

    <!-- 消息中心面板（单面板切换） -->
    <div class="message-panel" v-if="showPanel" @click.stop>
      <!-- 面板头部 -->
      <div class="panel-header">
        <!-- 聊天页面时显示返回按钮 -->
        <button class="back-btn" v-if="currentConversation" @click="backToList">
          ←
        </button>
        <h3>{{ currentConversation ? currentConversation.otherUserNickname : '私信' }}</h3>
        <button class="close-btn" @click="closePanel">×</button>
      </div>
      
      <!-- 视图1：会话列表 -->
      <div class="conversation-list" v-if="!currentConversation">
        <div class="search-bar">
          <input 
            type="text" 
            v-model="searchKeyword" 
            placeholder="搜索联系人...">
        </div>
        
        <div v-if="loading" class="loading-state">加载中...</div>
        <div v-else-if="filteredConversations.length === 0" class="empty-state">
          <p>暂无消息</p>
        </div>
        
        <div class="conversation-item" 
             v-for="conv in filteredConversations" 
             :key="conv.id"
             @click="openConversation(conv)">
          <div class="avatar">
            <img :src="conv.otherUserAvatar || defaultAvatar" :alt="conv.otherUserNickname">
            <span class="online-dot" v-if="conv.online"></span>
          </div>
          <div class="info">
            <div class="header">
              <span class="nickname">{{ conv.otherUserNickname }}</span>
              <span class="time">{{ formatTime(conv.lastTime) }}</span>
            </div>
            <div class="last-message">
              <span class="content">{{ conv.lastMessage }}</span>
              <span class="unread" v-if="conv.unreadCount > 0">{{ conv.unreadCount }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 视图2：聊天页面 -->
      <div class="chat-view" v-else>
        <!-- 消息列表 -->
        <div class="message-list" ref="messageList">
          <div v-if="messageLoading" class="loading-state">加载中...</div>
          <div v-else-if="messages.length === 0" class="empty-state">
            <p>暂无消息</p>
          </div>
          
          <div class="message-item" 
               v-for="msg in messages" 
               :key="msg.id"
               :class="{ 'my-message': msg.senderId === currentUserId }">
            <div class="avatar" v-if="msg.senderId !== currentUserId">
              <img :src="msg.senderAvatar || defaultAvatar" :alt="msg.senderNickname">
            </div>
            <div class="message-content">
              <div class="sender-name" v-if="msg.senderId !== currentUserId">
                {{ msg.senderNickname }}
              </div>
              <div class="bubble">{{ msg.content }}</div>
              <div class="time">{{ formatMessageTime(msg.createTime) }}</div>
            </div>
            <div class="avatar" v-if="msg.senderId === currentUserId">
              <img :src="msg.senderAvatar || defaultAvatar" :alt="msg.senderNickname">
            </div>
          </div>
        </div>

        <!-- 输入框 -->
        <div class="message-input">
          <input 
            type="text" 
            v-model="messageContent"
            @keyup.enter="handleSendMessage"
            placeholder="说点什么吧..."
            maxlength="500">
          <span class="char-count">{{ messageContent.length }}/500</span>
          <button class="send-btn" 
                  @click="handleSendMessage" 
                  :disabled="!messageContent.trim()">
            发送
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, nextTick } from 'vue'
import wsChat from '@/utils/websocket.js'

// 动态获取后端基础路径
const getBaseURL = () => {
  if (import.meta.env.VITE_API_BASE_URL) {
    return import.meta.env.VITE_API_BASE_URL
  }
  const { protocol, hostname } = window.location
  return `${protocol}//${hostname}:8088`
}

const baseURL = getBaseURL()
import { getAvatarUrl } from '@/utils/imageHelper.js'
import { getCurrentUserProfile } from '@/http/api/user.js'
import { getCachedUserProfile } from '@/utils/userProfileCache.js'

const showPanel = ref(false)
const conversations = ref([])
const currentConversation = ref(null)
const messages = ref([])
const messageContent = ref('')
const searchKeyword = ref('')
const loading = ref(false)
const messageLoading = ref(false)
const currentUserId = ref(parseInt(localStorage.getItem('userId')) || 0)
const messageList = ref(null)

// 当前用户信息
const currentUserInfo = ref({
  nickname: localStorage.getItem('nickname') || '',
  avatar: localStorage.getItem('userAvatar') || ''
})

const defaultAvatar = 'https://cube.elemecdn.com/3/7c/3ea6beec64369c2642b92c6726f1epng.png'

// 防止重复请求的标志
let isLoadingProfile = false

// 加载当前用户信息（带缓存）
async function loadCurrentUserProfile() {
  // 如果正在加载，跳过
  if (isLoadingProfile) {
    console.log('⏭️ Message 跳过重复的用户信息加载请求')
    return
  }
  
  isLoadingProfile = true
  
  try {
    const data = await getCachedUserProfile(getCurrentUserProfile)
    
    if (data) {
      currentUserInfo.value = {
        nickname: data.nickname || '',
        avatar: getAvatarUrl(data.avatar)
      }
      // 缓存到 localStorage
      localStorage.setItem('nickname', currentUserInfo.value.nickname)
      localStorage.setItem('userAvatar', currentUserInfo.value.avatar)
    }
  } catch (error) {
    console.error('加载当前用户信息失败:', error)
    // 使用 localStorage 中的缓存数据
    currentUserInfo.value = {
      nickname: localStorage.getItem('nickname') || '',
      avatar: localStorage.getItem('userAvatar') || ''
    }
  } finally {
    isLoadingProfile = false
  }
}

// 计算总未读数
const totalUnread = computed(() => {
  return conversations.value.reduce((sum, conv) => sum + (conv.unreadCount || 0), 0)
})

// 过滤会话列表
const filteredConversations = computed(() => {
  if (!searchKeyword.value) return conversations.value
  return conversations.value.filter(conv => 
    conv.otherUserNickname?.toLowerCase().includes(searchKeyword.value.toLowerCase())
  )
})

// 切换面板显示
function toggleMessagePanel() {
  showPanel.value = !showPanel.value
  if (showPanel.value && !currentConversation.value) {
    loadConversations()
  }
}

// 关闭面板
function closePanel() {
  showPanel.value = false
  backToList()
}

// 加载会话列表
async function loadConversations() {
  if (loading.value) return
  
  loading.value = true
  try {
    const response = await fetch(`${baseURL}/user/chat/conversations`, {
      headers: {
        'token': localStorage.getItem('token')
      }
    })
    const result = await response.json()
    
    if (result.code === 200 || result.code === 1 || result.success) {
      conversations.value = (result.data || []).map(conv => ({
        ...conv,
        otherUserAvatar: getAvatarUrl(conv.otherUserAvatar),
        myUserAvatar: getAvatarUrl(conv.myUserAvatar)
      }))
    }
  } catch (error) {
    console.error('加载会话列表失败:', error)
  } finally {
    loading.value = false
  }
}

// 打开会话
async function openConversation(conv) {
  currentConversation.value = conv
  
  // 加载消息列表
  messageLoading.value = true
  try {
    const response = await fetch(
      `${baseURL}/user/chat/messages/${conv.id}?pageNum=1&pageSize=50`,
      {
        headers: {
          'token': localStorage.getItem('token')
        }
      }
    )
    const result = await response.json()
    
    if (result.code === 200 || result.code === 1 || result.success) {
      messages.value = (result.data || []).map(msg => ({
        ...msg,
        senderAvatar: getAvatarUrl(msg.senderAvatar)
      }))
    }
    
    // 标记为已读
    if (conv.unreadCount > 0) {
      await markAsRead(conv.id)
    }
    
    // 滚动到底部
    await nextTick()
    scrollToBottom()
  } catch (error) {
    console.error('加载消息失败:', error)
  } finally {
    messageLoading.value = false
  }
}

// 返回列表
function backToList() {
  currentConversation.value = null
  messages.value = []
  messageContent.value = ''
}

// 发送消息
async function handleSendMessage() {
  if (!messageContent.value.trim() || !currentConversation.value) return
  
  const content = messageContent.value.trim()
  const receiverId = currentConversation.value.otherUserId
  
  // 如果当前用户信息还没有，先加载
  if (!currentUserInfo.value.nickname || !currentUserInfo.value.avatar) {
    await loadCurrentUserProfile()
  }
  
  // 立即在前端显示消息（乐观更新）
  const newMessage = {
    id: Date.now(),
    conversationId: currentConversation.value.id,
    senderId: currentUserId.value,
    senderNickname: currentUserInfo.value.nickname || '我',
    senderAvatar: currentUserInfo.value.avatar || defaultAvatar,
    receiverId: receiverId,
    content: content,
    createTime: new Date().toISOString(),
    isRead: 0
  }
  messages.value.push(newMessage)
  
  // 清空输入框并滚动到底部
  messageContent.value = ''
  scrollToBottom()
  
  console.log('📤 立即展示消息')
  
  // 异步发送消息到后端（不阻塞UI，不处理结果）
  fetch(`${baseURL}/user/chat/send`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'token': localStorage.getItem('token')
    },
    body: JSON.stringify({
      receiverId: receiverId,
      content: content
    })
  }).catch(error => {
    console.error('❌ 消息发送异常:', error)
  })
}

// 处理接收到的新消息
function handleNewMessage(msg) {
  console.log('📩 收到新消息:', msg)
  
  // 处理不同类型的消息
  if (msg.type === 'CHAT_MESSAGE') {
    // 聊天消息类型
    handleChatMessage(msg)
  } else if (msg.conversationId) {
    // 旧格式：包含 conversationId
    handleOldFormatMessage(msg)
  } else {
    // 其他类型消息，刷新会话列表
    console.log('🔄 刷新会话列表')
    loadConversations()
  }
}

// 处理新格式的聊天消息
function handleChatMessage(msg) {
  // 检查是否正在与发送者聊天
  const isInCurrentChat = currentConversation.value && 
                          currentConversation.value.otherUserId === msg.senderId
  
  if (isInCurrentChat) {
    // 当前正在与该用户聊天，直接添加消息
    const newMsg = {
      id: msg.messageId || msg.id || Date.now(),
      conversationId: currentConversation.value.id,
      senderId: msg.senderId,
      senderNickname: msg.senderNickname || '未知用户',
      senderAvatar: getAvatarUrl(msg.senderAvatar),
      receiverId: currentUserId.value,
      content: msg.content,
      createTime: new Date(msg.timestamp || Date.now()).toISOString(),
      isRead: 1
    }
    messages.value.push(newMsg)
    scrollToBottom()
    console.log('✅ 消息已添加到聊天窗口')
  } else {
    // 不在当前会话，刷新会话列表以显示新消息提醒
    loadConversations()
    console.log('🔄 不在当前会话，刷新会话列表')
  }
}

// 处理旧格式的消息（包含 conversationId）
function handleOldFormatMessage(msg) {
  if (currentConversation.value && currentConversation.value.id === msg.conversationId) {
    // 当前正在聊天，直接添加消息
    const newMsg = {
      id: msg.messageId || msg.id || Date.now(),
      conversationId: msg.conversationId,
      senderId: msg.senderId,
      senderNickname: msg.senderNickname || '未知用户',
      senderAvatar: getAvatarUrl(msg.senderAvatar),
      receiverId: msg.receiverId,
      content: msg.content,
      createTime: new Date(msg.timestamp || Date.now()).toISOString(),
      isRead: 1
    }
    messages.value.push(newMsg)
    scrollToBottom()
  } else {
    // 不在当前会话，刷新会话列表
    loadConversations()
  }
}

// 标记已读
async function markAsRead(conversationId) {
  try {
    await fetch(`${baseURL}/user/chat/read/${conversationId}`, {
      method: 'POST',
      headers: {
        'token': localStorage.getItem('token')
      }
    })
  } catch (error) {
    console.error('标记已读失败:', error)
  }
}

// 滚动到底部
function scrollToBottom() {
  nextTick(() => {
    if (messageList.value) {
      messageList.value.scrollTop = messageList.value.scrollHeight
    }
  })
}

// 格式化时间
function formatTime(time) {
  if (!time) return ''
  const date = new Date(time)
  const now = new Date()
  const diff = now - date
  
  if (diff < 60000) return '刚刚'
  if (diff < 3600000) return `${Math.floor(diff / 60000)}分钟前`
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}小时前`
  
  return `${date.getMonth() + 1}-${date.getDate()}`
}

function formatMessageTime(time) {
  if (!time) return ''
  const date = new Date(time)
  return `${date.getHours()}:${String(date.getMinutes()).padStart(2, '0')}`
}

// 生命周期
onMounted(() => {
  // 加载当前用户信息
  loadCurrentUserProfile()
  // 注册消息处理器
  wsChat.onMessage(handleNewMessage)
})

onUnmounted(() => {
  // 组件卸载时不需要清理，wsChat 是全局单例
})

// 暴露方法给外部调用
defineExpose({
  loadConversations,
  toggleMessagePanel
})
</script>

<style scoped>
.message-center-wrapper {
  position: relative;
}

/* 消息中心入口 */
.message-center-entry {
  position: relative;
  cursor: pointer;
  padding: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.envelope-icon {
  font-size: 20px;
}

.unread-badge {
  position: absolute;
  top: 0;
  right: 0;
  background: #ff4757;
  color: white;
  border-radius: 50%;
  min-width: 18px;
  height: 18px;
  font-size: 11px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0 4px;
  font-weight: bold;
}

/* 消息面板（单面板） */
.message-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: transparent;
  z-index: 999;
}

.message-panel {
  position: fixed;
  right: 20px;
  top: 70px;
  width: 380px;
  height: 700px;
  background: white;
  border-radius: 12px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.15);
  display: flex;
  flex-direction: column;
  z-index: 1000;
  overflow: hidden;
}

.panel-header {
  display: flex;
  align-items: center;
  padding: 16px;
  border-bottom: 1px solid #e8e8e8;
  background: white;
  color: #333;
}

.panel-header h3 {
  flex: 1;
  margin: 0;
  text-align: center;
  font-size: 16px;
  font-weight: 600;
  color: #333;
}

.back-btn {
  width: 32px;
  height: 32px;
  border: none;
  background: #f5f5f5;
  cursor: pointer;
  font-size: 20px;
  color: #666;
  border-radius: 6px;
  transition: all 0.3s;
}

.back-btn:hover {
  background: #e8e8e8;
}

.close-btn {
  width: 32px;
  height: 32px;
  border: none;
  background: #f5f5f5;
  cursor: pointer;
  font-size: 20px;
  color: #666;
  border-radius: 6px;
  transition: all 0.3s;
}

.close-btn:hover {
  background: #e8e8e8;
}

/* 搜索栏 */
.search-bar {
  padding: 12px;
  border-bottom: 1px solid #f0f0f0;
}

.search-bar input {
  width: 100%;
  padding: 8px 12px;
  border: 1px solid #e8e8e8;
  border-radius: 20px;
  outline: none;
  font-size: 14px;
  transition: border-color 0.3s;
}

.search-bar input:focus {
  border-color: #667eea;
}

/* 会话列表 */
.conversation-list {
  flex: 1;
  overflow-y: auto;
}

.conversation-item {
  display: flex;
  padding: 12px;
  cursor: pointer;
  border-bottom: 1px solid #f0f0f0;
  transition: background 0.2s;
}

.conversation-item:hover {
  background: #f5f5f5;
}

.conversation-item .avatar {
  position: relative;
  width: 48px;
  height: 48px;
  margin-right: 12px;
  flex-shrink: 0;
}

.conversation-item .avatar img {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  object-fit: cover;
}

.online-dot {
  position: absolute;
  bottom: 0;
  right: 0;
  width: 12px;
  height: 12px;
  background: #52c41a;
  border: 2px solid white;
  border-radius: 50%;
}

.conversation-item .info {
  flex: 1;
  min-width: 0;
}

.conversation-item .header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 4px;
}

.conversation-item .nickname {
  font-size: 14px;
  font-weight: 600;
  color: #333;
}

.conversation-item .time {
  font-size: 12px;
  color: #999;
}

.conversation-item .last-message {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.conversation-item .content {
  flex: 1;
  font-size: 13px;
  color: #666;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.conversation-item .unread {
  background: #ff4757;
  color: white;
  border-radius: 10px;
  min-width: 18px;
  height: 18px;
  font-size: 11px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0 5px;
  margin-left: 8px;
  font-weight: bold;
}

/* 聊天视图 */
.chat-view {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
}

.message-list {
  flex: 1;
  overflow-y: auto;
  padding: 16px;
  background: #f7f7f7;
}

.message-item {
  display: flex;
  margin-bottom: 16px;
  align-items: flex-start;
}

.message-item.my-message {
  justify-content: flex-end;
}

.message-item .avatar {
  width: 36px;
  height: 36px;
  margin: 0 8px;
  flex-shrink: 0;
}

.message-item .avatar img {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  object-fit: cover;
}

.message-content {
  max-width: 70%;
  display: flex;
  flex-direction: column;
}

.message-item.my-message .message-content {
  align-items: flex-end;
  order: 1; /* 消息框在左 */
}

.message-item.my-message .avatar {
  order: 2; /* 头像在右 */
}

.message-item:not(.my-message) .message-content {
  align-items: flex-start;
}

.message-item .sender-name {
  font-size: 12px;
  color: #999;
  margin-bottom: 4px;
}

.message-item .bubble {
  background: white;
  padding: 8px 12px;
  border-radius: 8px;
  max-width: 250px;
  word-wrap: break-word;
  font-size: 14px;
  line-height: 1.5;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.1);
}

.message-item.my-message .bubble {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
}

.message-item .time {
  font-size: 11px;
  color: #999;
  margin-top: 4px;
}

/* 输入框 */
.message-input {
  display: flex;
  align-items: center;
  padding: 12px;
  background: white;
  border-top: 1px solid #e8e8e8;
}

.message-input input {
  flex: 1;
  padding: 8px 12px;
  border: 1px solid #e8e8e8;
  border-radius: 20px;
  outline: none;
  font-size: 14px;
  transition: border-color 0.3s;
}

.message-input input:focus {
  border-color: #667eea;
}

.char-count {
  font-size: 11px;
  color: #999;
  margin: 0 8px;
}

.send-btn {
  padding: 8px 20px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  border: none;
  border-radius: 20px;
  cursor: pointer;
  font-size: 14px;
  transition: all 0.3s;
}

.send-btn:hover:not(:disabled) {
  transform: scale(1.05);
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.3);
}

.send-btn:disabled {
  background: #ccc;
  cursor: not-allowed;
}

/* 空状态 */
.empty-state {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 200px;
  color: #999;
}

.empty-state p {
  font-size: 14px;
}
</style>

/* 加载状态 */
.loading-state {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100px;
  color: #999;
  font-size: 14px;
}