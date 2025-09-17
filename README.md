# ifc.js Demo Viewer

간단한 ifc.js 데모 뷰어로, 파일 업로드/드롭, 샘플 선택, 3D 선택과 동기화되는 트리/프로퍼티 패널을 제공합니다. Vite + TypeScript 기반이며, 렌더링은 three.js, 파싱은 web-ifc(WASM)를 사용합니다.

## 주요 기능
- 파일 로드
  - 파일 선택/드래그 앤 드롭(.ifc/.ifczip)
  - 샘플 드롭다운(4종 크기: Small/Medium/Large/XL)
- 뷰어 컨트롤
  - Grid, Axes 토글
  - Fit(모델 기준): IFC 모델의 경계(Box3→Sphere)로 카메라 프레이밍
- 선택 & 동기화
  - 3D 클릭 선택 ↔ 트리(공간 구조) 하이라이트, 속성 패널 갱신
  - 트리 클릭 시 해당 요소 선택(페이드 없음), 속성 패널 갱신
  - Clear 버튼/ESC로 선택·프리선택·하이라이트 초기화
- 트리/프로퍼티 패널
  - Tree: `IFC.getSpatialStructure()` 결과를 토글 가능한 트리로 표시
  - Properties: `IFC.getProperties()`를 그리드(기본/네이티브/Type/Pset/Material)로 표시
- 정확한 선택
  - 클릭 시 마우스 NDC 좌표를 즉시 반영, three-mesh-bvh의 `firstHitOnly`로 전면 우선 선택
  - 드래그(회전)와 단순 클릭을 이동량/카메라 변화로 구분

## 실행 방법
```bash
# 요구사항: Node.js 18+
npm install --legacy-peer-deps
npm run dev     # http://localhost:5173

# 프로덕션 빌드/미리보기
npm run build
npm run preview
```
- 설치 시 WASM(`web-ifc.wasm`)은 postinstall 스크립트로 `public/wasm/`에 자동 복사됩니다.

## 샘플 모델
- `public/models/small-01.ifc` (~0.7MB)
- `public/models/medium-02.ifc` (~3MB)
- `public/models/large-05.ifc` (~44MB)
- `public/models/xl-03.ifc` (~48MB)

대형 모델은 최초 로딩/파싱이 오래 걸릴 수 있습니다.

## 프로젝트 구조
```
index.html                 # 툴바/패널 UI 컨테이너
src/main.ts               # 이벤트 바인딩, 로드/선택/동기화 로직
src/viewer/ifc-viewer.ts  # IfcViewerAPI 초기화, Fit/Grid/Axes/wasm 설정
src/ui/tree.ts            # 트리 렌더러 및 활성화 헬퍼
src/ui/property-grid.ts   # 속성 그리드 렌더러
public/models/*.ifc       # 샘플 모델
```

## 문제 해결 팁
- WASM 로드 오류: `public/wasm/web-ifc.wasm` 존재 확인(설치 스크립트가 복사)
- 대형 모델이 느릴 때
  - 트리 경량화: `IFC.getSpatialStructure(..., /* includeProperties */ false)`로 전환
  - 속성 경량화: `getProperties(modelID, id, true, false)` 또는 `false, false`
- 명령/구성 파일 위치: `package.json`, `vite.config.ts`, `tsconfig.json`

---
- 실행 커맨드/구성: package.json:1
- 뷰어 초기화/설정: src/viewer/ifc-viewer.ts:1
- 로드/선택/동기화: src/main.ts:1
- 트리/프로퍼티 UI: src/ui/tree.ts:1, src/ui/property-grid.ts:1

