import { get, patch, post } from './http'

export const getConversations = () => get('/messages/conversations').then((r) => r || [])
export const getThread = (conversationId) => get(`/messages/conversations/${conversationId}`).then((r) => r || [])
export const markConversationRead = (conversationId) => patch(`/messages/conversations/${conversationId}/read`)
export const getUnreadMessageCount = () => get('/messages/unread-count').then((n) => n || 0)
export const sendMessage = (receiverId, propertyId, content) =>
  post('/messages', { receiverId, propertyId: propertyId || undefined, content })

/** The thread with one person about one property (or the direct chat when there is no property). */
export const findThread = async (otherUserId, propertyId) => {
  const match = (await getConversations()).find(
    (c) => c.otherUserId === otherUserId && (c.propertyId || null) === (propertyId || null)
  )
  return match ? getThread(match.id) : []
}
