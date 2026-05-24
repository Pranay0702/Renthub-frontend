/** Map backend ConversationResponse to UI conversation row */
export function mapConversation(c, user) {
  const isLandlord = user?.role === 'LANDLORD'
  return {
    conversationId: c.id,
    propertyId: c.propertyId,
    propertyTitle: c.propertyTitle,
    propertyImage: c.propertyImage,
    otherUserId: isLandlord ? c.studentId : c.landlordId,
    otherName: isLandlord ? c.studentName : c.landlordName,
    otherImage: null,
    lastMessage: c.lastMessage?.content || c.lastMessage?.message || '',
    lastTime: c.lastMessage?.sentAt || c.createdAt,
    unreadCount: c.unreadCount || 0,
  }
}

export async function loadConversationThread(api, conversationId) {
  const res = await api.get(`/messages/conversations/${conversationId}`)
  return res.data.data || []
}

export async function findConversationId(api, propertyId, otherUserId, role) {
  const res = await api.get('/messages/conversations')
  const list = res.data.data || []
  const match = list.find(c => {
    if (c.propertyId !== propertyId) return false
    const other = role === 'LANDLORD' ? c.studentId : c.landlordId
    return other === otherUserId
  })
  return match?.id ?? null
}
