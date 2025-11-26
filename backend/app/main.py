from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy.orm import Session
from typing import List, Optional
import os
import json
import csv
import io
from datetime import datetime
from pathlib import Path

from app.database import get_db, engine, Base
from app.models import Session, Step, LogEvent
from app.schemas import (
    SessionCreate, SessionResponse, StepResponse,
    LogEventCreate, TaskResponse, InterfaceUpdateRequest, TaskAssignmentRequest
)
from app.tasks import TASKS

# 데이터베이스 테이블 생성
Base.metadata.create_all(bind=engine)

app = FastAPI(title="HCI2026 Experiment API")
app.mount("/outputs", StaticFiles(directory="outputs"), name="outputs")

OUTPUTS_DIR = Path("outputs")


def is_valid_task(task_id: str) -> bool:
    return any(task.id == task_id for task in TASKS)

# CORS 설정
ALLOWED_ORIGINS = [
    "http://localhost:5173",
    "http://localhost:5174",
    "http://127.0.0.1:5173",
    "http://127.0.0.1:5174",
    "http://localhost:3000",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.post("/api/session/start", response_model=SessionResponse)
def start_session(session_data: SessionCreate, db: Session = Depends(get_db)):
    """새 세션 생성"""
    if session_data.interface_type and session_data.interface_type not in ["VERTICAL", "PROMPTBRANCH"]:
        raise HTTPException(status_code=400, detail="Invalid interface_type")
    if session_data.task_id and not is_valid_task(session_data.task_id):
        raise HTTPException(status_code=400, detail="Invalid task_id")
    
    db_session = Session(
        user_id=session_data.user_id,
        interface_type=session_data.interface_type,
        task_id=session_data.task_id,
    )
    db.add(db_session)
    db.commit()
    db.refresh(db_session)
    
    # 세션 시작 로그
    log_payload = {"user_id": session_data.user_id}
    if session_data.task_id:
        log_payload["task_id"] = session_data.task_id
    log_event = LogEvent(
        session_id=db_session.id,
        event_type="TASK_START",
        payload=json.dumps(log_payload)
    )
    db.add(log_event)
    db.commit()
    
    return db_session

@app.get("/api/session/{session_id}", response_model=SessionResponse)
def get_session(session_id: str, db: Session = Depends(get_db)):
    """세션 상세 조회"""
    # 먼저 DB에서 찾기
    session = db.query(Session).filter(Session.id == session_id).first()
    if session:
        return session
    
    # DB에 없으면 outputs 폴더에서 찾기
    if OUTPUTS_DIR.exists():
        for user_dir in OUTPUTS_DIR.iterdir():
            if not user_dir.is_dir():
                continue
            session_dir = user_dir / session_id
            if session_dir.exists() and session_dir.is_dir():
                # outputs 폴더에 세션이 있으면 가상의 SessionResponse 생성
                return SessionResponse(
                    id=session_id,
                    user_id=user_dir.name,
                    interface_type=None,
                    task_id=None,
                    created_at=datetime.utcnow()
                )
    
    raise HTTPException(status_code=404, detail="Session not found")


def _latest_outputs_session(user_id: str) -> Optional[SessionResponse]:
    """outputs/<user_id> 안에서 가장 최근 세션 폴더를 SessionResponse로 변환"""
    user_dir = OUTPUTS_DIR / user_id
    if not user_dir.exists() or not user_dir.is_dir():
        return None

    session_dirs = [p for p in user_dir.iterdir() if p.is_dir()]
    if not session_dirs:
        return None

    latest_dir = max(session_dirs, key=lambda p: p.stat().st_mtime)
    latest_mtime = datetime.utcfromtimestamp(latest_dir.stat().st_mtime)
    synthetic_session_id = f"{user_id}__{latest_dir.name}"
    return SessionResponse(
        id=synthetic_session_id,
        user_id=user_id,
        interface_type=None,
        task_id=None,
        created_at=latest_mtime,
    )


@app.get("/api/session/by-user/{user_id}", response_model=SessionResponse)
def get_session_by_user(user_id: str, db: Session = Depends(get_db)):
    """
    특정 user_id의 최신 세션 조회.

    Playback 용 코드(ex. TASK A, TASK B)는 outputs/<user_id>를 우선 확인하고,
    존재하지 않는 경우에만 DB의 최신 세션을 반환한다.
    """
    outputs_session = _latest_outputs_session(user_id)
    if outputs_session:
        return outputs_session

    session = (
        db.query(Session)
        .filter(Session.user_id == user_id)
        .order_by(Session.created_at.desc())
        .first()
    )
    if not session:
        raise HTTPException(status_code=404, detail="Session not found for user")
    return session

@app.post("/api/session/{session_id}/interface", response_model=SessionResponse)
def update_interface_type(
    session_id: str,
    data: InterfaceUpdateRequest,
    db: Session = Depends(get_db),
):
    """세션의 인터페이스 타입 설정/변경"""
    if data.interface_type not in ["VERTICAL", "PROMPTBRANCH"]:
        raise HTTPException(status_code=400, detail="Invalid interface_type")
    
    session = db.query(Session).filter(Session.id == session_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    
    session.interface_type = data.interface_type
    db.add(session)
    db.commit()
    db.refresh(session)
    
    log_event = LogEvent(
        session_id=session.id,
        event_type="INTERFACE_SELECTED",
        payload=json.dumps({"interface_type": data.interface_type})
    )
    db.add(log_event)
    db.commit()
    
    return session

@app.post("/api/session/{session_id}/task", response_model=SessionResponse)
def update_task_assignment(
    session_id: str,
    data: TaskAssignmentRequest,
    db: Session = Depends(get_db),
):
    """세션의 Task 설정/변경"""
    if not is_valid_task(data.task_id):
        raise HTTPException(status_code=400, detail="Invalid task_id")
    
    session = db.query(Session).filter(Session.id == session_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    
    session.task_id = data.task_id
    db.add(session)
    db.commit()
    db.refresh(session)
    
    log_event = LogEvent(
        session_id=session.id,
        event_type="TASK_SELECTED",
        payload=json.dumps({"task_id": data.task_id})
    )
    db.add(log_event)
    db.commit()
    
    return session

def _build_steps_from_files(user_id: str, session_id: str, session_dir: Path) -> List[dict]:
    steps = []
    png_files = sorted(session_dir.glob("step_*.png"))
    for png in png_files:
        stem = png.stem  # step_001
        index_part = stem.split("_")[-1]
        try:
            step_index = int(index_part)
        except ValueError:
            step_index = len(steps) + 1
        prompt_path = session_dir / f"{stem}.txt"
        prompt_text = ""
        if prompt_path.exists():
            try:
                prompt_text = prompt_path.read_text(encoding="utf-8")
            except Exception:
                prompt_text = ""
        image_url = f"/outputs/{user_id}/{session_id}/{png.name}"
        created_at_iso = datetime.utcfromtimestamp(png.stat().st_mtime).isoformat()
        steps.append(
            {
                "step_index": step_index,
                "prompt": prompt_text,
                "prompt_path": str(prompt_path),
                "image_path": str(png),
                "image_url": image_url,
                "created_at": created_at_iso,
            }
        )
    steps.sort(key=lambda x: x.get("step_index", 0))
    return steps

@app.get("/api/outputs/users")
def list_saved_users():
    if not OUTPUTS_DIR.exists():
        return {"users": []}
    users = sorted([p.name for p in OUTPUTS_DIR.iterdir() if p.is_dir()])
    return {"users": users}

@app.get("/api/outputs/{user_id}")
def get_saved_user_outputs(user_id: str):
    # URL 디코딩 처리 (공백 등 특수문자 처리)
    from urllib.parse import unquote
    user_id = unquote(user_id)
    base_dir = OUTPUTS_DIR / user_id
    if not base_dir.exists() or not base_dir.is_dir():
        raise HTTPException(status_code=404, detail="User outputs not found")
    
    sessions = []
    session_dirs = sorted([p for p in base_dir.iterdir() if p.is_dir()])
    for session_dir in session_dirs:
        history_file = base_dir / f"{session_dir.name}_history.json"
        steps: List[dict] = []
        if history_file.exists():
            try:
                with open(history_file, "r", encoding="utf-8") as f:
                    data = json.load(f)
                    if isinstance(data, list):
                        steps = data
                        steps.sort(key=lambda x: x.get("step_index", 0))
                        for step in steps:
                            step_index = step.get("step_index")
                            local_png = None
                            if step_index is not None:
                                local_png = session_dir / f"step_{int(step_index):03d}.png"
                            if local_png and local_png.exists():
                                step["image_url"] = f"/outputs/{user_id}/{session_dir.name}/{local_png.name}"
                                step["image_path"] = str(local_png)
                            else:
                                step.setdefault(
                                    "image_url",
                                    f"/outputs/{user_id}/{session_dir.name}/step_{step.get('step_index', 0):03d}.png",
                                )
                            step.setdefault("session_id", session_dir.name)
            except Exception:
                steps = []
        if not steps:
            steps = _build_steps_from_files(user_id, session_dir.name, session_dir)
            for step in steps:
                step.setdefault("session_id", session_dir.name)
        if steps:
            sessions.append({"session_id": session_dir.name, "steps": steps})
    
    return {"user_id": user_id, "sessions": sessions}

@app.get("/api/session/{session_id}/steps", response_model=List[StepResponse])
def get_steps(session_id: str, db: Session = Depends(get_db)):
    """세션의 Step 리스트 조회"""
    # 먼저 DB에서 찾기
    db_steps = db.query(Step).filter(Step.session_id == session_id).order_by(Step.step_index).all()
    if db_steps:
        return db_steps
    
    # DB에 없으면 outputs 폴더에서 찾기
    if not OUTPUTS_DIR.exists():
        return []
    
    def build_step_responses(user_id: str, folder_name: str, session_dir: Path, response_session_id: str):
        steps_data = _build_steps_from_files(user_id, folder_name, session_dir)
        result = []
        for step_data in steps_data:
            created_at_str = step_data.get('created_at', datetime.utcnow().isoformat())
            try:
                if isinstance(created_at_str, str):
                    created_at_dt = datetime.fromisoformat(created_at_str.replace('Z', '+00:00'))
                else:
                    created_at_dt = created_at_str
            except:
                created_at_dt = datetime.utcnow()

            prompt_text = step_data.get('prompt', '')
            result.append(StepResponse(
                id=f"{response_session_id}-{step_data['step_index']}",
                session_id=response_session_id,
                step_index=step_data['step_index'],
                prompt=prompt_text,
                image_url=step_data.get('image_url'),
                image_path=step_data.get('image_path'),
                prompt_path=step_data.get('prompt_path'),
                created_at=created_at_dt,
                originalPromptEn=step_data.get('originalPromptEn') or (prompt_text if not step_data.get('displayPromptKo') else None),
                displayPromptKo=step_data.get('displayPromptKo')
            ))
        return result

    # outputs 전용 session_id 패턴 (user_id__folder_name)을 우선 처리
    if "__" in session_id:
        owner, folder = session_id.split("__", 1)
        session_dir = OUTPUTS_DIR / owner / folder
        if session_dir.exists() and session_dir.is_dir():
            return build_step_responses(owner, folder, session_dir, session_id)

    # 구 버전 session_id (폴더명만) 대응: 모든 user 폴더 검색
    for user_dir in OUTPUTS_DIR.iterdir():
        if not user_dir.is_dir():
            continue
        session_dir = user_dir / session_id
        if session_dir.exists() and session_dir.is_dir():
            return build_step_responses(user_dir.name, session_id, session_dir, session_id)
    
    return []

@app.post("/api/log")
def log_event(log_data: LogEventCreate, db: Session = Depends(get_db)):
    """이벤트 로그 저장"""
    log_event = LogEvent(
        session_id=log_data.session_id,
        event_type=log_data.event_type,
        payload=json.dumps(log_data.payload) if log_data.payload else None
    )
    db.add(log_event)
    db.commit()
    return {"status": "ok"}

@app.get("/api/tasks", response_model=List[TaskResponse])
def get_tasks():
    """Task 리스트 조회"""
    return TASKS

@app.get("/api/export/csv")
def export_csv(db: Session = Depends(get_db)):
    """실험 데이터 CSV Export"""
    sessions = db.query(Session).all()
    steps = db.query(Step).all()
    logs = db.query(LogEvent).all()
    
    output = io.StringIO()
    writer = csv.writer(output)
    
    # Sessions
    writer.writerow(["Table", "id", "user_id", "interface_type", "task_id", "created_at"])
    for s in sessions:
        writer.writerow(["Session", s.id, s.user_id, s.interface_type, s.task_id, s.created_at])
    
    # Steps
    writer.writerow(["Table", "id", "session_id", "step_index", "prompt", "image_url", "image_path", "prompt_path", "created_at"])
    for s in steps:
        writer.writerow(["Step", s.id, s.session_id, s.step_index, s.prompt, s.image_url, s.image_path, s.prompt_path, s.created_at])
    
    # Logs
    writer.writerow(["Table", "id", "session_id", "event_type", "payload", "created_at"])
    for l in logs:
        writer.writerow(["LogEvent", l.id, l.session_id, l.event_type, l.payload, l.created_at])
    
    return {"csv": output.getvalue()}

@app.get("/api/export/json")
def export_json(db: Session = Depends(get_db)):
    """실험 데이터 JSON Export"""
    sessions = db.query(Session).all()
    steps = db.query(Step).all()
    logs = db.query(LogEvent).all()
    
    return {
        "sessions": [
            {
                "id": s.id,
                "user_id": s.user_id,
                "interface_type": s.interface_type,
                "task_id": s.task_id,
                "created_at": s.created_at.isoformat()
            }
            for s in sessions
        ],
        "steps": [
            {
                "id": s.id,
                "session_id": s.session_id,
                "step_index": s.step_index,
                "prompt": s.prompt,
                "image_url": s.image_url,
                "image_path": s.image_path,
                "prompt_path": s.prompt_path,
                "created_at": s.created_at.isoformat()
            }
            for s in steps
        ],
        "logs": [
            {
                "id": l.id,
                "session_id": l.session_id,
                "event_type": l.event_type,
                "payload": l.payload,
                "created_at": l.created_at.isoformat()
            }
            for l in logs
        ]
    }

@app.get("/")
def root():
    return {"message": "HCI2026 Experiment API"}

