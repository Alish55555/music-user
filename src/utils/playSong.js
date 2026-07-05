/**
 * 播放歌曲事件工具函数
 * @param {Object} song - 歌曲对象
 */
export const playSong = (song) => {
  const event = new CustomEvent('playSong', {
    detail: song,
    bubbles: true,
    cancelable: true
  })
  window.dispatchEvent(event)
}
