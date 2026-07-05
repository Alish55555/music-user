import request from '@/http/request.js'

/**
 * 播放记录相关 API
 */
const playRecordApi = {
  /**
   * 添加歌曲到播放记录
   * @param {number} songId - 歌曲ID
   */
  addPlayRecord(songId) {
    return request({
      url: `/user/playrecord/${songId}`,
      method: 'post'
    })
  },

  /**
   * 查询当前用户的最近播放歌曲列表
   */
  getMyRecentSongs() {
    return request({
      url: '/user/playrecord/recent',
      method: 'get'
    })
  },

  /**
   * 清空当前用户的所有播放记录
   */
  clearAllRecentSongs() {
    return request({
      url: '/user/playrecord/clear',
      method: 'delete'
    })
  },

  /**
   * 删除指定歌曲的播放记录
   * @param {number} songId - 歌曲ID
   */
  deleteRecentSong(songId) {
    return request({
      url: `/user/playrecord/${songId}`,
      method: 'delete'
    })
  }
}

export default playRecordApi
