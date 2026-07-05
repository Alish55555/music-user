import request from '@/http/request.js'

/**
 * 歌手相关 API
 */
const artistApi = {
  /**
   * 查询所有地区列表
   */
  getRegionList() {
    return request({
      url: '/admin/region/list',
      method: 'get'
    })
  },

  /**
   * 查询歌手列表（支持按地区和类型筛选）
   * @param {number} regionId - 地区ID（可选）
   * @param {number} type - 类型：1-男 2-女 3-组合（可选）
   */
  getArtistList(regionId, type) {
    return request({
      url: '/user/artist/list',
      method: 'get',
      params: { regionId, type }
    })
  }
}

export default artistApi
