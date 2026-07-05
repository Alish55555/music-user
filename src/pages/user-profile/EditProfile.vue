<template>
  <div class="edit-profile-container">
    <div class="edit-profile">
      <h2 class="title">编辑个人信息</h2>
      
      <div class="form-container">
        <!-- 昵称 -->
        <div class="form-item">
          <label class="label">昵称：</label>
          <input 
            v-model="form.nickname" 
            type="text" 
            class="input"
            maxlength="300"
            placeholder="请输入昵称"
          />
        </div>
        
        <!-- 头像 -->
        <div class="form-item avatar-item">
          <label class="label">头像：</label>
          <div class="avatar-upload" @click="triggerUpload">
            <img :src="previewAvatar || getFullAvatarUrl(form.avatar)" alt="头像" />
            <div class="mask">
              <span>更换头像</span>
            </div>
          </div>
          <input 
            ref="fileInput" 
            type="file" 
            accept="image/*" 
            style="display: none"
            @change="handleAvatarUpload"
          />
        </div>
        
        <!-- 简介 -->
        <div class="form-item">
          <label class="label">简介：</label>
          <div class="textarea-wrapper">
            <textarea 
              v-model="form.bio" 
              class="textarea"
              maxlength="300"
              placeholder="介绍一下自己吧"
            ></textarea>
            <span class="char-count">{{ (form.bio?.length || 0) }}/300</span>
          </div>
        </div>
        
        <!-- 性别 -->
        <div class="form-item">
          <label class="label">性别：</label>
          <div class="gender-select">
            <label class="gender-option">
              <input type="radio" v-model="form.gender" :value="0" />
              <span>男</span>
            </label>
            <label class="gender-option">
              <input type="radio" v-model="form.gender" :value="1" />
              <span>女</span>
            </label>
          </div>
        </div>
        
        <!-- 生日 -->
        <div class="form-item">
          <label class="label">生日：</label>
          <div class="birthday-select">
            <select v-model="birthday.year" class="select">
              <option v-for="year in yearOptions" :key="year" :value="year">
                {{ year }}
              </option>
            </select>
            <span>年</span>
            
            <select v-model="birthday.month" class="select">
              <option v-for="month in 12" :key="month" :value="month">
                {{ month }}
              </option>
            </select>
            <span>月</span>
            
            <select v-model="birthday.day" class="select">
              <option v-for="day in getDaysInMonth()" :key="day" :value="day">
                {{ day }}
              </option>
            </select>
            <span>日</span>
          </div>
        </div>
        
        <!-- 地区 -->
        <div class="form-item">
          <label class="label">地区：</label>
          <div class="region-select">
            <select v-model="selectedProvince" class="select" @change="onProvinceChange">
              <option value="">请选择省份</option>
              <option 
                v-for="province in provinces" 
                :key="province" 
                :value="province"
              >
                {{ province }}
              </option>
            </select>
            
            <select v-model="selectedCity" class="select">
              <option value="">请选择城市</option>
              <option 
                v-for="city in cities" 
                :key="city" 
                :value="city"
              >
                {{ city }}
              </option>
            </select>
          </div>
        </div>
        
        <!-- 按钮 -->
        <div class="form-actions">
          <button class="btn btn-primary" @click="handleSubmit">保存</button>
          <button class="btn btn-default" @click="handleCancel">取消</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { getCurrentUserProfile, updateUserProfile, uploadAvatar } from '@/http/api/user'
import { getBaseURL } from '@/http/request'

const router = useRouter()
const fileInput = ref(null)

const form = ref({
  nickname: '',
  avatar: '',
  bio: '',
  birthday: null,
  region: '',
  gender: null // 0=女，1=男，2=保密
})

const previewAvatar = ref('')
// 从 request.js 获取动态 baseURL
const baseURL = getBaseURL()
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

// 生日选择器
const birthday = ref({
  year: 1900,
  month: 1,
  day: 1
})

const yearOptions = computed(() => {
  const currentYear = new Date().getFullYear()
  const years = []
  for (let y = 1900; y <= currentYear; y++) {
    years.push(y)
  }
  return years
})

// 地区选择器 - 简化版，使用固定数据
const provinces = ref([
  '北京市', '天津市', '河北省', '山西省', '内蒙古自治区',
  '辽宁省', '吉林省', '黑龙江省', '上海市', '江苏省',
  '浙江省', '安徽省', '福建省', '江西省', '山东省',
  '河南省', '湖北省', '湖南省', '广东省', '广西壮族自治区',
  '海南省', '重庆市', '四川省', '贵州省', '云南省',
  '西藏自治区', '陕西省', '甘肃省', '青海省', '宁夏回族自治区',
  '新疆维吾尔自治区'
])
const cities = ref([])
const selectedProvince = ref('')
const selectedCity = ref('')

// 简化的城市数据（仅示例）
const cityData = {
  '河南省': ['郑州市', '开封市', '洛阳市', '平顶山市', '安阳市', '鹤壁市', '新乡市', '焦作市', '濮阳市', '许昌市', '漯河市', '三门峡市', '南阳市', '商丘市', '信阳市', '周口市', '驻马店市'],
  '广东省': ['广州市', '深圳市', '珠海市', '汕头市', '佛山市', '韶关市', '湛江市', '肇庆市', '江门市', '茂名市', '惠州市', '梅州市', '汕尾市', '河源市', '阳江市', '清远市', '东莞市', '中山市', '潮州市', '揭阳市', '云浮市'],
  '北京市': ['东城区', '西城区', '朝阳区', '丰台区', '石景山区', '海淀区', '门头沟区', '房山区', '通州区', '顺义区', '昌平区', '大兴区', '怀柔区', '平谷区', '密云区', '延庆区'],
  '上海市': ['黄浦区', '徐汇区', '长宁区', '静安区', '普陀区', '虹口区', '杨浦区', '闵行区', '宝山区', '嘉定区', '浦东新区', '金山区', '松江区', '青浦区', '奉贤区', '崇明区']
}

// 初始化表单数据
async function initForm() {
  try {
    const response = await getCurrentUserProfile()
    if (response.code === 1) {
      const data = response.data
      form.value.nickname = data.nickname || ''
      form.value.avatar = data.avatar || ''
      form.value.bio = data.bio || ''
      form.value.gender = data.gender !== null && data.gender !== undefined ? data.gender : null
      
      // 解析生日
      if (data.birthday) {
        const date = new Date(data.birthday)
        birthday.value = {
          year: date.getFullYear(),
          month: date.getMonth() + 1,
          day: date.getDate()
        }
      }
      
      // 解析地区
      if (data.region) {
        // 假设地区格式为 "河南省驻马店市"
        const match = data.region.match(/(.+?[省市自治区])(.+)/)
        if (match) {
          selectedProvince.value = match[1]
          const tempCity = match[2]
          
          // 先加载对应城市列表
          if (selectedProvince.value && cityData[selectedProvince.value]) {
            cities.value = cityData[selectedProvince.value]
          }
          
          // 然后再设置城市值（这样城市列表已经加载完成）
          selectedCity.value = tempCity
        }
      }
    }
  } catch (error) {
    console.error('加载用户信息失败', error)
    alert('加载用户信息失败')
  }
}

// 获取月份天数
function getDaysInMonth() {
  const year = birthday.value.year
  const month = birthday.value.month
  return new Date(year, month, 0).getDate()
}

// 省份变化时加载城市
function onProvinceChange() {
  selectedCity.value = ''
  if (selectedProvince.value && cityData[selectedProvince.value]) {
    cities.value = cityData[selectedProvince.value]
  } else {
    cities.value = []
  }
}

// 触发文件选择
function triggerUpload() {
  fileInput.value.click()
}

// 上传头像
async function handleAvatarUpload(event) {
  const file = event.target.files[0]
  if (!file) return
  
  // 验证文件类型
  if (!file.type.startsWith('image/')) {
    alert('请上传图片文件')
    return
  }
  
  // 验证文件大小（限制 2MB）
  if (file.size > 2 * 1024 * 1024) {
    alert('图片大小不能超过 2MB')
    return
  }
  
  // 预览
  previewAvatar.value = URL.createObjectURL(file)
  
  // 上传
  try {
    const response = await uploadAvatar(file)
    console.log('头像上传返回:', response)
    
    if (response.code === 1) {
      // 处理返回数据：可能是字符串或对象
      let avatarUrl = response.data
      
      // 如果是对象，提取url字段
      if (typeof response.data === 'object' && response.data !== null) {
        avatarUrl = response.data.url || response.data.path || ''
      }
      
      // 确保是字符串
      form.value.avatar = String(avatarUrl)
      // 保存到 localStorage
      localStorage.setItem('userAvatar', String(avatarUrl))
      console.log('头像URL:', form.value.avatar)
      alert('头像上传成功')
    }
  } catch (error) {
    console.error('头像上传失败', error)
    alert('头像上传失败')
    previewAvatar.value = ''
  }
}

// 提交表单
async function handleSubmit() {
  // 表单验证
  if (!form.value.nickname) {
    alert('请输入昵称')
    return
  }
  
  try {
    // 组合生日 - 确保是字符串格式
    let birthdayStr = null
    if (birthday.value.year && birthday.value.month && birthday.value.day) {
      const year = String(birthday.value.year)
      const month = String(birthday.value.month).padStart(2, '0')
      const day = String(birthday.value.day).padStart(2, '0')
      birthdayStr = `${year}-${month}-${day}`
    }
    
    // 组合地区
    let regionStr = ''
    if (selectedProvince.value && selectedCity.value) {
      regionStr = `${selectedProvince.value}${selectedCity.value}`
    }
    
    // 确保所有字段都是基本类型
    const submitData = {
      nickname: String(form.value.nickname || ''),
      avatar: String(form.value.avatar || ''),
      bio: String(form.value.bio || ''),
      gender: form.value.gender, // 0=男，1=女，null=保密
      birthday: birthdayStr, // 字符串或 null
      region: String(regionStr || '')
    }
    
    console.log('提交数据:', submitData)
    console.log('birthday 类型:', typeof submitData.birthday)
    
    const response = await updateUserProfile(submitData)
    if (response.code === 1) {
      alert('保存成功')
      // 更新 localStorage 中的头像和昵称
      if (submitData.avatar) {
        localStorage.setItem('userAvatar', submitData.avatar)
      }
      if (submitData.nickname) {
        localStorage.setItem('nickname', submitData.nickname)
      }
      // 触发自定义事件,通知 Header 刷新
      window.dispatchEvent(new Event('user-profile-updated'))
      router.back()
    }
  } catch (error) {
    console.error('保存失败', error)
    alert('保存失败')
  }
}

// 取消
function handleCancel() {
  router.back()
}

onMounted(async () => {
  await initForm()
})
</script>

<style scoped>
.edit-profile-container {
  padding: 40px;
  background: #f5f5f5;
  min-height: calc(100vh - 120px);
}

.edit-profile {
  max-width: 800px;
  margin: 0 auto;
  background: #fff;
  padding: 40px;
  border-radius: 12px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
}

.title {
  font-size: 28px;
  margin-bottom: 40px;
  color: #333;
  text-align: center;
}

.form-container {
  background: #fff;
}

.form-item {
  display: flex;
  align-items: flex-start;
  margin-bottom: 32px;
}

.label {
  width: 100px;
  text-align: right;
  padding-right: 16px;
  color: #666;
  font-size: 14px;
  line-height: 40px;
}

.avatar-item {
  align-items: center;
}

.avatar-upload {
  position: relative;
  width: 100px;
  height: 100px;
  border-radius: 50%;
  overflow: hidden;
  cursor: pointer;
  border: 3px solid #f0f0f0;
  transition: transform 0.3s;
}

.avatar-upload:hover {
  transform: scale(1.05);
}

.avatar-upload img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.avatar-upload .mask {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0;
  transition: opacity 0.3s;
}

.avatar-upload:hover .mask {
  opacity: 1;
}

.avatar-upload .mask span {
  color: #fff;
  font-size: 12px;
}

.input {
  flex: 1;
  padding: 10px 16px;
  border: 1px solid #ddd;
  border-radius: 8px;
  font-size: 14px;
  outline: none;
  transition: all 0.3s;
}

.input:focus {
  border-color: #667eea;
  box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1);
}

.textarea-wrapper {
  flex: 1;
  position: relative;
}

.textarea {
  width: 100%;
  height: 120px;
  padding: 12px 16px;
  border: 1px solid #ddd;
  border-radius: 8px;
  font-size: 14px;
  resize: vertical;
  outline: none;
  transition: all 0.3s;
  font-family: inherit;
}

.textarea:focus {
  border-color: #667eea;
  box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1);
}

.char-count {
  position: absolute;
  right: 16px;
  bottom: 12px;
  color: #999;
  font-size: 12px;
}

.gender-select {
  display: flex;
  align-items: center;
  gap: 24px;
}

.gender-option {
  display: flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  font-size: 14px;
  color: #333;
}

.gender-option input[type="radio"] {
  cursor: pointer;
  width: 16px;
  height: 16px;
}

.gender-option span {
  user-select: none;
}

.select {
  padding: 10px 16px;
  border: 1px solid #ddd;
  border-radius: 8px;
  font-size: 14px;
  outline: none;
  background: #fff;
  cursor: pointer;
  transition: all 0.3s;
  min-width: 120px;
}

.select:focus {
  border-color: #667eea;
  box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1);
}

.form-actions {
  display: flex;
  gap: 16px;
  justify-content: center;
  margin-top: 40px;
  padding-top: 32px;
  border-top: 1px solid #f0f0f0;
}

.btn {
  padding: 12px 48px;
  border: none;
  border-radius: 24px;
  font-size: 16px;
  cursor: pointer;
  transition: all 0.3s;
  font-weight: 500;
}

.btn-primary {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: #fff;
}

.btn-primary:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
}

.btn-default {
  background: #fff;
  color: #666;
  border: 1px solid #ddd;
}

.btn-default:hover {
  background: #f5f5f5;
  border-color: #ccc;
}
</style>
