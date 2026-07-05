import request from '@/http/request.js'

/**
 * 获取播放队列（完整歌曲信息）
 */
export function getPlayQueue() {
  return request.get('/user/playqueue')
}

/**
 * 从播放队列中删除单个歌曲
 * @param {Number} songId - 歌曲ID
 */
export function removeSong(songId) {
  return request.delete(`/user/playqueue/remove/${songId}`)
}

/**
 * 清空播放队列
 */
export function clearPlayQueue() {
  return request.delete('/user/playqueue/clear')
}

/**
 * 批量添加歌曲到播放队列
 * @param {Array} songIds - 歌曲ID列表
 */
export function addSongsToQueue(songIds) {
  return request.post('/user/playqueue/add', songIds)
}

/**
 * 拖动调整歌曲顺序
 * @param {Number} songId - 要移动的歌曲ID
 * @param {Number} targetIndex - 目标位置索引（从0开始）
 */
export function moveSong(songId, targetIndex) {
  return request.put('/user/playqueue/move', null, {
    params: { songId, targetIndex }
  })
}

export default {
  getPlayQueue,
  removeSong,
  clearPlayQueue,
  addSongsToQueue,
  moveSong
}
