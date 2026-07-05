<template>
  <div class="user-profile-container">
    <div class="user-profile">
      <!-- 头像 -->
      <div class="avatar-container">
        <img :src="getFullAvatarUrl(user.avatar)" alt="头像" class="avatar" />
      </div>
      
      <!-- 用户信息 -->
      <div class="user-info">
        <div class="user-header">
          <h2 class="nickname">{{ user.nickname || '未设置昵称' }}</h2>
          <button class="edit-btn" @click="goToEdit" title="编辑个人信息">
            ✏️
          </button>
        </div>
        
        <!-- 性别和年龄标签 -->
        <div class="tags">
          <span class="tag gender" v-if="user.gender === 0">男</span>
          <span class="tag gender" v-else-if="user.gender === 1">女</span>
          <span class="tag age" v-if="user.birthday">{{ age }}岁</span>
        </div>
        
        <!-- 简介 -->
        <div class="bio">
          <span class="label">简介：</span>
          <span class="content">{{ user.bio || '这个家伙很懒~' }}</span>
        </div>
        
        <!-- 地区 -->
        <div class="meta-info">
          <span class="region">
            <span class="label">地区：</span>
            <span class="content">{{ user.region || '未设置' }}</span>
          </span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { getCurrentUserProfile } from '@/http/api/user'
import { getBaseURL } from '@/http/request'

const router = useRouter()
const user = ref({})
// 从 request.js 获取动态 baseURL
const baseURL = getBaseURL()
// 默认头像URL
const defaultAvatar = 'https://cube.elemecdn.com/3/7c/3ea6beec64369c2642b92c6726f1epng.png'

// 获取完整头像URL
const getFullAvatarUrl = (avatar) => {
  if (!avatar) return defaultAvatar
  // 如果是完整URL，直接返回
  if (avatar.startsWith('http://') || avatar.startsWith('https://')) {
    return avatar
  }
  // 否则拼接基础路径
  return baseURL + avatar
}

// 计算性别文本（仅前端展示，后端暂无此字段）
const genderText = computed(() => {
  // 这里可以根据实际需求调整，目前默认显示男
  return '男'
})

// 计算年龄
const age = computed(() => {
  if (!user.value.birthday) return 0
  const birthDate = new Date(user.value.birthday)
  const today = new Date()
  let age = today.getFullYear() - birthDate.getFullYear()
  const monthDiff = today.getMonth() - birthDate.getMonth()
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--
  }
  return age
})

// 加载用户信息
async function loadUserProfile() {
  try {
    const response = await getCurrentUserProfile()
    if (response.code === 1) {
      user.value = response.data
    }
  } catch (error) {
    console.error('加载用户信息失败', error)
  }
}

// 跳转到编辑页面
function goToEdit() {
  router.push('/user/profile/edit')
}

onMounted(() => {
  loadUserProfile()
})
</script>

<style scoped>
.user-profile-container {
  padding: 40px;
  background: linear-gradient(to bottom, #e3f2fd 0%, #ffffff 100%);
  min-height: calc(100vh - 120px);
}

.user-profile {
  display: flex;
  max-width: 900px;
  margin: 0 auto 0 10%;
  padding: 40px;
}

.avatar-container {
  margin-right: 40px;
}

.avatar {
  width: 120px;
  height: 120px;
  border-radius: 50%;
  object-fit: cover;
  border: 3px solid #f0f0f0;
}

.user-info {
  flex: 1;
}

.user-header {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 16px;
}

.nickname {
  font-size: 28px;
  font-weight: bold;
  margin: 0;
  color: #333;
}

.edit-btn {
  background: none;
  border: none;
  cursor: pointer;
  font-size: 20px;
  padding: 4px 8px;
  border-radius: 4px;
  transition: all 0.3s;
}

.edit-btn:hover {
  background-color: rgba(0, 0, 0, 0.05);
  transform: scale(1.1);
}

.tags {
  display: flex;
  gap: 8px;
  margin-bottom: 16px;
}

.tag {
  padding: 4px 12px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 500;
}

.tag.gender {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: #fff;
}

.tag.age {
  background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
  color: #fff;
}

.gender-age {
  margin-bottom: 16px;
  color: #666;
  font-size: 14px;
}

.gender-age .divider {
  margin: 0 8px;
  color: #ccc;
}

.bio {
  margin-bottom: 16px;
  color: #333;
  font-size: 14px;
  line-height: 1.6;
}

.meta-info {
  display: flex;
  gap: 24px;
  color: #666;
  font-size: 14px;
}

.label {
  color: #999;
}

.content {
  color: #333;
}
</style>
