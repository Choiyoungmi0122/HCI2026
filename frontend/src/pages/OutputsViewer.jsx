import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { getSavedUserSessions } from '../api/outputs'
import VerticalHistory from '../components/VerticalHistory'
import PromptBranchHistory from '../components/PromptBranchHistory'
import './OutputsViewer.css'

function OutputsViewer() {
  const location = useLocation()
  const navigate = useNavigate()
  const userId = location.state?.userId
  const interfaceType = location.state?.interfaceType || 'VERTICAL'

  const [sessions, setSessions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!userId) {
      navigate('/outputs', { replace: true })
      return
    }
    const loadSessions = async () => {
      setLoading(true)
      setError('')
      try {
        const data = await getSavedUserSessions(userId)
        setSessions(data.sessions || [])
      } catch (err) {
        console.error('Failed to load saved session', err)
        setError('저장된 히스토리를 불러오지 못했습니다.')
      } finally {
        setLoading(false)
      }
    }
    loadSessions()
  }, [userId, navigate])

  const flattenedSteps = useMemo(() => {
    const result = []
    const baseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000'

    sessions.forEach((session) => {
      session.steps.forEach((step, index) => {
        const resolvedUrl =
          step.image_url && step.image_url.startsWith('http')
            ? step.image_url
            : `${baseUrl}${step.image_url || ''}`
        result.push({
          ...step,
          image_url: resolvedUrl,
          id: `${session.session_id}-${step.step_index ?? index + 1}`,
          session_id: session.session_id,
        })
      })
    })
    result.sort((a, b) => {
      const dateA = a.created_at ? new Date(a.created_at).getTime() : 0
      const dateB = b.created_at ? new Date(b.created_at).getTime() : 0
      if (dateA !== dateB) return dateA - dateB
      return (a.step_index ?? 0) - (b.step_index ?? 0)
    })
    return result
  }, [sessions])

  if (!userId) {
    return null
  }

  const historyContent =
    interfaceType === 'PROMPTBRANCH' ? (
      <PromptBranchHistory steps={flattenedSteps} sessionId={null} loggingDisabled />
    ) : (
      <VerticalHistory steps={flattenedSteps} sessionId={null} loggingDisabled />
    )

  return (
    <div className="outputs-viewer">
      <div className="viewer-header">
        <div>
          <h2>{userId} 실험 히스토리</h2>
          <p>세션 수: {sessions.length}</p>
        </div>
        <button onClick={() => navigate('/outputs/select', { state: { userId } })}>
          다른 인터페이스 선택
        </button>
      </div>
      {loading && <p>히스토리를 불러오는 중...</p>}
      {error && <p className="error">{error}</p>}
      {!loading && flattenedSteps.length === 0 && (
        <p className="empty">저장된 Step이 없습니다.</p>
      )}
      {!loading && flattenedSteps.length > 0 && historyContent}
    </div>
  )
}

export default OutputsViewer


