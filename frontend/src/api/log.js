import client from './client'

export const logEvent = async (sessionId, eventType, payload = null) => {
  await client.post('/api/log', {
    session_id: sessionId,
    event_type: eventType,
    payload: payload,
  })
}

