import { useEffect, useRef } from 'react'
import { logEvent } from '../api/log'
import StepCard from './StepCard'
import './PromptBranchHistory.css'
import './StepCard.css'

/**
 * PromptBranchHistory: Displays StepCards horizontally in a row with horizontal scrolling
 * Uses shared StepCard component for consistent layout
 */
function PromptBranchHistory({
  steps,
  sessionId,
  onEditPrompt,
  loggingDisabled = false,
}) {
  const containerRef = useRef(null)
  const baseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000'

  useEffect(() => {
    if (loggingDisabled || !sessionId) return undefined
    const container = containerRef.current
    if (!container) return undefined

    const handleScroll = () => {
      if (!sessionId) return
      logEvent(sessionId, 'SCROLL_HORIZONTAL', {
        scrollLeft: container.scrollLeft,
        scrollWidth: container.scrollWidth,
      })
    }

    container.addEventListener('scroll', handleScroll)
    return () => container.removeEventListener('scroll', handleScroll)
  }, [sessionId, loggingDisabled])

  if (steps.length === 0) {
    return (
      <div className="prompt-branch-history empty">
        <p>아직 생성된 이미지가 없습니다. 프롬프트를 입력하여 이미지를 생성해보세요.</p>
      </div>
    )
  }

  return (
    <div className="prompt-branch-history" ref={containerRef}>
      <div className="timeline">
        {steps.map((step) => (
          <StepCard
            key={step.id}
            step={step}
            baseUrl={baseUrl}
            onEditPrompt={onEditPrompt}
            showTime={false}
          />
        ))}
      </div>
    </div>
  )
}

export default PromptBranchHistory

