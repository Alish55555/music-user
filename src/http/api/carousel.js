import request from '@/http/request.js'

/**
 * 轮播图相关 API
 */
const carouselApi = {
  /**
   * 查询所有启用的轮播图
   */
  listActiveCarousels() {
    return request({
      url: '/user/carousel/list/active',
      method: 'get'
    })
  }
}

export default carouselApi
