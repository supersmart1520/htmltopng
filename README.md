# HTML-to-Edit

정적인 HTML 카드뉴스 파일을 업로드하면 구성 요소(텍스트/도형/이미지)로 분리해
드래그앤드롭으로 편집할 수 있는 캔버스 기반 웹 에디터.

## 🚀 실행

```bash
npm install
npm run dev
```

브라우저에서 `http://localhost:5173` 열기.
데모 모드는 `http://localhost:5173/?demo=1` — 샘플 카드 2종이 자동 로드됩니다.

## ✨ 기능

### 입력
- HTML 파일 **최대 10개 멀티 드래그앤드롭** 업로드
- DOM 파싱 → 텍스트/도형/이미지 오브젝트로 자동 분류
- 원본 CSS 스타일(색상, 폰트, 패딩 등) 초기값 보존

### 캔버스 에디터
- **오브젝트 선택/이동/리사이즈/회전** (Konva Transformer)
- **다중 선택** (Shift+클릭)
- **Auto-fit 뷰포트** — 캔버스 크기에 맞춰 자동 스케일
- **키보드 단축키**
  - `Delete` / `Backspace` — 선택 삭제
  - `Cmd/Ctrl + D` — 복제
  - 화살표 — 1px 이동 (`Shift`+화살표 = 10px)
  - `Esc` — 선택 해제

### 레이어 패널 (좌)
- 레이어 순서 변경 (↑/↓)
- 가시성 on/off, 잠금
- 이름으로 선택

### 속성 패널 (우)
- **텍스트**: 내용, 글자색, 폰트 크기, 굵기, 자간, 행간, 정렬, 폰트 패밀리
- **도형**: 배경색, 테두리(두께/색), 모서리 반경
- **이미지**:
  - **크롭** (1:1, 4:5, 3:4, 16:9, 자유)
  - **오버레이** 레이어 (검정/흰색, 투명도 0~100%)
- 공통: 위치(X/Y), 크기(W/H), 회전, 투명도

### 정렬 도구 (툴바)
- 왼쪽 / 수평 가운데 / 오른쪽
- 위 / 수직 가운데 / 아래
- 수평·수직 **균등 배분** (3개 이상 선택 시)
- 단일 선택: 캔버스 기준 / 다중 선택: 그룹 기준

### 출력
- 현재 슬라이드 **PNG 저장** (2배 해상도)
- 모든 슬라이드 **일괄 PNG 저장**

## 🛠 기술 스택

| 레이어 | 선택 |
|---|---|
| Framework | Vite + React 19 + TypeScript |
| Canvas | Konva.js (`react-konva`) |
| State | Zustand |
| Styling | Tailwind CSS |
| Image Crop | `react-easy-crop` |
| Icons | `lucide-react` |

## 📁 주요 파일

```
src/
├── App.tsx                         # 최상위 레이아웃
├── main.tsx                        # 앱 엔트리
├── hooks/
│   └── useKeyboard.ts              # 글로벌 키보드 단축키
├── lib/
│   ├── types.ts                    # EditableObject / Slide 타입
│   └── htmlParser.ts               # HTML → 오브젝트 리스트 변환 (핵심!)
├── store/
│   └── editorStore.ts              # Zustand 스토어 (슬라이드/선택/정렬/배분)
└── components/
    ├── UploadZone.tsx              # 드래그앤드롭 업로드
    ├── CanvasStage.tsx             # Konva 캔버스 + PNG export
    ├── LayerPanel.tsx              # 레이어 리스트
    ├── PropertyPanel.tsx           # 속성 인스펙터
    ├── Toolbar.tsx                 # 상단 툴바 (정렬 / 추가 / 내보내기)
    ├── SlideThumbnails.tsx         # 하단 슬라이드 네비게이션
    └── CropModal.tsx               # 이미지 크롭 다이얼로그
```

## 🧠 HTML 파서 동작 원리

1. 업로드된 HTML을 **숨겨진 iframe**에 `srcdoc`으로 렌더링
2. 브라우저가 실제 레이아웃을 계산하도록 `fonts.ready` 대기
3. DOM을 순회하며 각 요소에 대해:
   - `getBoundingClientRect()`로 절대 좌표 추출
   - `getComputedStyle()`로 스타일 추출
   - 분류: 텍스트 leaf / 배경·테두리 있는 컨테이너(도형) / `<img>`(이미지)
4. `EditableObject[]`로 평탄화 → 각 오브젝트는 Konva에서 독립적으로 편집 가능

> **Note**: 파서는 best-effort 방식이며 모든 CSS 기능(그라디언트, 복잡한 pseudo-elements, 고급 flex 정렬 등)을
> 픽셀-퍼펙트로 재현하지 않습니다. 파싱 후 에디터에서 수정하는 걸 전제로 합니다.

## 🏗 빌드

```bash
npm run build   # dist/ 에 정적 파일 출력
npm run preview # 빌드 결과 로컬 프리뷰
```

## 🔜 향후 개선

- Undo/redo (Zustand middleware로)
- 복사/붙여넣기
- 그룹화
- SVG 아이콘 라이브러리 내장
- 폰트 업로드
- JSON 프로젝트 저장/불러오기
