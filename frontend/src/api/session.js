import client from './client'

export const startSession = async (userId, taskId = null, interfaceType = null) => {
  const response = await client.post('/api/session/start', {
    user_id: userId,
    task_id: taskId,
    interface_type: interfaceType,
  })
  return response.data
}

export const getSteps = async (sessionId) => {
  const response = await client.get(`/api/session/${sessionId}/steps`)
  return response.data
}

export const getSession = async (sessionId) => {
  const response = await client.get(`/api/session/${sessionId}`)
  return response.data
}

export const getSessionByUserId = async (userId) => {
  const response = await client.get(`/api/session/by-user/${userId}`)
  return response.data
}

export const updateInterfaceType = async (sessionId, interfaceType) => {
  const response = await client.post(`/api/session/${sessionId}/interface`, {
    interface_type: interfaceType,
  })
  return response.data
}

export const updateTaskAssignment = async (sessionId, taskId) => {
  const response = await client.post(`/api/session/${sessionId}/task`, {
    task_id: taskId,
  })
  return response.data
}

