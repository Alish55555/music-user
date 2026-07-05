import request from '@/http/request.js'

/**
 * 评论相关 API
 */
const commentApi = {
  /**
   * 分页查询评论列表
   * @param {Object} params - 查询参数
   * @param {number} params.songId - 歌曲ID（必填）
   * @param {number} params.current - 当前页码，默认 1
   * @param {number} params.size - 每页大小，默认 10
   * @param {number} params.parentId - 父评论ID，空/null 查询楼主评论，有值查询子评论
   */
  getCommentPage(params) {
    return request({
      url: '/user/comment/page',
      method: 'get',
      params
    })
  },

  /**
   * 发布评论
   * @param {Object} data - 评论数据
   * @param {number} data.songId - 歌曲ID（必填）
   * @param {string} data.content - 评论内容（必填）
   * @param {number} data.parentId - 父评论ID，0或不传表示顶级评论
   * @param {number} data.replyToUserId - 被回复用户ID（回复评论时需要）
   */
  addComment(data) {
    return request({
      url: '/user/comment/add',
      method: 'post',
      data
    })
  },

  /**
   * 判断评论是否为当前用户的评论
   * @param {number} commentId - 评论ID
   */
  isMineComment(commentId) {
    return request({
      url: `/user/comment/is-mine/${commentId}`,
      method: 'get'
    })
  },

  /**
   * 删除评论
   * @param {number} commentId - 评论ID
   */
  deleteComment(commentId) {
    return request({
      url: `/user/comment/delete/${commentId}`,
      method: 'delete'
    })
  }
}

export default commentApi
