import { useState, useRef, useEffect } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import VerticalHistory from '../components/VerticalHistory'
import PromptBranchHistory from '../components/PromptBranchHistory'
import { useExperimentSession } from '../hooks/useExperimentSession'
import './Experiment.css'

function Experiment() {
  const location = useLocation()
  const { sessionId } = useParams()
  const navigate = useNavigate()
  const [isInterfaceModalOpen, setInterfaceModalOpen] = useState(false)
  const historyRef = useRef(null)
  const chatInputRef = useRef(null)
  const modeParam = new URLSearchParams(location.search).get('mode')
  const interfaceParam = new URLSearchParams(location.search).get('interface')

  useEffect(() => {
    if (!sessionId) return
    if (modeParam === 'history') {
      const targetSearch = new URLSearchParams()
      targetSearch.set('interface', 'PROMPTBRANCH')
      targetSearch.set('mode', 'history')
      const targetUrl = `/interface/${sessionId}?${targetSearch.toString()}`
      if (location.pathname.startsWith('/session/')) {
        navigate(targetUrl, { replace: true })
      }
    }
  }, [sessionId, modeParam, location.pathname, navigate])

  const {
    prompt,
    setPrompt,
    steps,
    loading,
    generate,
    endTask,
    interfaceType,
    selectInterfaceType,
    isPlaybackMode,
    isHistoryMode,
  } = useExperimentSession({ sessionId, mode: modeParam })

  const handleEnd = async () => {
    if (window.confirm('실험을 종료하시겠습니까?')) {
      await endTask()
      navigate('/launch')
    }
  }

  const handlePromptKeyDown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      if (!loading && prompt.trim()) {
        generate()
      }
    }
  }

  if (!sessionId) {
    return null
  }

  useEffect(() => {
    if (historyRef.current) {
      historyRef.current.scrollTo({
        top: historyRef.current.scrollHeight,
        behavior: 'smooth',
      })
    }
  }, [steps])

  return (
    <div className="experiment">
      <div className="experiment-header">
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

      <div className="experiment-body">
        <div className="history-section" ref={historyRef}>
          <VerticalHistory
            steps={steps}
            sessionId={sessionId}
            onEditPrompt={undefined}
          />

          {((interfaceParam === 'PROMPTBRANCH' || (interfaceType === 'PROMPTBRANCH' && !interfaceParam)) && !isPlaybackMode) && (
            <div className="prompt-branch-panel">
              <div className="prompt-branch-header">
                <h4>PromptBranch 타임라인</h4>
                <p>가로형 타임라인에서 프롬프트 변화를 확인하세요.</p>
              </div>
              <PromptBranchHistory
                steps={steps}
                sessionId={sessionId}
                onEditPrompt={undefined}
              />
            </div>
          )}
        </div>

        {isPlaybackMode && (
          <div className="chat-input-bar">
            <textarea
              id="prompt-input"
              ref={chatInputRef}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              onKeyDown={handlePromptKeyDown}
              placeholder="프롬프트를 입력하고 Enter를 눌러 다음 Step을 보세요..."
              rows={3}
              disabled={loading}
            />
            <div className="chat-actions">
              <span className="chat-hint">
                재생 모드: 다음 Step을 순차적으로 보여줍니다
              </span>
              <button
                className="generate-button"
                onClick={generate}
                disabled={loading || !prompt.trim()}
              >
                {loading ? '로딩 중...' : '다음 Step 보기'}
              </button>
            </div>
          </div>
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
                      navigate(`/interface/${sessionId}?interface=VERTICAL${modeParam ? `&mode=${modeParam}` : ''}`)
                      setInterfaceModalOpen(false)
                    }}
                  >
                    채팅형만 보기
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      selectInterfaceType('PROMPTBRANCH')
                      navigate(`/interface/${sessionId}?interface=PROMPTBRANCH${modeParam ? `&mode=${modeParam}` : ''}`)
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

export default Experiment

