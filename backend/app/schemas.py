from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime

class SessionCreate(BaseModel):
    user_id: str
    interface_type: Optional[str] = None  # 선택 시 전달
    task_id: Optional[str] = None  # 선택 시 전달

class SessionResponse(BaseModel):
    id: str
    user_id: str
    interface_type: Optional[str] = None
    task_id: Optional[str] = None
    created_at: datetime
    
    class Config:
        from_attributes = True

class StepResponse(BaseModel):
    id: str
    session_id: str
    step_index: int
    prompt: str  # 기존 필드 (하위 호환성 유지, displayPromptKo 또는 originalPromptEn)
    image_url: Optional[str]
    image_path: Optional[str]
    prompt_path: Optional[str]
    created_at: datetime
    originalPromptEn: Optional[str] = None  # 원본 영어 프롬프트
    displayPromptKo: Optional[str] = None  # 표시용 한국어 프롬프트
    
    class Config:
        from_attributes = True

class LogEventCreate(BaseModel):
    session_id: str
    event_type: str
    payload: Optional[dict] = None

class TaskResponse(BaseModel):
    id: str
    title: str
    description: str
    target_criteria: str

class InterfaceUpdateRequest(BaseModel):
    interface_type: str

class TaskAssignmentRequest(BaseModel):
    task_id: str

