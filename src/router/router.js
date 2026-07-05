import { createRouter, createWebHistory } from 'vue-router'
import Layout from '@/layout/Main.vue'

const routes = [
  // 登录相关页面 (使用 Layout，通过弹窗显示)
  {
    path: '/login',
    component: Layout,
    name: 'Login',
    meta: { title: '登录' }
  },
  {
    path: '/login/register',
    component: Layout,
    name: 'Register',
    meta: { title: '注册' }
  },
  {
    path: '/login/reset',
    component: Layout,
    name: 'ResetPassword',
    meta: { title: '找回密码' }
  },
  // 主应用布局
  {
    path: '/',
    component: Layout,
    redirect: '/recommend',
    children: [
      // 推荐页面（包含精选、歌手、排行榜、歌单分类）
      {
        path: 'recommend',
        component: () => import('@/pages/recommend/Recommend.vue'),
        name: 'Recommend',
        meta: { title: '推荐' }
      },
      // 排行榜页面
      {
        path: 'ranking',
        component: () => import('@/pages/recommend/ranking/Ranking.vue'),
        name: 'Ranking',
        meta: { title: '排行榜' }
      },
      // 我的音乐相关页面
      {
        path: 'my-love',
        component: () => import('@/pages/my-love/MyLove.vue'),
        name: 'MyLove',
        meta: { title: '我的喜欢' }
      },
      {
        path: 'recent-play',
        component: () => import('@/pages/recent-play/RecentPlay.vue'),
        name: 'RecentPlay',
        meta: { title: '最近播放' }
      },
      // 全部歌曲页面
      {
        path: 'all-songs',
        component: () => import('@/pages/recommend/discover/components/AllSongs.vue'),
        name: 'AllSongs',
        meta: { title: '全部歌曲' }
      },
      // 全部歌单页面
      {
        path: 'all-playlists',
        component: () => import('@/pages/recommend/discover/components/AllPlaylists.vue'),
        name: 'AllPlaylists',
        meta: { title: '全部歌单' }
      },
      // 歌单详情页面
      {
        path: 'playlist-detail/:id',
        component: () => import('@/pages/recommend/discover/components/PlaylistDetail.vue'),
        name: 'PlaylistDetail',
        meta: { title: '歌单详情' }
      },
      // 用户信息页面
      {
        path: 'user/profile',
        component: () => import('@/pages/user-profile/UserProfile.vue'),
        name: 'UserProfile',
        meta: { title: '个人信息' }
      },
      // 编辑用户信息页面
      {
        path: 'user/profile/edit',
        component: () => import('@/pages/user-profile/EditProfile.vue'),
        name: 'EditProfile',
        meta: { title: '编辑个人信息' }
      },
      // 评论页面
      {
        path: 'comment/:songId',
        component: () => import('@/pages/comment/Comment.vue'),
        name: 'Comment',
        meta: { title: '歌曲评论' }
      },
      // 歌手详情页面
      {
        path: 'artist/:id',
        component: () => import('@/pages/recommend/artist/ArtistDetail.vue'),
        name: 'ArtistDetail',
        meta: { title: '歌手详情' }
      }
    ]
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

export default router
