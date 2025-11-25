import client from './client'

export const getSavedUsers = async () => {
  const response = await client.get('/api/outputs/users')
  return response.data
}

export const getSavedUserSessions = async (userId) => {
  // URL 인코딩 처리 (공백 등 특수문자 처리)
  const encodedUserId = encodeURIComponent(userId)
  const response = await client.get(`/api/outputs/${encodedUserId}`)
  return response.data
}


