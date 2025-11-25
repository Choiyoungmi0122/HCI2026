import { useState, useEffect, useCallback } from 'react'
import { getSession, getSteps, updateInterfaceType, updateTaskAssignment } from '../api/session'
import { getTasks } from '../api/tasks'
import { logEvent } from '../api/log'

/**
 * 실험 세션 단위로
 * - 프롬프트 상태
 * - Step 히스토리 로딩/갱신
 * - Task 메타데이터
 * - 로그 전송 (필요 최소)
 * 을 관리하는 전용 훅
 */
export function useExperimentSession({ sessionId, mode }) {
  const [prompt, setPrompt] = useState('')
  const [steps, setSteps] = useState([])
  const [allSteps, setAllSteps] = useState([])
  const [loading, setLoading] = useState(false)
  const [tasks, setTasks] = useState([])
  const [selectedTaskId, setSelectedTaskId] = useState(null)
  const [currentTask, setCurrentTask] = useState(null)
  const [interfaceType, setInterfaceType] = useState(null)
  const [editingStepId, setEditingStepId] = useState(null)
  const [playbackUserPrompts, setPlaybackUserPrompts] = useState(new Map()) // stepId -> userPrompt
  const playbackEnvFlag = import.meta.env.VITE_PLAYBACK_MODE === '1'
  const resolvedMode =
    mode ||
    (typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('mode') : null)
  const isPlaybackMode = resolvedMode ? resolvedMode === 'playback' : playbackEnvFlag
  const isHistoryMode = resolvedMode === 'history'

  const loadSession = useCallback(async () => {
    if (!sessionId) return
    try {
      const session = await getSession(sessionId)
      setInterfaceType(session.interface_type || null)
      if (session.task_id) {
        setSelectedTaskId(session.task_id)
      }
    } catch (error) {
      console.error('Failed to load session:', error)
    }
  }, [sessionId])

  const loadTasks = useCallback(async () => {
    try {
      const tasks = await getTasks()
      setTasks(tasks)
    } catch (error) {
      console.error('Failed to load task:', error)
    }
  }, [])

  const loadSteps = useCallback(async () => {
    if (!sessionId) return
    try {
      const data = await getSteps(sessionId)
      if (isPlaybackMode) {
        setAllSteps(data)
        // Playback 모드에서는 초기에 STEP을 표시하지 않음 (입력 후에만 표시)
        setSteps((prev) => {
          if (data.length === 0) return []
          // 초기 로드 시에는 빈 배열 반환
          if (prev.length === 0) {
            return []
          }
          const nextCount = Math.min(prev.length, data.length)
          return data.slice(0, nextCount)
        })
      } else {
        setSteps(data)
      }
    } catch (error) {
      console.error('Failed to load steps:', error)
    }
  }, [sessionId, isPlaybackMode])

  useEffect(() => {
    if (!sessionId) return
    loadSession()
    loadTasks()
    loadSteps()
    // TASK_START 로그는 백엔드 /api/session/start에서 이미 기록되므로
    // 프론트에서는 별도 중복 기록을 하지 않습니다.
  }, [sessionId, loadSession, loadTasks, loadSteps])

useEffect(() => {
  setSteps([])
  setAllSteps([])
  setEditingStepId(null)
  setPlaybackUserPrompts(new Map())
}, [sessionId, isPlaybackMode])

  useEffect(() => {
    if (!selectedTaskId) {
      setCurrentTask(null)
      return
    }
    const task = tasks.find((t) => t.id === selectedTaskId)
    setCurrentTask(task || null)
  }, [tasks, selectedTaskId])

  const handleGenerate = useCallback(async () => {
    if (!prompt.trim()) {
      window.alert('프롬프트를 입력해주세요.')
      return
    }

    if (!sessionId) return

    // Playback 모드에서만 동작 (이미지 생성 기능 제거)
    if (!isPlaybackMode) {
      return
    }

    setLoading(true)
    try {
      if (allSteps.length === 0) {
        window.alert('재생할 Step 데이터가 없습니다.')
      } else if (steps.length >= allSteps.length) {
        window.alert('더 이상 재생할 Step이 없습니다.')
      } else {
        // 첫 입력 시 첫 번째 STEP 표시, 이후에는 다음 STEP 추가
        const nextStepCount = steps.length === 0 ? 1 : steps.length + 1
        const nextSteps = allSteps.slice(0, nextStepCount)
        const lastStep = nextSteps[nextSteps.length - 1]
        
        // 사용자가 입력한 프롬프트를 step에 저장 (표시용, 실제 저장은 안 함)
        if (lastStep) {
          setPlaybackUserPrompts((prev) => {
            const newMap = new Map(prev)
            newMap.set(lastStep.id, prompt.trim())
            return newMap
          })
        }
        
        setSteps(nextSteps)
        setPrompt('')
        setEditingStepId(null)
      }
    } catch (error) {
      console.error('Failed to load step:', error)
      window.alert('Step 로딩에 실패했습니다.')
    } finally {
      setLoading(false)
    }
  }, [sessionId, prompt, isPlaybackMode, allSteps, steps])

  const handleEndTask = useCallback(async () => {
    if (!sessionId) return

    // 실험 종료 시 TASK_END 로그 기록
    try {
      await logEvent(sessionId, 'TASK_END', { task_id: selectedTaskId })
    } catch (error) {
      console.error('Failed to log TASK_END:', error)
    }
  }, [sessionId, selectedTaskId])

  const handleInterfaceSelect = useCallback(async (type) => {
    if (!sessionId) return
    try {
      await updateInterfaceType(sessionId, type)
      setInterfaceType(type)
    } catch (error) {
      // outputs 폴더의 세션은 DB에 없을 수 있으므로 에러를 무시하고 로컬 상태만 업데이트
      console.warn('Failed to update interface type (may be outputs folder session):', error)
      setInterfaceType(type)
    }
  }, [sessionId])

  const handleTaskSelect = useCallback(async (taskId) => {
    if (!sessionId) return
    try {
      await updateTaskAssignment(sessionId, taskId)
      setSelectedTaskId(taskId)
    } catch (error) {
      console.error('Failed to update task assignment:', error)
      window.alert('Task 설정에 실패했습니다.')
    }
  }, [sessionId])

  const handleStartEditFromStep = useCallback((step) => {
    setEditingStepId(step.id)
    setPrompt(step.prompt)
  }, [])

  // Playback 모드일 때 사용자 입력 프롬프트를 step에 추가
  const stepsWithUserPrompts = isPlaybackMode
    ? steps.map((step) => {
        const userPrompt = playbackUserPrompts.get(step.id)
        return userPrompt ? { ...step, prompt: userPrompt } : step
      })
    : steps

  return {
    prompt,
    setPrompt,
    steps: stepsWithUserPrompts,
    loading,
    currentTask,
    tasks,
    selectedTaskId,
    interfaceType,
    generate: handleGenerate,
    endTask: handleEndTask,
    selectInterfaceType: handleInterfaceSelect,
    selectTask: handleTaskSelect,
    startEditFromStep: handleStartEditFromStep,
    editingStepId,
    isPlaybackMode,
    isHistoryMode,
  }
}


