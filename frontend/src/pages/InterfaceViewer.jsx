import { useState, useEffect } from 'react'
import { useParams, useSearchParams, useNavigate } from 'react-router-dom'
import VerticalHistory from '../components/VerticalHistory'
import PromptBranchHistory from '../components/PromptBranchHistory'
import { useExperimentSession } from '../hooks/useExperimentSession'
import './InterfaceViewer.css'

function InterfaceViewer() {
  const { sessionId } = useParams()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const interfaceTypeParam = searchParams.get('interface')
  const interfaceType = interfaceTypeParam || (mode === 'history' ? 'PROMPTBRANCH' : 'VERTICAL')
  const mode = searchParams.get('mode') || null
  const [isInterfaceModalOpen, setInterfaceModalOpen] = useState(false)

  const {
    steps,
    endTask,
    selectInterfaceType,
    isPlaybackMode,
    isHistoryMode,
  } = useExperimentSession({ sessionId, mode })

  const handleEnd = async () => {
    if (window.confirm('실험을 종료하시겠습니까?')) {
      await endTask()
      navigate('/launch')
    }
  }

  if (!sessionId) {
    return (
      <div className="interface-viewer">
        <p>세션을 찾을 수 없습니다.</p>
      </div>
    )
  }

  useEffect(() => {
    if (!sessionId || mode !== 'history') return
    if (interfaceTypeParam === 'PROMPTBRANCH') return
    const params = new URLSearchParams()
    params.set('interface', 'PROMPTBRANCH')
    params.set('mode', 'history')
    navigate(`/interface/${sessionId}?${params.toString()}`, { replace: true })
  }, [sessionId, mode, interfaceTypeParam, navigate])

  return (
    <div className="interface-viewer">
      <div className="interface-viewer-header">
        <div className="header-actions">
          <button
            className="interface-button"
            onClick={() => setInterfaceModalOpen(true)}
            disabled={steps.length === 0}
          >
            인터페이스 선택
          </button>
          <button className="end-button" onClick={handleEnd}>
            실험 종료
          </button>
        </div>
      </div>
      <div className="interface-viewer-content">
        {interfaceType === 'PROMPTBRANCH' ? (
          <PromptBranchHistory
            steps={steps}
            sessionId={sessionId}
            loggingDisabled={true}
          />
        ) : (
          <VerticalHistory
            steps={steps}
            sessionId={sessionId}
            loggingDisabled={true}
          />
        )}
      </div>

      {isInterfaceModalOpen && (
        <div className="interface-modal" role="dialog" aria-modal="true">
          <div className="interface-modal-content">
            <div className="interface-modal-header">
              <h3>히스토리 인터페이스 선택</h3>
              <button
                className="modal-close-button"
                onClick={() => setInterfaceModalOpen(false)}
                aria-label="닫기"
              >
                ×
              </button>
            </div>
            {steps.length === 0 ? (
              <p className="helper-text">Step이 없어 인터페이스를 선택할 수 없습니다.</p>
            ) : (
              <>
                <p className="modal-description">
                  기본 GPT 채팅형 히스토리는 항상 표시됩니다. 추가로 PromptBranch 가로형 타임라인을 보고 싶다면 아래에서 선택하세요.
                </p>
                <div className="interface-modal-buttons">
                  <button
                    type="button"
                    onClick={() => {
                      selectInterfaceType('VERTICAL')
                      navigate(`/interface/${sessionId}?interface=VERTICAL${mode ? `&mode=${mode}` : ''}`)
                      setInterfaceModalOpen(false)
                    }}
                  >
                    채팅형만 보기
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      selectInterfaceType('PROMPTBRANCH')
                      navigate(`/interface/${sessionId}?interface=PROMPTBRANCH${mode ? `&mode=${mode}` : ''}`)
                      setInterfaceModalOpen(false)
                    }}
                  >
                    PromptBranch 함께 보기
                  </button>
                  <button
                    type="button"
                    className="back-button"
                    onClick={() => {
                      navigate('/launch')
                      setInterfaceModalOpen(false)
                    }}
                  >
                    목록으로 돌아가기
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export default InterfaceViewer

