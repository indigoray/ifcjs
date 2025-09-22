// 엔트리: DOM 바인딩, 뷰어 생성, 간단한 이벤트 연결
import { createViewer } from './viewer/ifc-viewer';
import { Vector3 } from 'three';
import { renderTree, activateTreeNode } from './ui/tree';
import { renderPropertyGrid, clearPropertyGrid } from './ui/property-grid';

const app = document.getElementById('app')!;
const fileInput = document.getElementById('file-input') as HTMLInputElement;
const sampleSelect = document.getElementById('sample-select') as HTMLSelectElement;
const fitBtn = document.getElementById('fit-btn') as HTMLButtonElement;
const gridBtn = document.getElementById('grid-btn') as HTMLButtonElement;
const axesBtn = document.getElementById('axes-btn') as HTMLButtonElement;
const clearBtn = document.getElementById('clear-btn') as HTMLButtonElement;
const treeBtn = document.getElementById('tree-btn') as HTMLButtonElement;
const propsBtn = document.getElementById('props-btn') as HTMLButtonElement;
const treePanel = document.getElementById('tree-panel') as HTMLDivElement;
const treeRoot = document.getElementById('tree-root') as HTMLDivElement;
const propsPanel = document.getElementById('props-panel') as HTMLDivElement;
const propsRoot = document.getElementById('props-root') as HTMLDivElement;
const dropMask = document.getElementById('drop-mask') as HTMLDivElement;

const { viewer, loadFromFile, loadFromUrl, fit, toggleGrid, toggleAxes, disposeAllModels } = createViewer(app);

// 파일 선택 로드
fileInput.addEventListener('change', async (e) => {
  const file = (e.target as HTMLInputElement).files?.[0];
  if (file) await replaceModelByFile(file);
});

// 버튼 액션
fitBtn.addEventListener('click', fit);
gridBtn.addEventListener('click', toggleGrid);
axesBtn.addEventListener('click', toggleAxes);
clearBtn.addEventListener('click', clearSelection);
treeBtn.addEventListener('click', () => treePanel.classList.toggle('show'));
propsBtn.addEventListener('click', () => propsPanel.classList.toggle('show'));

// 드래그 앤 드롭 로드
['dragenter', 'dragover'].forEach((type) => {
  window.addEventListener(type, (ev) => {
    ev.preventDefault();
    dropMask.classList.add('show');
  });
});

['dragleave', 'drop'].forEach((type) => {
  window.addEventListener(type, (ev) => {
    ev.preventDefault();
    if (type === 'drop') {
      const dt = (ev as DragEvent).dataTransfer;
      const file = dt?.files?.[0];
      if (file) void replaceModelByFile(file);
    }
    dropMask.classList.remove('show');
  });
});

// 샘플 선택기: 선택 변경 시 해당 모델 로드
sampleSelect.addEventListener('change', async (e) => {
  const url = (e.target as HTMLSelectElement).value;
  if (!url) return;
  await replaceModelByUrl(url);
});

// 초기 샘플 자동 선택: XL → Large → Medium → Small 순으로 존재하는 파일을 고릅니다.
(async function initDefaultSample() {
  const candidates = ['/models/xl-03.ifc', '/models/large-05.ifc', '/models/medium-02.ifc', '/models/small-01.ifc'];
  for (const u of candidates) {
    try {
      const res = await fetch(u, { method: 'HEAD' });
      if (res.ok) {
        sampleSelect.value = u;
        await replaceModelByUrl(u);
        break;
      }
    } catch {}
  }
})();

// 트리 생성 로직: 공간 구조를 가져와 렌더링하고 클릭 시 하이라이트
async function populateTree(modelID: number) {
  try {
    const structure = await viewer.IFC.getSpatialStructure(modelID, true);
    // 이전 highlight(페이드 아웃) 상태 해제 후 트리를 렌더링합니다.
    try { viewer.IFC.selector.unHighlightIfcItems(); } catch {}
    renderTree(treeRoot, structure as any, {
      onSelect: async (id) => {
        try {
          // 혹시 남아있는 페이드 상태가 있으면 먼저 해제합니다.
          try { viewer.IFC.selector.unHighlightIfcItems(); } catch {}
          // 이전 선택도 정리
          try { viewer.IFC.selector.unpickIfcItems(); } catch {}
          // 페이드 없이 선택만 표시합니다.
          await viewer.IFC.selector.pickIfcItemsByID(modelID, [id], false, true);
          await populateProps(modelID, id);
        } catch {
          // ignore selection errors
        }
      },
    });
    treePanel.classList.add('show');
  } catch (e) {
    console.warn('Failed to build IFC tree:', e);
  }
}

// 모델 교체 로직: 기존 모델 제거 → 선택 초기화 → 새 모델 로드 → 트리/속성 반영
async function replaceModelByUrl(url: string) {
  try {
    clearSelection();
    disposeAllModels();
    const id = await loadFromUrl(url);
    if (id != null) await populateTree(id);
  } catch (e) {
    console.warn('Failed to replace model:', e);
  }
}

// 파일 로드 시에도 기존 장면을 비우고 동일한 교체 플로우를 사용합니다.
async function replaceModelByFile(file: File) {
  try {
    clearSelection();
    disposeAllModels();
    const id = await loadFromFile(file);
    if (id != null) await populateTree(id);
    sampleSelect.value = '';
  } catch (e) {
    console.warn('Failed to load IFC file:', e);
  }
}

// 3D 뷰 선택: 드래그 회전과 단순 클릭을 구분하여 처리
// - pointerdown에서 위치 저장 → pointermove로 이동량 측정 → pointerup에서 임계값 이하 & 회전 중이 아니면 선택 수행
(() => {
  const canvas = viewer.context.getDomElement();
  const controls = viewer.context.getIfcCamera().cameraControls as any;
  let isPointerDown = false;
  let downX = 0, downY = 0;
  const moveThreshold = 6; // px
  const eps = 1e-3; // 카메라 이동 허용 오차
  const downPos = new Vector3();
  const downTarget = new Vector3();
  const upPos = new Vector3();
  const upTarget = new Vector3();

  function updateMouseFromEvent(e: PointerEvent) {
    const bounds = canvas.getBoundingClientRect();
    const nx = ((e.clientX - bounds.left) / bounds.width) * 2 - 1;
    const ny = -((e.clientY - bounds.top) / bounds.height) * 2 + 1;
    try {
      const mouse: any = (viewer as any).context.mouse;
      mouse.position.x = nx;
      mouse.position.y = ny;
      mouse.rawPosition.x = e.clientX;
      mouse.rawPosition.y = e.clientY;
    } catch {}
  }

  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return; // 좌클릭만 선택 트리거
    isPointerDown = true;
    downX = e.clientX; downY = e.clientY;
    try {
      controls.getPosition(downPos);
      controls.getTarget(downTarget);
    } catch {}
  });

  canvas.addEventListener('pointerup', async (e) => {
    if (!isPointerDown) return;
    isPointerDown = false;
    const dx = Math.abs(e.clientX - downX);
    const dy = Math.abs(e.clientY - downY);
    const moved = dx > moveThreshold || dy > moveThreshold;
    try {
      controls.getPosition(upPos);
      controls.getTarget(upTarget);
    } catch {}
    const cameraMoved = upPos.distanceTo(downPos) > eps || upTarget.distanceTo(downTarget) > eps;
    if (moved || cameraMoved) return; // 회전/이동 제스처로 간주 → 선택 무시

    try {
      // 클릭 지점으로 마우스 좌표를 갱신해 정확한 레이캐스트 보장
      updateMouseFromEvent(e);
      try { viewer.IFC.selector.unHighlightIfcItems(); } catch {}
      const picked = await viewer.IFC.selector.pickIfcItem(false, true);
      if (!picked || picked.modelID == null || picked.id == null) return;
      const modelID = picked.modelID as number;
      const id = picked.id as number;
      await populateProps(modelID, id);
      activateTreeNode(treeRoot, id);
      treePanel.classList.add('show');
    } catch {}
  });
})();

// 선택 해제: 선택/프리선택/하이라이트 상태를 모두 초기화
function clearSelection() {
  try { viewer.IFC.selector.unpickIfcItems(); } catch {}
  try { viewer.IFC.selector.unPrepickIfcItems(); } catch {}
  try { viewer.IFC.selector.unHighlightIfcItems(); } catch {}
  // 라이브러리 내부 페이드 메쉬가 남았을 가능성에 대비해 원본 모델을 강제로 장면에 복구
  try {
    const scene = viewer.context.getScene();
    viewer.context.items.ifcModels.forEach((model: any) => {
      const faded = model.userData?.['ifcjsFadedModel'];
      if (!model.parent) scene.add(model);
      if (faded && faded.parent) faded.removeFromParent();
    });
  } catch {}
  document.querySelectorAll('.tree-node-label.active').forEach((n) => n.classList.remove('active'));
  clearPropertyGrid(propsRoot);
}

// 키보드 ESC로도 선택 해제 지원
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') clearSelection();
});

// 속성 패널 채우기
async function populateProps(modelID: number, expressID: number) {
  try {
    // 간접/재귀 속성 포함해 풍부한 정보 취득
    const props = await viewer.IFC.getProperties(modelID, expressID, true, true);
    await renderPropertyGrid(propsRoot, props);
  } catch (e) {
    console.warn('Failed to load properties:', e);
  }
}
