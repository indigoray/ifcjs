# Repository Guidelines

이 저장소는 ifc.js를 이용한 간단한 IFC 뷰어 데모를 제공합니다. 기본 툴체인은 TypeScript + Vite, 품질 도구는 ESLint/Prettier, 테스트는 Vitest를 기준으로 합니다.

## Project Structure & Module Organization
- `public/`: 정적 자산과 샘플 모델(`public/models/*.ifc`), `index.html`
- `src/main.ts`: 앱 엔트리, 뷰어 부트스트랩
- `src/viewer/ifc-viewer.ts`: `IfcViewerAPI` 초기화·설정
- `src/ui/`: 버튼·패널 등 UI 컴포넌트
- `src/styles/`: 전역/컴포넌트 스타일
- `tests/`: 단위·통합 테스트, 테스트 픽스처

## Build, Test, and Development Commands
- Node `>= 18` 권장
- `npm ci`: 의존성 설치
- `npm run dev`: Vite 개발 서버(HMR)
- `npm run build`: 프로덕션 번들(`dist/`)
- `npm run preview`: 프로덕션 번들 미리보기
- `npm run test`: Vitest 실행
- `npm run lint`: ESLint 규칙 검사
- `npm run format`: Prettier 포맷 적용

## Coding Style & Naming Conventions
- 들여쓰기 2 spaces, TypeScript 우선
- 파일/폴더: `kebab-case`; 클래스: `PascalCase`; 함수/변수: `camelCase`; 상수: `UPPER_SNAKE_CASE`
- import 정리: 외부 → 내부 순. 경로 별칭 `@/`(설정 시) 기준은 `src/`
- PR 전에 `npm run lint && npm run format && npm test` 통과 필수

## Testing Guidelines
- 프레임워크: Vitest(+ jsdom)
- 커버리지 목표: 라인/브랜치 80%
- 명명 규칙: `tests/*.test.ts`; 통합 테스트는 `tests/integration/`
- `web-ifc`/뷰어는 모킹하고, 로더/상태/유틸 로직을 우선 검증
- 대형 IFC는 커밋하지 말고, 작은 샘플만 `public/models/`에 보관

## Commit & Pull Request Guidelines
- Conventional Commits: `feat`, `fix`, `chore`, `docs`, `refactor`, `test` 등
- 예시: `feat(viewer): add section cut controls`
- PR 포함: 변경 요약, 재현/검증 단계, 관련 이슈 링크, 전/후 스크린샷·GIF, 테스트 영향/커버리지 결과
- 한 PR은 하나의 주제에 집중하고 변경 범위를 작게 유지

## Security & Configuration Tips
- 외부 모델 URL·키는 `.env.local`로 관리(커밋 금지). 배포용은 안전한 시크릿 사용
- 대형 IFC는 Git LFS 사용을 고려. 기본 저장소에는 소형 샘플만 유지
- 브라우저 권한(파일 접근 등) 안내를 UI에 명시하고, 네트워크 요청 출처를 제한
