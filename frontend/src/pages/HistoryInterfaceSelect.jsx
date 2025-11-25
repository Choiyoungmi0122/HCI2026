import { useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import './HistoryInterfaceSelect.css'

function HistoryInterfaceSelect() {
  const location = useLocation()
  const navigate = useNavigate()
  const sessionId = location.state?.sessionId
  const mode = location.state?.mode || 'history'

  useEffect(() => {
    if (!sessionId) {
      navigate('/launch', { replace: true })
    }
  }, [sessionId, navigate])

  if (!sessionId) {
    return null
  }

  const handleSelect = (interfaceType) => {
    if (interfaceType === 'BACK') {
      navigate('/launch')
    } else {
      navigate(`/session/${sessionId}?mode=${mode}&interface=${interfaceType}`)
    }
  }

  return (
    <div className="history-interface-select">
      <div className="select-container">
        <h1>히스토리 인터페이스 선택</h1>
        <p>어떤 히스토리 인터페이스로 볼지 선택하세요.</p>
        <div className="interface-options">
          <button onClick={() => handleSelect('VERTICAL')}>
            세로형 히스토리
          </button>
          <button onClick={() => handleSelect('PROMPTBRANCH')}>
            가로형 PromptBranch
          </button>
        </div>
        <button className="back-button" onClick={() => handleSelect('BACK')}>
          목록으로 돌아가기
        </button>
      </div>
    </div>
  )
}

export default HistoryInterfaceSelect

