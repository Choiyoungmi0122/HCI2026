# HCI2026 Experiment Web Application

텍스트-투-이미지 생성 앱에서 두 가지 히스토리 UI를 비교 실험하기 위한 웹 애플리케이션입니다.

## 프로젝트 구조

```
hci2026/
├── backend/          # FastAPI 백엔드
│   ├── app/
│   │   ├── __init__.py
│   │   ├── main.py      # FastAPI 앱 및 API 엔드포인트
│   │   ├── database.py  # SQLAlchemy 설정
│   │   ├── models.py    # 데이터베이스 모델
│   │   ├── schemas.py   # Pydantic 스키마
│   │   ├── services.py  # 이미지 생성 및 파일 저장 로직
│   │   └── tasks.py     # Task 정의
│   ├── outputs/         # 생성된 이미지 및 프롬프트 저장 폴더
│   ├── requirements.txt
│   └── README.md
├── frontend/        # React + Vite 프론트엔드
│   ├── src/
│   │   ├── api/        # API 클라이언트
│   │   ├── components/ # React 컴포넌트
│   │   │   ├── VerticalHistory.jsx      # 세로형 히스토리 UI
│   │   │   └── PromptBranchHistory.jsx   # 가로형 히스토리 UI
│   │   ├── pages/      # 페이지 컴포넌트
│   │   │   ├── SessionStart.jsx
│   │   │   └── Experiment.jsx
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── package.json
│   └── README.md
└── README.md
```

## 기능

### 백엔드
- 세션 관리 (Session)
- 이미지 생성 및 Step 기록
- 이벤트 로그 저장
- Task 정의 조회
- 실험 데이터 Export (CSV/JSON)
- 생성된 이미지와 프롬프트를 PNG/TXT 파일로 저장

### 프론트엔드
- Session 시작 화면 (사용자 ID, 인터페이스 타입, Task 선택)
- 실험 메인 화면
- 세로형 히스토리 UI (Baseline)
- 가로형 히스토리 UI (PromptBranch with diff 하이라이트)
- 이벤트 로깅

## 설치 및 실행

### 백엔드

1. 백엔드 디렉토리로 이동:
```bash
cd backend
```

2. 가상환경 생성 및 활성화:
```bash
python -m venv venv
# Windows
venv\Scripts\activate
# Linux/Mac
source venv/bin/activate
```

3. 의존성 설치:
```bash
pip install -r requirements.txt
```

4. 환경변수 설정:
`.env` 파일을 생성하고 `OPENAI_API_KEY`를 설정하세요:
```
OPENAI_API_KEY=your_openai_api_key_here
```

5. 서버 실행:
```bash
uvicorn app.main:app --reload --port 8000
```

API 문서: http://localhost:8000/docs

### 프론트엔드

1. 프론트엔드 디렉토리로 이동:
```bash
cd frontend
```

2. 의존성 설치:
```bash
npm install
```

3. 개발 서버 실행:
```bash
npm run dev
```

브라우저에서 http://localhost:5173 을 열면 됩니다.

## 사용 방법

1. Session 시작 화면에서:
   - 사용자 ID 입력
   - 인터페이스 타입 선택 (VERTICAL 또는 PROMPTBRANCH)
   - Task 선택
   - "실험 시작" 버튼 클릭

2. 실험 화면에서:
   - 프롬프트 입력
   - "이미지 생성" 버튼 클릭
   - 히스토리 영역에서 생성된 이미지 확인
   - PROMPTBRANCH 모드에서는 프롬프트 diff 하이라이트 확인

3. 실험 종료:
   - "실험 종료" 버튼 클릭

## 데이터 저장

- 생성된 이미지: `backend/outputs/{session_id}/step_{index}.png`
- 프롬프트 텍스트: `backend/outputs/{session_id}/step_{index}.txt`
- 데이터베이스: `backend/experiment.db` (SQLite)

## 데이터 Export

- CSV: `GET /api/export/csv`
- JSON: `GET /api/export/json`

"# HCI2026" 
