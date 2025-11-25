import { useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import './OutputsInterfaceSelect.css'

function OutputsInterfaceSelect() {
  const location = useLocation()
  const navigate = useNavigate()
  const userId = location.state?.userId

  useEffect(() => {
    if (!userId) {
      navigate('/outputs', { replace: true })
    }
  }, [userId, navigate])

  if (!userId) {
    return null
  }

  const handleSelect = (interfaceType) => {
    navigate('/outputs/view', {
      state: { userId, interfaceType },
    })
  }

  return (
    <div className="outputs-interface-select">
      <div className="select-container">
        <h1>{userId} 실험 보기</h1>
        <p>어떤 히스토리 인터페이스로 볼지 선택하세요.</p>
        <div className="interface-options">
          <button onClick={() => handleSelect('VERTICAL')}>
            세로형 히스토리
          </button>
          <button onClick={() => handleSelect('PROMPTBRANCH')}>
            가로형 PromptBranch
          </button>
        </div>
        <button className="back-button" onClick={() => navigate('/outputs')}>
          목록으로 돌아가기
        </button>
      </div>
    </div>
  )
}

export default OutputsInterfaceSelect


