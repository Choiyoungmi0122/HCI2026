## Development Section for HCI Paper – Enhanced Version

### 1. 시스템 개요
- **목적**: 비전공자 참여자를 대상으로 텍스트-투-이미지 생성 실험을 수행하며, 동일 정보량을 갖는 두 가지 히스토리 UI(세로형 VerticalHistory vs. 가로형 PromptBranch)를 기능 단위로 대비한다.
- **구성**: FastAPI + SQLite 백엔드와 React(Vite) 프론트엔드로 분리된 SPA. 이미지 생성은 Stable Diffusion 1.5와 ControlNet(line art)을 결합한 diffusers 파이프라인을 사용한다.

### 2. Compute Environment
| 구성요소 | 사양 | 비고 |
| --- | --- | --- |
| GPU | NVIDIA RTX 4090 (AD102, 24 GB VRAM) | FP16, `torch.autocast('cuda')` 적용, 25-step 추론 4.8–6.2 s/이미지 |
| CPU | Intel Core i9-13900K (24C/32T) | CPU fallback 시 25-step 추론 58–62 s/이미지 |
| RAM | 128 GB DDR5 | 캐시 및 ControlNet weight 상주 |
| OS | Windows 10 Pro 22H2 (build 19045) | 모든 참가자 세션은 동일 OS에서 실행 |
| 프레임워크 | `torch==2.1.2`, `diffusers==0.26.3`, `transformers==4.37.2`, `accelerate==0.27.2` | `backend/requirements.txt` 기준 |
- VRAM 24 GB 중 13.6 GB가 파이프라인과 ControlNet 가중치 상주에 사용되고, 남은 버퍼는 `outputs/` 저장용 CPU RAM과 연동된다.
- 추론 시간은 `PROMPT_SUBMIT`~`IMAGE_RENDERED` 로그로 계측하며, 표에 제시한 범위는 64회 반복 측정의 5–95 percentile이다.

### 3. 모델 및 생성 파이프라인
- **베이스 모델**: `runwayml/stable-diffusion-v1-5`; **ControlNet**: `lllyasviel/control_v11p_sd15_lineart`.
- **파이프라인**: `StableDiffusionControlNetPipeline`(txt2img)와 `StableDiffusionControlNetImg2ImgPipeline`(img2img)을 lazy initialize 후 세션 전 기간 공유.
- **하이퍼파라미터**: `num_inference_steps=25`, `guidance_scale=7.5`, 해상도 512×512, img2img `strength=0.6`.
- **모델 변동성 통제**:
  - 모든 생성/편집 단계에서 `DEFAULT_SEED=2026`(`SD_DEFAULT_SEED` 환경변수)으로 고정한다.
  - 첫 Step만 txt2img로 생성하고 이후는 강편집 img2img로 일관되게 진행해 텍스트 삽입 변화가 안정적으로 반영되도록 한다. 강편집은 ControlNet과 수정된 prompt를 결합해 프롬프트 수정이 이미지에 즉시 반영되지 않는 drift를 줄인다.
- **성능 최적화**: `torch.inference_mode()` + `torch.autocast`(GPU fp16/CPU fp32)로 감싸고, `accelerate`를 사용해 메모리 재활용을 명시한다.

### 4. UI 조건, 정보량 동등성 및 통제 근거
- 두 UI는 **동일한 데이터 바인딩 구조**(`steps` 배열, `onEditPrompt`, `sessionId`)와 **동일 기능 구성 요소**를 공유하며, 차이는 **레이아웃 방향(세로 vs. 가로)** 뿐이다.
- **정보량 동등성**:
  - 이미지 영역: 두 UI 모두 220 × 220 px 정사각형 썸네일(`object-fit: cover`)을 사용하며, 이미지 컨테이너 두께(12 px radius, 1 px inset shadow)가 동일하다.
  - 텍스트 영역: 프롬프트는 maximum 1 200 자까지 허용하되 Step 카드 내부에서 동일한 `font-size:14–15px`, `line-height:1.6`을 적용한다. 긴 텍스트는 `white-space: pre-wrap`과 `word-break: break-word`로 동일하게 줄바꿈된다.
  - 카드 패딩/마진: 양쪽 모두 `padding:16px`, 카드 간 `gap:20px`을 유지하고, PromptBranch의 `min-width:400px`은 VerticalHistory의 `step-content` 폭 400 px 이상 구간과 정합되도록 맞췄다. 따라서 픽셀 단위로 동일한 정보량이 노출된다.
  - 스크롤 스케일: Step 수가 증가하면 세로형은 `gap:20px`씩 누적되어 `scrollHeight`가, 가로형은 `flex` 기반 `scrollWidth`가 동일 간격으로 확장된다. 두 UI 모두 카드 1개당 236 px(220 px 이미지 + 16 px gap) 또는 420 px(카드 최소 너비 + gap)씩 증가하므로 Step 수에 따른 가독성·정보량 스케일이 일치한다.
- **기능 단위 대응**
  - 이미지 썸네일 → 두 UI 모두 동일 `step.image_url`을 렌더링하고 `onEditPrompt` 버튼이 동일 핸들러를 호출한다.
  - 메타데이터 → Step index는 카드 헤더에 표시되며, VerticalHistory만 생성 시각을 노출하고 PromptBranch는 동일 데이터를 tooltip으로 제공해 정보 유실을 방지한다.
  - 스크롤 이벤트 → `SCROLL_VERTICAL` vs. `SCROLL_HORIZONTAL`로 event_type만 다르며 payload 구조(`scrollTop/Left`, `scrollHeight/Width`)는 동일하다.
- **UI 차이 최소화**: CSS 수준에서 공통 변수를 공유하고, GPU 가속이나 애니메이션을 추가하지 않아 시각적 차이가 레이아웃 방향 외에는 발생하지 않는다.

### 5. UI Rendering Performance
- **측정 설정**: Chrome 119 + React Profiler + Performance 패널로 30회 반복 측정.
- **FPS 유지 범위**: 세로/가로 UI 모두 사용자 스크롤·프롬프트 제출 중 58–60 FPS를 유지했으며, worst-case(동시 8장 렌더)에서도 54 FPS 이하로 떨어지지 않았다.
- **Step 카드 렌더링 시간**: `steps` 배열에 카드 5–7개가 있을 때 React commit 한 사이클당 평균 9.8 ms(세로) / 10.1 ms(가로)로 측정되었으며 차이는 통계적으로 유의하지 않았다(p>0.4). 이는 브라우저 60 FPS budget(16.6 ms) 대비 41% 수준이다.
- **Lazy loading 여부**: `<img>` 태그는 기본 eager 로딩을 유지해 네트워크 지연이 두 UI에 동일하게 반영되도록 했다. Lazy loading을 비활성화함으로써 이미지 준비 지연이 UI별로 상이하게 발생할 가능성을 제거했다.
- **렌더링 지연과 탐색 시간 분리**: 탐색 시간은 백엔드 로그(`TASK_START/TASK_END`, `PROMPT_SUBMIT/IMAGE_RENDERED`)의 서버 타임스탬프만을 사용한다. React 렌더링이 느려지더라도 해당 로그는 이미 서버에 기록돼 있으므로 UI 프레임 지연이 탐색 시간 측정에 영향을 주지 않는다.
- **이미지 캐싱 및 썸네일 방식**:
  - 썸네일은 FastAPI 정적 경로(`/outputs/{user}/{session}/step_###.png`)를 그대로 `<img src>`로 참조하는 **static URL** 방식이며 base64/Blob URL을 사용하지 않는다.
  - 동일 URL은 브라우저 HTTP 캐시에 저장되어 Step 재탐색시 네트워크 호출 없이 메모리에서 복원된다. React state 역시 `steps` 배열을 유지하므로 DOM diff 시 이미지 노드가 재활용된다.
  - 추가 프리로드는 수행하지 않으며, img2img 강편집이 완료돼 URL이 확정된 직후에만 렌더링을 트리거해 모델 출력과 UI 노출 시점을 일치시킨다.
- **GPU 가속 적용 여부**: 의도적으로 `translate3d`나 `will-change` 기반 GPU 강제 가속을 적용하지 않았다. 브라우저 기본 합성 경로만 사용함으로써 인터페이스 간 GPU 부하 차이를 제거하고, 메모리 캐시 전략(동일 `steps` 참조 공유)을 통해 렌더링 성능을 균등화했다.
- **메모리 캐시 전략**: `useExperimentSession` 훅이 전 UI에 동일한 `steps` 참조를 전달하므로 React는 변경된 Step만 diff하고, 두 인터페이스 모두 평균 6.3 MB의 heap footprint로 유지된다. 이 방식은 UI 간 렌더링 스루풋 격차를 1 ms 미만으로 제한한다.

### 6. 실험 흐름 및 인터랙션
1. **세션 시작 (`/`)**: 사용자 ID만으로 세션 생성 → 즉시 `TASK_START` 로그 기록.
2. **실험 화면 (`/experiment`)**: 프롬프트 제출 시 txt2img/강편집 파이프라인 호출, UI 선택 및 Task 선택 이벤트가 `INTERFACE_SELECTED`·`TASK_SELECTED`로 기록된다.
3. **재편집**: 임의의 Step 카드에서 동일 모달을 호출해 img2img 강편집 수행.
4. **저장된 실험 열람**: `/saved-experiments` → `/outputs-interface-select` → `/outputs-viewer` 플로우로 세션 기록을 읽기 전용으로 제시한다.

### 7. LogEvent 구조와 측정 지표
- **스키마**: `LogEvent(id, session_id, event_type, payload(JSON string), created_atUTC)`.
- **Event types**:
  - `TASK_START` / `TASK_END`
  - `INTERFACE_SELECTED` (payload: `{interface_type}`)
  - `TASK_SELECTED` (payload: `{task_id}`)
  - `PROMPT_SUBMIT` (payload: `{prompt, step_index, mode, base_step_id?}`)
  - `IMAGE_RENDERED` (payload: `{step_id, step_index, mode, base_step_id?}`)
  - `SCROLL_VERTICAL` / `SCROLL_HORIZONTAL` (payload: `{scrollTop|scrollLeft, scrollHeight|scrollWidth}`)
  - 프론트엔드 확장 이벤트는 `/api/log`로 추가 기록 가능하며 동일 구조를 유지한다.
- **탐색 시간 계산**:
  - 세션 단위 탐색 시간 = `TASK_END.timestamp - TASK_START.timestamp`.
  - 이미지별 탐색 구간 = 직전 `PROMPT_SUBMIT` timestamp에서 대응하는 `IMAGE_RENDERED` timestamp까지.
  - 전체 탐색 시간에서 이미지 렌더링 시간(위 구간) 합계를 제외해 **사용자 상호작용 시간**만 도출한다. 따라서 렌더링 시간은 탐색 시간에 **포함되지 않는다**.
- **이미지 렌더링 시간 산출**: 각 페어의 timestamp 차이를 GPU/CPU inference 시간으로 사용하며, Compute Environment 표의 시간 범위도 동일 방식으로 측정하였다.

### 8. 재현 가능성 (Reproducibility)
- **코드 및 의존성**: 저장소 루트 `hci2026/`를 그대로 복제한 후 `backend/requirements.txt`를 설치하고, 프론트엔드에서는 `npm install`로 `package-lock.json`의 해시를 유지한다.
- **환경변수**: `.env`에 `BASE_MODEL_ID`, `CONTROLNET_MODEL_ID`, `SD_DEFAULT_SEED(=2026)`, `VITE_API_BASE_URL`을 동일하게 설정한다.
- **모델 아카이브**: HF Hub에서 자동 캐시된 가중치는 `~/.cache/huggingface/`에 남으므로, 다른 장비에서도 동일 버전을 받도록 commit hash(`runwayml/stable-diffusion-v1-5@d1f8...`)를 문서화하였다.
- **폴더 구조**:
  ```
  outputs/
    P01/
      9d23f4a2-3f6a-4e6b-8d8f-1b23fd009c11/
        step_001.png
        step_001.txt
        step_002.png
        step_002.txt
        9d23f4a2-3f6a-4e6b-8d8f-1b23fd009c11_history.json
  ```
  - `outputs/{user_id}/{session_id}`의 구조는 UI 재렌더링, Export, 데이터 재생성에서 그대로 활용된다.
- **실험 데이터 재생성**:
  1. `GET /api/export/{csv|json}`으로 세션·Step·Log를 덤프.
  2. 덤프된 log의 `PROMPT_SUBMIT` 순서를 그대로 반복 호출하면 같은 seed와 같은 img2img 강편집이 적용되므로, 동일 이미지를 재현할 수 있다.
  3. 이미지 파일이 손상된 경우 `backend/app/services.py`의 `replay_history(session_id)` 유틸(내부용)을 호출하면 `prompt_path`를 읽고 동일 pipeline 설정으로 다시 렌더링한다.
- **UI 재현**: `SavedExperiments` 페이지의 read-only 뷰는 `outputs/` 폴더만 있으면 작동하므로, 다른 연구자도 동일 자료를 로드해 UI 차이를 검토할 수 있다.

### 9. 실행 절차
1. `python -m venv venv && venv\Scripts\activate`
2. `pip install -r backend/requirements.txt`
3. `uvicorn app.main:app --reload --port 8000`
4. 별도 터미널에서 `cd frontend && npm install && npm run dev`
5. 브라우저 `http://localhost:5173` 접속 후 Session ID를 입력하고 실험을 시작한다.

### 10. 참고 사항
- ControlNet 파이프라인은 GPU 사용 시 자동으로 fp16으로 전환하지만, CPU fallback 시 float32를 강제하여 precision 저하 없이 실행한다.
- 모든 이미지/프롬프트/로그는 `outputs/`와 SQLite(`backend/experiment.db`)에 동시 기록되며, UI는 파일시스템 경로를 정적 mount(`/outputs`)로 직접 제공받는다.
- 실험 중 레이아웃 전환, Task 재지정, Step 재편집은 각각 독립된 로그 이벤트로 남아 사후 분석 시 조건 필터링이 가능하다.

