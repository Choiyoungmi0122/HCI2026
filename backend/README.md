# HCI2026 Experiment Backend

## 설치 및 실행

1. 가상환경 생성 및 활성화:
```bash
python -m venv venv
# Windows
venv\Scripts\activate
# Linux/Mac
source venv/bin/activate
```

2. 의존성 설치:
```bash
pip install -r requirements.txt
```

3. 환경변수 설정:
필요시 `.env` 파일에 아래 값을 지정할 수 있습니다.
- `BASE_MODEL_ID` (기본: `runwayml/stable-diffusion-v1-5`)
- `CONTROLNET_MODEL_ID` (기본: `lllyasviel/control_v11p_sd15_lineart`)
- `SD_DEFAULT_SEED` (기본: `2026`)

4. 서버 실행 (자세한 로깅 포함):
```bash
uvicorn app.main:app --reload --port 8000 --log-level debug
```

API 문서는 http://localhost:8000/docs 에서 확인할 수 있습니다.

### 백엔드 구조
- `app/main.py`: FastAPI 엔트리 포인트 및 모든 라우트
- `app/t2i_sd15_controlnet.py`: Stable Diffusion 1.5 + ControlNet 파이프라인 로딩 및 이미지 생성
- `app/models.py`, `app/schemas.py`, `app/database.py`: DB 및 스키마 정의
- `outputs/`: 생성된 이미지/프롬프트/메타데이터 저장 위치

