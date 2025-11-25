# HCI2026 Experiment Frontend

## 설치 및 실행

1. 의존성 설치:
```bash
npm install
```

2. 개발 서버 실행:
```bash
npm run dev
```

브라우저에서 http://localhost:5173 을 열면 됩니다.

## 빌드

프로덕션 빌드:
```bash
npm run build
```

## 인터페이스 크기 정보

### 세로형 인터페이스 (VerticalHistory)

- **컨테이너 크기**:
  - 최대 높이: `1000px`
  - 너비: `100%` (부모 컨테이너에 맞춤)
  - 세로 스크롤: `overflow-y: auto`

- **Step Card**:
  - 너비: `100%` (컨테이너 너비에 맞춤)
  - 패딩: `16px`
  - Gap: `20px` (카드 간 간격)

- **Step Image**:
  - 너비: `220px`
  - 높이: `220px`
  - 고정 크기: `flex: 0 0 220px`

### 가로형 인터페이스 (PromptBranchHistory)

- **컨테이너 크기**:
  - 너비: `100%`
  - 가로 스크롤: `overflow-x: auto`
  - 세로 스크롤: `overflow-y: hidden`
  - 패딩: `20px 0`

- **Timeline**:
  - 디스플레이: `flex` (가로 배치)
  - Gap: `20px` (카드 간 간격)
  - Flex-wrap: `nowrap` (줄바꿈 없음)

- **Step Card**:
  - 최소 너비: `400px`
  - 최대 너비: `1000px`
  - 고정 크기: `flex: 0 0 auto`
  - 패딩: `16px`

- **Step Image**:
  - 너비: `220px`
  - 높이: `220px`
  - 고정 크기

### 공통 사항

- **Step Image 크기**: 두 인터페이스 모두 동일
  - 너비: `220px`
  - 높이: `220px`
  - 이미지 비율: `object-fit: cover` (비율 유지하며 영역 채움)

