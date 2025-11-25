import client from './client'

export const getTasks = async () => {
  const response = await client.get('/api/tasks')
  return response.data
}

