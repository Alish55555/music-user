import request from '@/http/request.js'

/**
 * 歌曲相关 API
 */
const songApi = {
  /**
   * 查询热门歌曲 TOP20
   * @param {number} status - 歌曲状态 (1: 启用)
   */
  getTop20Songs(status = 1) {
    return request({
      url: '/user/song/top20',
      method: 'get',
      params: { status }
    })
  },

  /**
   * 根据歌手ID查询该歌手的全部歌曲
   * @param {number} artistId - 歌手ID
   */
  getSongsByArtistId(artistId) {
    return request({
      url: `/user/song/artist/${artistId}`,
      method: 'get'
    })
  },

  /**
   * 查询排行榜（热歌榜、新歌榜、下载榜）
   * @param {number} type - 榜单类型 (0-热歌榜，1-新歌榜，2-下载榜)
   * @param {number} limit - 返回数量，默认10
   */
  getChart(type, limit = 10) {
    return request({
      url: '/user/song/chart',
      method: 'get',
      params: { type, limit }
    })
  }
}

export default songApi
