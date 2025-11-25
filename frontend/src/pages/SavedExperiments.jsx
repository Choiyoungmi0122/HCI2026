import { useEffect, useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { getSavedUsers, getSavedUserSessions } from '../api/outputs'
import { getSessionByUserId } from '../api/session'
import './SavedExperiments.css'

function SavedExperiments() {
  const location = useLocation()
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const navigate = useNavigate()
  const mode = location.state?.mode || 'outputs' // 'history' 또는 'outputs'

  useEffect(() => {
    const loadUsers = async () => {
      setLoading(true)
      setError('')
      try {
        const data = await getSavedUsers()
        setUsers(data.users || [])
      } catch (err) {
        console.error('Failed to load saved users', err)
        setError('저장된 실험 목록을 불러오지 못했습니다.')
      } finally {
        setLoading(false)
      }
    }
    loadUsers()
  }, [])

  const handleSelect = async (userId) => {
    if (mode === 'history') {
      // History 모드: outputs 폴더에서 세션을 찾거나, DB에서 찾기
      try {
        // 먼저 outputs 폴더에서 세션 찾기
        let outputsData
        try {
          outputsData = await getSavedUserSessions(userId)
        } catch (outputsError) {
          // outputs에서 찾지 못하면 무시하고 DB에서 찾기
          outputsData = null
        }
        
        if (outputsData && outputsData.sessions && outputsData.sessions.length > 0) {
          // outputs 폴더에 세션이 있으면 첫 번째 세션 사용
          const firstSession = outputsData.sessions[0]
          navigate('/history/select', {
            state: { sessionId: firstSession.session_id, mode: 'history' },
          })
          return
        }
        
        // outputs에 없으면 DB에서 찾기
        try {
          const session = await getSessionByUserId(userId)
          navigate('/history/select', {
            state: { sessionId: session.id, mode: 'history' },
          })
        } catch (dbError) {
          console.error('Failed to load session from DB:', dbError)
          window.alert('해당 실험 번호로 저장된 세션을 찾을 수 없습니다.')
        }
      } catch (error) {
        console.error('Failed to load history session:', error)
        window.alert('해당 실험 번호로 저장된 세션을 찾을 수 없습니다.')
      }
    } else {
      // Outputs 모드: 기존대로 outputs/select로 이동
      navigate('/outputs/select', { state: { userId } })
    }
  }

  return (
    <div className="saved-experiments">
      <div className="saved-experiments-container">
        <h1>{mode === 'history' ? '기존 히스토리 불러오기' : '저장된 실험 불러오기'}</h1>
        {loading && <p>목록을 불러오는 중...</p>}
        {error && <p className="error">{error}</p>}
        {!loading && users.length === 0 && (
          <p className="empty">저장된 실험이 없습니다.</p>
        )}
        <ul className="user-list">
          {users.map((userId) => (
            <li key={userId}>
              <button onClick={() => handleSelect(userId)}>
                {userId}
              </button>
            </li>
          ))}
        </ul>
        <button className="back-button" onClick={() => navigate('/')}>
          돌아가기
        </button>
      </div>
    </div>
  )
}

export default SavedExperiments


