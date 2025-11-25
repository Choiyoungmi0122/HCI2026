import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { startSession } from '../api/session'
import './SessionStart.css'

function SessionStart() {
  const [userId, setUserId] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  const handleStart = async () => {
    if (!userId.trim()) {
      alert('사용자 ID를 입력해주세요.')
      return
    }

    console.log('[SessionStart] startSession 호출 시작', { userId })
    setLoading(true)
    try {
      const session = await startSession(userId)
      console.log('[SessionStart] startSession 성공', session)
      navigate('/experiment', {
        state: {
          sessionId: session.id,
          userId: session.user_id,
        },
      })
    } catch (error) {
      console.error('Failed to start session:', error)
      alert('세션 시작에 실패했습니다.')
    } finally {
      console.log('[SessionStart] startSession 완료')
      setLoading(false)
    }
  }

  return (
    <div className="session-start">
      <div className="session-start-container">
        <h1>HCI2026 실험 시작</h1>
        
        <div className="form-group">
          <label htmlFor="userId">사용자 ID</label>
          <input
            id="userId"
            type="text"
            value={userId}
            onChange={(e) => setUserId(e.target.value)}
            placeholder="사용자 ID를 입력하세요"
          />
        </div>

        <button className="start-button" onClick={handleStart} disabled={loading}>
          {loading ? '시작 중...' : '실험 시작'}
        </button>

        <button
          className="load-button"
          type="button"
          onClick={() => navigate('/outputs')}
        >
          저장된 실험 불러오기
        </button>
      </div>
    </div>
  )
}

export default SessionStart

