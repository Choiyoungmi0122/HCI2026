/**
 * Shared StepCard component used by both VerticalHistory and PromptBranchHistory
 * 
 * Layout:
 * - Row direction: image (left, fixed 220x220) + prompt panel (right, scrollable)
 * - Prompt panel has max-height and scrolls independently
 * - Supports both EN original prompt and KO display prompt
 */

function StepCard({ step, baseUrl, onEditPrompt, showTime = false }) {
  // Determine which prompt to display
  // Priority: displayPromptKo > originalPromptEn > prompt (fallback)
  const displayPrompt = step.displayPromptKo || step.originalPromptEn || step.prompt || ''
  // Show EN hint only if both Korean and English prompts exist
  const hasOriginalEn = step.originalPromptEn && step.displayPromptKo
  const originalEnText = step.originalPromptEn || step.prompt || ''

  const formatKoreanTime = (iso) => {
    return new Date(iso).toLocaleString('ko-KR', {
      timeZone: 'Asia/Seoul',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    })
  }

  return (
    <div className="step-card">
      <div className="step-header">
        <span className="step-number">Step {step.step_index}</span>
        {showTime && step.created_at && (
          <span className="step-time">
            {formatKoreanTime(step.created_at)}
          </span>
        )}
      </div>
      <div className="step-content">
        {/* Left: Fixed-size image */}
        <div className="step-image-wrapper">
          <div className="step-image">
            <img
              src={
                step.image_url?.startsWith('http')
                  ? step.image_url
                  : `${baseUrl}${step.image_url || ''}`
              }
              alt={`Step ${step.step_index}`}
            />
          </div>
        </div>

        {/* Right: Scrollable prompt panel */}
        <div className="step-prompt-panel">
          <div className="prompt-panel">
            {hasOriginalEn && (
              <div className="prompt-label">
                <span className="prompt-label-text">프롬프트 (한국어)</span>
                <span className="prompt-label-hint" title={originalEnText}>
                  EN
                </span>
              </div>
            )}
            <div className="prompt-text">
              {displayPrompt}
            </div>
          </div>
          {onEditPrompt && (
            <button
              type="button"
              className="edit-prompt-button"
              onClick={() => onEditPrompt(step)}
            >
              이 프롬프트 수정 후 재생성
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

export default StepCard

