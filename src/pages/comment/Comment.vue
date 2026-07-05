<template>
  <div class="comment-page">
    <!-- 歌曲信息区 -->
    <div class="song-info" v-if="songInfo">
      <div class="song-cover">
        <img v-if="songInfo.cover" :src="songInfo.cover" alt="歌曲封面" />
        <span v-else>🎵</span>
      </div>
      <div class="song-details">
        <h2 class="song-title">{{ songInfo.title }}</h2>
        <p class="song-artist">{{ songInfo.artist }}</p>
      </div>
    </div>

    <!-- 评论区标题 -->
    <div class="comment-header">
      <h3>全部评论 <span class="count">{{ commentCount }}</span></h3>
    </div>

    <!-- 发布评论框 -->
    <div class="comment-input-box">
      <textarea
        v-model="commentContent"
        placeholder="说点什么吧"
        maxlength="140"
        @input="handleInput"
      ></textarea>
      <div class="input-footer">
        <span class="char-count">{{ commentContent.length }}/140</span>
        <div class="toolbar">
          <button class="icon-btn">#</button>
          <button class="icon-btn">@</button>
          <button class="icon-btn">☺</button>
          <button class="publish-btn" @click="handlePublish">发布</button>
        </div>
      </div>
    </div>

    <!-- 评论列表 -->
    <div class="comment-list" ref="commentListRef">
      <div class="section-title">精彩评论</div>
      
      <div
        v-for="comment in commentList"
        :key="comment.id"
        class="comment-item"
        @mouseenter="handleCommentHover(comment)"
        @mouseleave="handleCommentLeave(comment)"
      >
        <div class="comment-avatar">
          <img :src="comment.avatar || defaultAvatar" :alt="comment.nickname" />
        </div>
        <div class="comment-content">
          <div class="comment-header-row">
            <span class="nickname">{{ comment.nickname }}</span>
            <span v-if="comment.isVip" class="vip-tag">VIP</span>
          </div>
          <div class="comment-text">{{ comment.content }}</div>
          <div class="comment-footer">
            <span class="time">{{ formatTime(comment.createTime) }}</span>
            <div class="actions">
              <span v-if="comment.isHovered && comment.isMyComment" class="action-item delete-btn" @click="handleDeleteComment(comment)">
                <svg class="delete-icon" viewBox="0 0 24 24" fill="none" stroke="#ff4757" stroke-width="2">
                  <path d="M3 6h18M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2M10 11v6M14 11v6"/>
                </svg>
              </span>
              <span v-else-if="comment.isHovered" class="action-item report-btn" @click="handleReportComment(comment)">
                <svg class="report-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/>
                  <line x1="4" y1="22" x2="4" y2="15"/>
                </svg>
              </span>
              <span class="action-item like-btn" @click="handleLike(comment)">
                <svg class="heart-icon" :class="{ 'liked': comment.isLiked }" viewBox="0 0 24 24" :fill="comment.isLiked ? '#ff4757' : 'none'" stroke="currentColor" stroke-width="2">
                  <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
                </svg>
                <span class="like-count">{{ formatLikeCount(comment.likeCount) }}</span>
              </span>
              <span class="action-item reply-btn" @click="handleReply(comment, comment)">
                <svg class="reply-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>
                </svg>
                <span class="action-text">回复</span>
              </span>
            </div>
          </div>
          
          <!-- 子评论列表 -->
          <div v-if="comment.showReplies && comment.replies.length > 0" class="replies-list">
            <div 
              v-for="reply in comment.replies" 
              :key="reply.id" 
              class="reply-item"
              @mouseenter="handleReplyHover(reply)"
              @mouseleave="handleReplyLeave(reply)"
            >
              <div class="reply-avatar">
                <img :src="reply.avatar" :alt="reply.nickname" />
              </div>
              <div class="reply-content">
                <div class="reply-header">
                  <span class="nickname">{{ reply.nickname }}</span>
                  <span v-if="reply.replyToNickname" class="reply-to">回复 <span class="nickname">{{ reply.replyToNickname }}</span></span>
                  <span v-if="reply.isVip" class="vip-tag">VIP</span>
                </div>
                <div class="reply-text">{{ reply.content }}</div>
                <div class="reply-footer">
                  <span class="time">{{ formatTime(reply.createTime) }}</span>
                  <div class="actions">
                    <span v-if="reply.isHovered && reply.isMyComment" class="action-item delete-btn" @click="handleDeleteReply(reply, comment)">
                      <svg class="delete-icon" viewBox="0 0 24 24" fill="none" stroke="#ff4757" stroke-width="2">
                        <path d="M3 6h18M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2M10 11v6M14 11v6"/>
                      </svg>
                    </span>
                    <span v-else-if="reply.isHovered" class="action-item report-btn" @click="handleReportReply(reply, comment)">
                      <svg class="report-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/>
                        <line x1="4" y1="22" x2="4" y2="15"/>
                      </svg>
                    </span>
                    <span class="action-item like-btn" @click="handleLike(reply)">
                      <svg class="heart-icon" :class="{ 'liked': reply.isLiked }" viewBox="0 0 24 24" :fill="reply.isLiked ? '#ff4757' : 'none'" stroke="currentColor" stroke-width="2">
                        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
                      </svg>
                      <span class="like-count">{{ formatLikeCount(reply.likeCount) }}</span>
                    </span>
                    <span class="action-item reply-btn" @click="handleReply(reply, comment)">
                      <svg class="reply-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>
                      </svg>
                      <span class="action-text">回复</span>
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
          
          <!-- 展开/收起回复按钮（放在最后） -->
          <div v-if="comment.replyCount > 0" class="reply-toggle">
            <span 
              v-if="!comment.showReplies" 
              class="expand-btn" 
              @click="toggleReplies(comment)"
            >
              展开{{ comment.replyCount }}条回复 ↓
            </span>
            <span 
              v-else-if="!comment.noMoreReplies" 
              class="expand-btn" 
              @click="loadMoreReplies(comment)"
            >
              继续展开 ↓
            </span>
            <span v-else class="collapse-btn" @click="toggleReplies(comment)">
              收起 ↑
            </span>
          </div>
        </div>
      </div>

      <!-- 加载状态 -->
      <div v-if="loading" class="loading">加载中...</div>
      <div v-if="noMore && commentList.length > 0" class="no-more">
        没有更多评论了
      </div>
      <div v-if="!loading && commentList.length === 0" class="empty">
        暂无评论，快来抢沙发吧~
      </div>
    </div>

    <!-- 回复评论弹窗 -->
    <div v-if="showReplyDialog" class="reply-dialog-overlay" @click.self="closeReplyDialog">
      <div class="reply-dialog-content">
        <div class="dialog-header">
          <h3>回复评论</h3>
          <button class="close-btn" @click="closeReplyDialog">×</button>
        </div>
        
        <div class="dialog-body">
          <textarea
            v-model="replyContent"
            :placeholder="`回复 ${replyToComment?.nickname}:`"
            maxlength="140"
            @input="(e) => { if (replyContent.length > 140) replyContent = replyContent.slice(0, 140) }"
          ></textarea>
          <div class="dialog-footer">
            <span class="char-count">{{ replyContent.length }}/140</span>
            <div class="toolbar">
              <button class="icon-btn">#</button>
              <button class="icon-btn">@</button>
              <button class="icon-btn">☺</button>
            </div>
          </div>
        </div>
        
        <button class="submit-btn" @click="handleReplySubmit">回复</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { useRoute } from 'vue-router'
import commentApi from '@/http/api/comment.js'
import commentLikeApi from '@/http/api/commentLike.js'
import { getCommentAvatarUrl } from '@/utils/imageHelper.js'

const route = useRoute()

// 状态定义
const songId = ref(null)
const songInfo = ref(null)
const commentCount = ref(0)
const commentList = ref([])
const currentPage = ref(1)
const pageSize = ref(10)
const loading = ref(false)
const noMore = ref(false)
const commentContent = ref('')
const replyDialogVisible = ref(false)
const currentReplyComment = ref(null)
const commentListRef = ref(null)
const defaultAvatar = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMDI0IDEwMjQiPjxwYXRoIGQ9Ik01MTIgNTEyYzEwNi4wMzkgMCAxOTItODUuOTYxIDE5Mi0xOTJzLTg1Ljk2MS0xOTItMTkyLTE5Mi0xOTIgODUuOTYxLTE5MiAxOTIgODUuOTYxIDE5MiAxOTIgMTkyem0wIDg1LjMzM2MtMTUzLjYgMC00NjkuMzMzIDc0LjY2Ny00NjkuMzMzIDIyNHY0Mi42NjdoOTM4LjY2NnYtNDIuNjY3YzAtMTQ5LjMzMy0zMTUuNzMzLTIyNC00NjkuMzMzLTIyNHoiIGZpbGw9IiNjY2MiLz48L3N2Zz4='

// 回复弹窗相关
const showReplyDialog = ref(false)
const replyToComment = ref(null)
const replyContent = ref('')

// 批量加载点赞状态的并发控制
const MAX_CONCURRENT_REQUESTS = 5

// 初始化加载
onMounted(() => {
  // 从路由参数获取歌曲ID
  songId.value = parseInt(route.params.songId)
  
  // 从路由query获取歌曲信息（可选）
  if (route.query.songTitle) {
    songInfo.value = {
      title: route.query.songTitle,
      artist: route.query.songArtist || '',
      cover: route.query.songCover || ''
    }
  }
  
  loadComments()
  
  // 监听滚动容器（Main.vue 的 .content-area）
  const contentArea = document.querySelector('.content-area')
  if (contentArea) {
    contentArea.addEventListener('scroll', handleScroll)
  }
})

// 加载评论列表
const loadComments = async () => {
  if (loading.value || noMore.value) return
  
  loading.value = true
  try {
    const response = await commentApi.getCommentPage({
      songId: songId.value,
      current: currentPage.value,
      size: pageSize.value,
      parentId: null // null 查询楼主评论，有值查询子评论
    })

    if (response.code === 200 || response.code === 1 || response.success) {
      const data = response.data
      
      // 处理评论数据，拼接头像URL
      const records = (data.records || []).map(comment => ({
        ...comment,
        avatar: getCommentAvatarUrl(comment.avatar),
        replyCount: 0, // 子评论数量
        showReplies: false, // 是否展开回复
        replies: [], // 子评论列表
        replyPage: 1, // 子评论页码
        noMoreReplies: false // 是否还有更多回复
      }))
      
      // 首次加载时设置总数
      if (currentPage.value === 1) {
        commentCount.value = data.total || 0
        commentList.value = records
      } else {
        // 滚动加载时追加数据
        commentList.value = [...commentList.value, ...records]
      }

      // 判断是否还有更多数据
      if (commentList.value.length >= (data.total || 0)) {
        noMore.value = true
      }
      
      // 批量加载点赞状态
      await loadLikeStatuses()
      // 批量加载回复数量
      await loadReplyCounts(records)
    }
  } catch (error) {
    console.error('加载评论失败:', error)
  } finally {
    loading.value = false
  }
}

// 防抖定时器
let scrollTimer = null

// 鼠标悬停检查是否是自己的评论
const handleCommentHover = async (comment) => {
  comment.isHovered = true
  
  // 如果已经检查过，不再重复请求
  if (comment.isMyCommentChecked) return
  
  const token = localStorage.getItem('token')
  if (!token) {
    comment.isMyComment = false
    comment.isMyCommentChecked = true
    return
  }
  
  try {
    const response = await commentApi.isMineComment(comment.id)
    if (response.code === 200 || response.code === 1 || response.success) {
      comment.isMyComment = response.data === true
    } else {
      comment.isMyComment = false
    }
  } catch (error) {
    console.error('检查评论归属失败:', error)
    comment.isMyComment = false
  }
  comment.isMyCommentChecked = true
}

// 鼠标离开隐藏操作按钮
const handleCommentLeave = (comment) => {
  comment.isHovered = false
}

// 鼠标悬停检查回复是否是自己的
const handleReplyHover = async (reply) => {
  reply.isHovered = true
  
  // 如果已经检查过，不再重复请求
  if (reply.isMyCommentChecked) return
  
  const token = localStorage.getItem('token')
  if (!token) {
    reply.isMyComment = false
    reply.isMyCommentChecked = true
    return
  }
  
  try {
    const response = await commentApi.isMineComment(reply.id)
    if (response.code === 200 || response.code === 1 || response.success) {
      reply.isMyComment = response.data === true
    } else {
      reply.isMyComment = false
    }
  } catch (error) {
    console.error('检查回复归属失败:', error)
    reply.isMyComment = false
  }
  reply.isMyCommentChecked = true
}

// 鼠标离开隐藏回复操作按钮
const handleReplyLeave = (reply) => {
  reply.isHovered = false
}

// 删除主评论
const handleDeleteComment = async (comment) => {
  if (!confirm('确定要删除这条评论吗？')) return
  
  try {
    const response = await commentApi.deleteComment(comment.id)
    if (response.code === 200 || response.code === 1 || response.success) {
      // 从列表中移除
      commentList.value = commentList.value.filter(c => c.id !== comment.id)
      commentCount.value--
      alert('删除成功')
    } else {
      alert('删除失败：' + (response.message || '未知错误'))
    }
  } catch (error) {
    console.error('删除评论失败:', error)
    alert('删除失败，请重试')
  }
}

// 删除回复
const handleDeleteReply = async (reply, parentComment) => {
  if (!confirm('确定要删除这条回复吗？')) return
  
  try {
    const response = await commentApi.deleteComment(reply.id)
    if (response.code === 200 || response.code === 1 || response.success) {
      // 从父评论的回复列表中移除
      parentComment.replies = parentComment.replies.filter(r => r.id !== reply.id)
      parentComment.replyCount--
      alert('删除成功')
    } else {
      alert('删除失败：' + (response.message || '未知错误'))
    }
  } catch (error) {
    console.error('删除回复失败:', error)
    alert('删除失败，请重试')
  }
}

// 举报主评论
const handleReportComment = (comment) => {
  if (confirm('确定要举报这条评论吗？')) {
    alert('举报已提交，我们会尽快处理')
  }
}

// 举报回复
const handleReportReply = (reply, parentComment) => {
  if (confirm('确定要举报这条回复吗？')) {
    alert('举报已提交，我们会尽快处理')
  }
}

// 滚动事件处理（带防抖）
const handleScroll = (event) => {
  if (scrollTimer) return
  
  scrollTimer = setTimeout(() => {
    scrollTimer = null
    
    const scrollContainer = event.target
    const scrollTop = scrollContainer.scrollTop
    const scrollHeight = scrollContainer.scrollHeight
    const clientHeight = scrollContainer.clientHeight
    
    // 播放器高度约90px，再加10px边距，距离底部100px时触发
    const triggerDistance = 100
    
    // 判断是否滚动到底部
    if (scrollHeight - scrollTop - clientHeight < triggerDistance) {
      if (!loading.value && !noMore.value) {
        currentPage.value++
        loadComments()
      }
    }
  }, 200) // 200ms 防抖
}

// 发布评论
const handlePublish = async () => {
  if (!commentContent.value.trim()) {
    alert('请输入评论内容')
    return
  }

  try {
    const response = await commentApi.addComment({
      songId: songId.value,
      content: commentContent.value,
      parentId: 0
    })

    if (response.code === 200 || response.code === 1 || response.success) {
      // 发布成功后清空输入框并刷新列表
      commentContent.value = ''
      currentPage.value = 1
      noMore.value = false
      await loadComments()
      alert('发布成功')
    } else {
      alert('发布失败：' + (response.message || '未知错误'))
    }
  } catch (error) {
    console.error('发布评论失败:', error)
    alert('发布失败，请重试')
  }
}

// 打开回复弹窗
// comment: 被回复的评论对象
// parent: 楼主评论对象（默认与被回复评论相同）
const handleReply = (comment, parent) => {
  replyToComment.value = {
    ...comment,
    parent: parent || comment
  }
  replyContent.value = ''
  showReplyDialog.value = true
}

// 关闭回复弹窗
const closeReplyDialog = () => {
  showReplyDialog.value = false
  replyToComment.value = null
  replyContent.value = ''
}

// 提交回复
const handleReplySubmit = async () => {
  if (!replyContent.value.trim()) {
    alert('请输入回复内容')
    return
  }

  try {
    const response = await commentApi.addComment({
      songId: songId.value,
      content: replyContent.value,
      parentId: replyToComment.value.parent.id, // 始终是楼主的 ID
      replyToUserId: replyToComment.value.userId // 被回复人的 ID
    })

    if (response.code === 200 || response.code === 1 || response.success) {
      closeReplyDialog()
      alert('回复成功')
      // 刷新评论列表
      currentPage.value = 1
      noMore.value = false
      await loadComments()
    } else {
      alert('回复失败：' + (response.message || '未知错误'))
    }
  } catch (error) {
    console.error('回复失败:', error)
    alert('回复失败，请重试')
  }
}

// 输入事件处理
const handleInput = () => {
  if (commentContent.value.length > 140) {
    commentContent.value = commentContent.value.slice(0, 140)
  }
}

// 格式化点赞数
const formatLikeCount = (count) => {
  if (!count) return '0'
  if (count >= 10000) {
    return (count / 10000).toFixed(1) + '万'
  }
  return count.toString()
}

// 格式化时间
const formatTime = (timeStr) => {
  if (!timeStr) return ''
  const date = new Date(timeStr)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

// 批量加载点赞状态（并发控制）
const loadLikeStatuses = async () => {
  if (commentList.value.length === 0) return
  
  const commentsToLoad = commentList.value.filter(c => c.isLiked === undefined)
  
  // 使用并发控制，每次最多5个请求
  for (let i = 0; i < commentsToLoad.length; i += MAX_CONCURRENT_REQUESTS) {
    const batch = commentsToLoad.slice(i, i + MAX_CONCURRENT_REQUESTS)
    const promises = batch.map(comment => loadCommentLikeStatus(comment))
    await Promise.all(promises)
  }
}

// 批量加载回复数量
const loadReplyCounts = async (records) => {
  if (records.length === 0) return
  
  // 并发查询每条评论的回复数量
  const promises = records.map(comment => loadReplyCount(comment))
  await Promise.all(promises)
}

// 加载单条评论的回复数量
const loadReplyCount = async (comment) => {
  try {
    const response = await commentApi.getCommentPage({
      songId: songId.value,
      current: 1,
      size: 1,
      parentId: comment.id
    })
    if (response.code === 200 || response.code === 1 || response.success) {
      comment.replyCount = response.data.total || 0
    }
  } catch (error) {
    console.error('加载回复数量失败:', error)
    comment.replyCount = 0
  }
}

// 展开/收起回复
const toggleReplies = async (comment) => {
  if (!comment.showReplies) {
    // 展开：加载第一页回复
    comment.showReplies = true
    comment.replyPage = 1
    comment.noMoreReplies = false
    await loadReplies(comment)
  } else {
    // 收起
    comment.showReplies = false
    comment.replies = []
    comment.replyPage = 1
    comment.noMoreReplies = false
  }
}

// 加载更多回复
const loadMoreReplies = async (comment) => {
  if (comment.noMoreReplies) return
  comment.replyPage++
  await loadReplies(comment)
}

// 加载子评论列表
const loadReplies = async (comment) => {
  try {
    const response = await commentApi.getCommentPage({
      songId: songId.value,
      current: comment.replyPage,
      size: 5,
      parentId: comment.id
    })
    
    if (response.code === 200 || response.code === 1 || response.success) {
      const data = response.data
      const newReplies = (data.records || []).map(reply => ({
        ...reply,
        avatar: getCommentAvatarUrl(reply.avatar),
        isLiked: false // 默认未点赞
      }))
      
      // 追加到回复列表
      comment.replies = [...comment.replies, ...newReplies]
      
      // 判断是否还有更多
      if (comment.replies.length >= (data.total || 0)) {
        comment.noMoreReplies = true
      }
      
      // 加载回复的点赞状态
      for (const reply of newReplies) {
        try {
          const likeStatus = await commentLikeApi.getLikeStatus(reply.id)
          if (likeStatus.code === 200 || likeStatus.code === 1 || likeStatus.success) {
            reply.isLiked = likeStatus.data || false
          }
        } catch (error) {
          console.error('加载回复点赞状态失败:', error)
        }
      }
    }
  } catch (error) {
    console.error('加载回复失败:', error)
  }
}

// 加载单条评论的点赞状态
const loadCommentLikeStatus = async (comment) => {
  try {
    const response = await commentLikeApi.getLikeStatus(comment.id)
    if (response.code === 200 || response.code === 1 || response.success) {
      comment.isLiked = response.data || false
    }
  } catch (error) {
    console.error('加载点赞状态失败:', error)
    comment.isLiked = false
  }
}

// 点赞/取消点赞
const handleLike = async (comment) => {
  try {
    const response = await commentLikeApi.toggleLike(comment.id)
    if (response.code === 200 || response.code === 1 || response.success) {
      // 切换点赞状态
      comment.isLiked = !comment.isLiked
      // 更新点赞数
      comment.likeCount = comment.isLiked 
        ? (comment.likeCount || 0) + 1 
        : Math.max(0, (comment.likeCount || 0) - 1)
    }
  } catch (error) {
    console.error('点赞操作失败:', error)
  }
}

// 组件卸载时清理事件监听
onUnmounted(() => {
  // 移除滚动监听
  const contentArea = document.querySelector('.content-area')
  if (contentArea) {
    contentArea.removeEventListener('scroll', handleScroll)
  }
})
</script>

<style scoped>
.comment-page {
  max-width: 1000px;
  margin: 0 auto;
  padding: 40px;
  background: linear-gradient(180deg, #ffffff 0%, #f8f9fa 100%);
  min-height: calc(100vh - 150px);
}

/* 歌曲信息区 */
.song-info {
  display: flex;
  align-items: center;
  gap: 20px;
  padding: 0;
  margin-bottom: 30px;
  background: transparent;
  color: #333;
}

.song-cover {
  width: 60px;
  height: 60px;
  background: transparent;
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 30px;
  flex-shrink: 0;
  overflow: hidden;
}

.song-cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.song-details {
  flex: 1;
}

.song-title {
  font-size: 20px;
  font-weight: bold;
  margin: 0 0 8px 0;
  color: #333;
}

.song-artist {
  font-size: 13px;
  margin: 0;
  color: #666;
}

/* 评论区标题 */
.comment-header {
  margin-bottom: 20px;
}

.comment-header h3 {
  font-size: 18px;
  color: #333;
  margin: 0;
}

.comment-header .count {
  font-size: 14px;
  color: #999;
  font-weight: normal;
}

/* 发布评论框 */
.comment-input-box {
  margin-bottom: 30px;
}

.comment-input-box textarea {
  width: 100%;
  height: 80px;
  padding: 12px;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  resize: none;
  font-size: 14px;
  box-sizing: border-box;
  font-family: inherit;
  transition: border-color 0.3s;
}

.comment-input-box textarea:focus {
  outline: none;
  border-color: #667eea;
}

.input-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 8px;
}

.char-count {
  font-size: 12px;
  color: #999;
}

.toolbar {
  display: flex;
  align-items: center;
  gap: 8px;
}

.icon-btn {
  background: none;
  border: none;
  cursor: pointer;
  font-size: 16px;
  color: #999;
  padding: 4px 8px;
  border-radius: 4px;
  transition: all 0.3s;
}

.icon-btn:hover {
  background-color: rgba(102, 126, 234, 0.1);
  color: #667eea;
}

.publish-btn {
  padding: 8px 24px;
  background: #409eff;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
  transition: all 0.3s;
}

.publish-btn:hover {
  background: #66b1ff;
}

/* 评论列表 */
.comment-list {
  max-height: none;
  overflow-y: visible;
}

.section-title {
  font-size: 16px;
  font-weight: bold;
  color: #333;
  margin-bottom: 24px;
  padding-bottom: 0;
  border-bottom: none;
}

.comment-item {
  display: flex;
  gap: 16px;
  padding: 20px 0;
  border-bottom: 1px solid #e8e8e8;
  transition: background-color 0.3s;
  background: transparent;
}

.comment-item:last-child {
  border-bottom: none;
}

.comment-avatar img {
  width: 44px;
  height: 44px;
  border-radius: 50%;
  object-fit: cover;
}

.comment-content {
  flex: 1;
}

.comment-header-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}

.nickname {
  color: #0c73c2;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
}

.nickname:hover {
  color: #667eea;
}

.vip-tag {
  background: #333;
  color: white;
  padding: 1px 5px;
  border-radius: 3px;
  font-size: 10px;
  vertical-align: middle;
}

.comment-text {
  color: #333;
  font-size: 14px;
  line-height: 1.6;
  margin-bottom: 8px;
}

.comment-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.time {
  font-size: 12px;
  color: #999;
}

.actions {
  display: flex;
  gap: 24px;
}

.action-item {
  font-size: 12px;
  color: #999;
  cursor: pointer;
  transition: color 0.3s;
  display: flex;
  align-items: center;
  gap: 4px;
}

.action-item:hover {
  color: #667eea;
}

/* 删除按钮样式 */
.delete-btn {
  color: #ff4757;
}

.delete-btn:hover {
  color: #ff6b81;
}

.delete-icon {
  width: 16px;
  height: 16px;
}

/* 举报按钮样式 */
.report-btn {
  color: #999;
}

.report-btn:hover {
  color: #ff9800;
}

.report-icon {
  width: 16px;
  height: 16px;
}

.reply-icon {
  width: 16px;
  height: 16px;
  margin-right: 4px;
}

.action-text {
  font-size: 12px;
}

.heart-icon {
  width: 16px;
  height: 16px;
  transition: all 0.3s;
}

.heart-icon.liked {
  color: #ff4757;
  animation: heartBeat 0.3s ease-in-out;
}

@keyframes heartBeat {
  0% { transform: scale(1); }
  50% { transform: scale(1.2); }
  100% { transform: scale(1); }
}

/* 加载和空状态 */
.loading, .no-more, .empty {
  text-align: center;
  padding: 40px 20px;
  color: #999;
  font-size: 14px;
}

.empty {
  color: #bbb;
  font-size: 16px;
}

/* 滚动条样式 */
.comment-list::-webkit-scrollbar {
  width: 6px;
}

.comment-list::-webkit-scrollbar-track {
  background: #f5f5f5;
  border-radius: 3px;
}

.comment-list::-webkit-scrollbar-thumb {
  background: #ddd;
  border-radius: 3px;
}

.comment-list::-webkit-scrollbar-thumb:hover {
  background: #ccc;
}

/* 展开/收起回复 */
.reply-toggle {
  margin-top: 8px;
  margin-left: 0px;
}

.expand-btn {
  font-size: 13px;
  color: #666;
  cursor: pointer;
  transition: color 0.3s;
}

.expand-btn:hover {
  color: #0c73c2;
}

/* 子评论列表 */
.replies-list {
  margin-top: 12px;
  margin-left: 0px;
}

.reply-item {
  display: flex;
  gap: 8px;
  padding: 10px 0;
  border-bottom: 1px solid #f0f0f0;
}

.reply-item:last-child {
  border-bottom: none;
}

.reply-avatar img {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  object-fit: cover;
}

.reply-content {
  flex: 1;
}

.reply-header {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 6px;
}

.reply-to {
  font-size: 12px;
  color: #999;
}

.reply-text {
  color: #333;
  font-size: 13px;
  line-height: 1.5;
  margin-bottom: 6px;
}

.reply-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.collapse-btn {
  margin-top: 8px;
  font-size: 13px;
  color: #666;
  cursor: pointer;
  text-align: center;
  padding: 8px 0;
  transition: color 0.3s;
}

.collapse-btn:hover {
  color: #0c73c2;
}

/* 回复弹窗样式 */
.reply-dialog-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;
}

.reply-dialog-content {
  background: white;
  border-radius: 12px;
  padding: 24px;
  width: 90%;
  max-width: 500px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2);
}

.reply-dialog-content .dialog-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.reply-dialog-content .dialog-header h3 {
  margin: 0;
  font-size: 20px;
  color: #333;
}

.reply-dialog-content .close-btn {
  background: none;
  border: none;
  font-size: 24px;
  cursor: pointer;
  color: #999;
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  transition: all 0.3s;
}

.reply-dialog-content .close-btn:hover {
  background-color: rgba(102, 126, 234, 0.1);
  color: #667eea;
}

.reply-dialog-content .dialog-body textarea {
  width: 100%;
  height: 100px;
  padding: 12px;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  resize: none;
  font-size: 14px;
  box-sizing: border-box;
  font-family: inherit;
  transition: border-color 0.3s;
}

.reply-dialog-content .dialog-body textarea:focus {
  outline: none;
  border-color: #667eea;
}

.reply-dialog-content .dialog-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 8px;
}

.reply-dialog-content .char-count {
  font-size: 12px;
  color: #999;
}

.reply-dialog-content .toolbar {
  display: flex;
  gap: 8px;
}

.reply-dialog-content .icon-btn {
  background: none;
  border: none;
  cursor: pointer;
  font-size: 16px;
  color: #999;
  padding: 4px 8px;
  border-radius: 4px;
  transition: all 0.3s;
}

.reply-dialog-content .icon-btn:hover {
  background-color: rgba(102, 126, 234, 0.1);
  color: #667eea;
}

.reply-dialog-content .submit-btn {
  width: 100%;
  padding: 12px;
  margin-top: 20px;
  background: #409eff;
  color: white;
  border: none;
  border-radius: 4px;
  font-size: 16px;
  cursor: pointer;
  transition: all 0.3s;
}

.reply-dialog-content .submit-btn:hover {
  background: #66b1ff;
}
</style>
