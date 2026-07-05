/**
 * 图片URL处理工具
 * 统一处理图片路径的拼接逻辑
 */

import { getBaseURL } from '@/http/request'

// 从 request.js 获取动态 baseURL
const BASE_URL = getBaseURL()

/**
 * 获取完整的图片URL
 * @param {string} path - 图片相对路径或完整URL
 * @param {string} defaultUrl - 默认图片URL（可选）
 * @returns {string} 完整的图片URL
 */
export const getImageUrl = (path, defaultUrl = '') => {
  if (!path) return defaultUrl
  
  // 如果已经是完整URL，直接返回
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path
  }
  
  // 拼接基础URL
  return `${BASE_URL}${path}`
}

/**
 * 批量处理歌曲数据中的图片URL
 * @param {Object} song - 歌曲对象
 * @returns {Object} 处理后的歌曲对象
 */
export const processSongData = (song) => {
  if (!song) return song
  
  return {
    ...song,
    cover: getImageUrl(song.cover),
    url: getImageUrl(song.url),
    lrc: getImageUrl(song.lrc)
  }
}

/**
 * 批量处理歌曲列表数据
 * @param {Array} songs - 歌曲列表
 * @param {Object} fieldMapping - 字段映射配置（可选）
 * @returns {Array} 处理后的歌曲列表
 */
export const processSongList = (songs, fieldMapping = {}) => {
  if (!Array.isArray(songs)) return []
  
  const mapping = {
    cover: 'cover',
    url: 'url',
    lrc: 'lrc',
    ...fieldMapping
  }
  
  return songs.map(song => ({
    ...song,
    cover: getImageUrl(song[mapping.cover]),
    url: getImageUrl(song[mapping.url]),
    lrc: getImageUrl(song[mapping.lrc])
  }))
}

/**
 * 处理歌单数据中的图片URL
 * @param {Object} playlist - 歌单对象
 * @returns {Object} 处理后的歌单对象
 */
export const processPlaylistData = (playlist) => {
  if (!playlist) return playlist
  
  return {
    ...playlist,
    cover: getImageUrl(playlist.cover)
  }
}

/**
 * 批量处理歌单列表数据
 * @param {Array} playlists - 歌单列表
 * @returns {Array} 处理后的歌单列表
 */
export const processPlaylistList = (playlists) => {
  if (!Array.isArray(playlists)) return []
  
  return playlists.map(playlist => processPlaylistData(playlist))
}

/**
 * 处理用户头像URL
 * @param {string} avatar - 头像路径
 * @param {string} defaultAvatar - 默认头像URL
 * @returns {string} 完整的头像URL
 */
export const getAvatarUrl = (avatar, defaultAvatar = 'https://cube.elemecdn.com/3/7c/3ea6beec64369c2642b92c6726f1epng.png') => {
  return getImageUrl(avatar, defaultAvatar)
}

/**
 * 处理歌手头像URL
 * @param {string} avatar - 歌手头像路径
 * @param {string} defaultAvatar - 默认头像URL
 * @returns {string} 完整的头像URL
 */
export const getArtistAvatarUrl = (avatar, defaultAvatar = '/default-avatar.png') => {
  return getImageUrl(avatar, defaultAvatar)
}

/**
 * 处理轮播图URL
 * @param {string} imageUrl - 轮播图路径
 * @returns {string} 完整的轮播图URL
 */
export const getCarouselImageUrl = (imageUrl) => {
  return getImageUrl(imageUrl)
}

/**
 * 处理评论用户头像URL
 * @param {string} avatar - 用户头像路径
 * @returns {string} 完整的头像URL
 */
export const getCommentAvatarUrl = (avatar) => {
  if (!avatar) return getAvatarUrl('')
  return getImageUrl(avatar)
}
