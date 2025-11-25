import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getSessionByUserId } from '../api/session'
import { getSavedUserSessions } from '../api/outputs'
import './ExperimentLauncher.css'

function ExperimentLauncher() {
  const [experimentCode, setExperimentCode] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  const handleHistoryMode = async () => {
    const trimmed = experimentCode.trim()
    if (!trimmed) {
      window.alert('불러올 실험 번호를 입력해주세요.')
      return
    }
    setLoading(true)
    try {
      // 먼저 outputs 폴더에서 세션 찾기
      let outputsData
      try {
        outputsData = await getSavedUserSessions(trimmed)
      } catch (outputsError) {
        outputsData = null
      }
      
      if (outputsData && outputsData.sessions && outputsData.sessions.length > 0) {
        // outputs 폴더에 세션이 있으면 첫 번째 세션 사용
        const firstSession = outputsData.sessions[0]
        navigate('/history/select', {
          state: { sessionId: firstSession.session_id, mode: 'history' },
        })
      } else {
        // outputs에 없으면 DB에서 찾기
        const session = await getSessionByUserId(trimmed)
        navigate('/history/select', {
          state: { sessionId: session.id, mode: 'history' },
        })
      }
    } catch (error) {
      console.error('Failed to load history session:', error)
      window.alert('해당 실험 번호로 저장된 세션을 찾을 수 없습니다.')
    } finally {
      setLoading(false)
    }
  }

  const handlePlaybackMode = async () => {
    const trimmed = experimentCode.trim()
    if (!trimmed) {
      window.alert('재생할 실험 번호를 입력해주세요.')
      return
    }
    setLoading(true)
    try {
      const session = await getSessionByUserId(trimmed)
      navigate(`/session/${session.id}?mode=playback`)
    } catch (error) {
      console.error('Failed to load playback session:', error)
      window.alert('해당 실험 번호로 재생할 세션을 찾을 수 없습니다.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="experiment-launcher">
      <div className="experiment-launcher__panel">
        <h1>HCI Experiments</h1>
        <p>실험 번호를 입력하고 원하는 모드를 선택하세요.</p>
        <label htmlFor="experimentCode">Experiment / Session ID</label>
        <input
          id="experimentCode"
          type="text"
          value={experimentCode}
          onChange={(e) => setExperimentCode(e.target.value)}
          placeholder="예: TASK A 또는 TAKS B 입력"
        />

        <div className="experiment-launcher__actions">
          <button type="button" disabled={loading} onClick={handleHistoryMode}>
            {loading ? '불러오는 중...' : '기존 히스토리 불러오기 (DIFF)'}
          </button>
          <button type="button" disabled={loading} onClick={handlePlaybackMode}>
            {loading ? '불러오는 중...' : '기존 히스토리 재생하기 (PLAYBACK)'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default ExperimentLauncher

