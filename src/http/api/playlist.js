import request from '@/http/request.js'

/**
 * 歌单相关 API
 */
const playlistApi = {
  /**
   * 查询热门歌单 TOP20
   * @param {number} status - 歌单状态 (1: 启用)
   */
  getTop10Playlists(status = 1) {
    return request({
      url: '/user/playlist/top20',
      method: 'get',
      params: { status }
    })
  },
  
  /**
   * 查询歌单详情及歌曲列表
   * @param {number} id - 歌单 ID
   */
  getPlaylistDetail(id) {
    return request({
      url: `/user/playlist/detail/${id}`,
      method: 'get'
    })
  },

  /**
   * 获取用户创建的歌单列表
   */
  getUserPlaylists() {
    return request({
      url: '/user/playlist/my',
      method: 'get'
    })
  },

  /**
   * 创建歌单
   * @param {Object} data - 歌单数据 { name, description, categoryId }
   * @param {number} status - 歌单状态 (0: 下架/隐私, 1: 上架/公开)
   */
  createPlaylist(data, status = 1) {
    return request({
      url: '/user/playlist',
      method: 'post',
      params: { status },
      data
    })
  },

  /**
   * 修改歌单
   * @param {Object} data - 歌单数据 { id, name, description, categoryId }
   */
  updatePlaylist(data) {
    return request({
      url: '/user/playlist',
      method: 'put',
      data
    })
  },

  /**
   * 删除歌单
   * @param {number} id - 歌单 ID
   */
  deletePlaylist(id) {
    return request({
      url: `/user/playlist/${id}`,
      method: 'delete'
    })
  },

  /**
   * 将歌曲添加到歌单
   * @param {number} playlistId - 歌单 ID
   * @param {number} songId - 歌曲 ID
   */
  addSongToPlaylist(playlistId, songId) {
    return request({
      url: `/user/playlist/${playlistId}/song/${songId}`,
      method: 'post'
    })
  },

  /**
   * 从歌单移除歌曲
   * @param {number} playlistId - 歌单 ID
   * @param {number} songId - 歌曲 ID
   */
  removeSongFromPlaylist(playlistId, songId) {
    return request({
      url: `/user/playlist/${playlistId}/song/${songId}`,
      method: 'delete'
    })
  },

  /**
   * 获取所有歌单分类
   */
  getPlaylistCategories() {
    return request({
      url: '/admin/category/list/playlist',
      method: 'get'
    })
  },

  /**
   * 根据分类ID查询对应歌单
   * @param {number} categoryId - 分类ID（可选，不传则返回所有上架歌单）
   */
  getPlaylistsByCategory(categoryId) {
    return request({
      url: '/user/category/list/playlist',
      method: 'get',
      params: categoryId ? { categoryId } : {}
    })
  }
}

export default playlistApi
