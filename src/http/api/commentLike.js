import request from '@/http/request.js'

/**
 * 评论点赞相关 API
 */
const commentLikeApi = {
  /**
   * 查询当前用户是否已点赞该评论
   * @param {number} commentId - 评论ID
   */
  getLikeStatus(commentId) {
    return request({
      url: `/user/comment/like/status/${commentId}`,
      method: 'get'
    })
  },

  /**
   * 点赞/取消点赞（切换状态）
   * @param {number} commentId - 评论ID
   */
  toggleLike(commentId) {
    return request({
      url: `/user/comment/like/toggle/${commentId}`,
      method: 'post'
    })
  }
}

export default commentLikeApi
