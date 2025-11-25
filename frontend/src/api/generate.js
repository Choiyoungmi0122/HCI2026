import client from './client'

export const generateImage = async (sessionId, prompt) => {
  const response = await client.post('/api/generate', {
    session_id: sessionId,
    prompt,
  })
  return response.data
}

export const editImageFromStep = async (sessionId, stepId, prompt) => {
  const response = await client.post('/api/generate/edit', {
    session_id: sessionId,
    step_id: stepId,
    prompt,
  })
  return response.data
}



