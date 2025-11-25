from sqlalchemy import Column, String, Integer, DateTime, Text, ForeignKey
from sqlalchemy.orm import relationship
from datetime import datetime
import uuid
from app.database import Base

class Session(Base):
    __tablename__ = "sessions"
    
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String, nullable=False)
    interface_type = Column(String, nullable=True)  # 선택 후 저장
    task_id = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    steps = relationship("Step", back_populates="session", order_by="Step.step_index")
    logs = relationship("LogEvent", back_populates="session")

class Step(Base):
    __tablename__ = "steps"
    
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    session_id = Column(String, ForeignKey("sessions.id"), nullable=False)
    step_index = Column(Integer, nullable=False)
    prompt = Column(Text, nullable=False)
    image_url = Column(String, nullable=True)
    image_path = Column(String, nullable=True)  # 로컬 저장 경로
    prompt_path = Column(String, nullable=True)  # 프롬프트 텍스트 파일 경로
    created_at = Column(DateTime, default=datetime.utcnow)
    
    session = relationship("Session", back_populates="steps")

class LogEvent(Base):
    __tablename__ = "log_events"
    
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    session_id = Column(String, ForeignKey("sessions.id"), nullable=False)
    event_type = Column(String, nullable=False)
    payload = Column(Text, nullable=True)  # JSON string
    created_at = Column(DateTime, default=datetime.utcnow)
    
    session = relationship("Session", back_populates="logs")

