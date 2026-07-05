import request from '@/http/request.js'

/**
 * 喜欢管理 API
 */
const favoriteApi = {
  /**
   * 检查歌曲是否已喜欢
   * GET /user/favorite/check/{songId}
   * 注：此接口在未登录时不会弹出登录提示，而是静默返回未喜欢状态
   */
  checkFavorite(songId) {
    return request({
      url: `/user/favorite/check/${songId}`,
      method: 'get',
      // 标记跳过401拦截器，静默处理未登录情况
      skipAuthInterceptor: true
    })
  },

  /**
   * 喜欢/取消喜欢歌曲
   * POST /user/favorite/toggle/{songId}
   */
  toggleFavorite(songId) {
    return request.post(`/user/favorite/toggle/${songId}`)
  },

  /**
   * 获取用户喜欢的歌曲列表
   * GET /user/favorite/list
   */
  getFavoriteList(params) {
    return request.get('/user/favorite/list', { params })
  },

  /**
   * 获取我喜欢的歌曲列表
   * GET /user/favorite/my
   */
  getMyFavorites() {
    return request.get('/user/favorite/my')
  }
}

export default favoriteApi
