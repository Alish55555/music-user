/**
 * WebSocket 聊天工具类
 * 用于管理 WebSocket 连接和消息收发
 */

import SockJS from 'sockjs-client'
import Stomp from 'stompjs'
import { getBaseURL } from '@/http/request'

// 动态获取 WebSocket 服务器地址
const getWebSocketURL = (token) => {
  const baseURL = getBaseURL()
  return `${baseURL}/ws/chat?token=${token}`
}

class WebSocketChat {
  constructor() {
    this.stompClient = null
    this.isConnected = false
    this.messageHandlers = []
    this.ackHandlers = []
    this.statusHandlers = []
    this.reconnectTimer = null
    this.reconnectAttempts = 0
    this.maxReconnectAttempts = 5
    this.reconnectDelay = 3000
  }

  /**
   * 连接 WebSocket
   * @param {string} token - 用户token
   */
  connect(token) {
    if (this.isConnected) {
      console.log('⚠️ WebSocket 已经连接')
      return
    }

    try {
      const wsUrl = getWebSocketURL(token)
      const socket = new SockJS(wsUrl)
      this.stompClient = Stomp.over(socket)
      
      // 禁用 debug 输出
      this.stompClient.debug = null

      this.stompClient.connect(
        {},
        (frame) => {
          console.log('✅ WebSocket 连接成功')
          this.isConnected = true
          this.reconnectAttempts = 0

          // 订阅个人消息队列
          this.stompClient.subscribe('/user/queue/messages', (message) => {
            const msg = JSON.parse(message.body)
            console.log('📩 收到新消息:', msg)
            
            // 触发消息处理器
            this.messageHandlers.forEach(handler => handler(msg))
          })

          // 订阅发送确认队列
          this.stompClient.subscribe('/user/queue/ack', (ack) => {
            const data = JSON.parse(ack.body)
            console.log('✅ 消息发送确认:', data)
            
            // 触发确认处理器
            this.ackHandlers.forEach(handler => handler(data))
          })

          // 订阅连接状态
          this.stompClient.subscribe('/user/queue/status', (status) => {
            const data = JSON.parse(status.body)
            console.log('📊 连接状态:', data)
            
            // 触发状态处理器
            this.statusHandlers.forEach(handler => handler(data))
          })
        },
        (error) => {
          console.error('❌ WebSocket 连接失败:', error)
          this.isConnected = false
          
          // 自动重连
          this.handleReconnect(token)
        }
      )
    } catch (error) {
      console.error('❌ WebSocket 初始化失败:', error)
      this.handleReconnect(token)
    }
  }

  /**
   * 断开连接
   */
  disconnect() {
    if (this.stompClient && this.isConnected) {
      this.stompClient.disconnect()
      this.isConnected = false
      console.log('🔌 WebSocket 已断开')
    }
    
    // 清除重连定时器
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer)
      this.reconnectTimer = null
    }
  }

  /**
   * 发送消息
   * @param {number} receiverId - 接收者ID
   * @param {string} content - 消息内容
   */
  sendMessage(receiverId, content) {
    if (!this.isConnected || !this.stompClient) {
      console.error('❌ WebSocket 未连接')
      return false
    }

    const message = {
      receiverId: receiverId,
      content: content
    }

    this.stompClient.send('/app/chat.send', {}, JSON.stringify(message))
    console.log('📤 发送消息:', message)
    return true
  }

  /**
   * 注册消息处理器
   * @param {Function} handler - 消息处理函数
   */
  onMessage(handler) {
    this.messageHandlers.push(handler)
  }

  /**
   * 注册发送确认处理器
   * @param {Function} handler - 确认处理函数
   */
  onAck(handler) {
    this.ackHandlers.push(handler)
  }

  /**
   * 注册状态处理器
   * @param {Function} handler - 状态处理函数
   */
  onStatus(handler) {
    this.statusHandlers.push(handler)
  }

  /**
   * 重连逻辑
   * @param {string} token - 用户token
   */
  handleReconnect(token) {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.error('❌ 重连次数已达上限，停止重连')
      return
    }

    this.reconnectAttempts++
    console.log(`🔄 尝试重连 (${this.reconnectAttempts}/${this.maxReconnectAttempts})...`)

    this.reconnectTimer = setTimeout(() => {
      this.connect(token)
    }, this.reconnectDelay)
  }

  /**
   * 获取连接状态
   */
  getConnectionStatus() {
    return this.isConnected
  }
}

// 导出单例
export const wsChat = new WebSocketChat()
export default wsChat
