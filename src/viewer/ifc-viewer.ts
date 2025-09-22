// ifc.js 기반 최소 뷰어 유틸
// - IfcViewerAPI 초기화, WASM 경로 설정, 그리드/축, 파일 로드 기능 제공

import { IfcViewerAPI } from 'web-ifc-viewer';
import { Color, Box3, Sphere, Vector3 } from 'three';

type LoadExecutor = () => Promise<any>;

export type IfcDemoViewer = {
  viewer: IfcViewerAPI;
  toggleGrid(): void;
  toggleAxes(): void;
  fit(): void;
  loadFromFile(file: File): Promise<number | null>;
  loadFromUrl(url: string): Promise<number | null>;
  getCurrentModelID(): number | null;
  disposeModel(modelID: number | null): void;
  disposeAllModels(): void;
};

export function createViewer(container: HTMLElement): IfcDemoViewer {
  const viewer = new IfcViewerAPI({
    container,
    backgroundColor: new Color(0xf0f3f7),
  });

  // WASM 경로 지정: public/wasm/web-ifc.wasm 로 복사됨
  viewer.IFC.setWasmPath('/wasm/');

  // 보조 요소는 viewer 제공 컴포넌트를 그대로 사용합니다.
  let currentModelID: number | null = null;
  let activeLoadToken = 0;

  // 초기 표시: 그리드/축 생성 및 표시
  viewer.grid.setGrid();
  viewer.axes.setAxes();
  // 레이캐스터: three-mesh-bvh 가속 레이캐스트의 최근접만 반환하도록 설정(정확한 전면 선택)
  try {
    const rc: any = (viewer as any).context.ifcCaster;
    if (rc?.raycaster) rc.raycaster.firstHitOnly = true;
  } catch {}

  function disposeModel(modelID: number | null) {
    if (modelID == null) return;
    try {
      const ctx: any = viewer.context;
      const scene = ctx.getScene();
      const modelsWithId = ctx.items.ifcModels.filter((model: any) => model?.modelID === modelID);
      let closed = false;
      const manager = (viewer.IFC as any).loader?.ifcManager;
      if (manager?.close) {
        try {
          manager.close(modelID, scene);
          closed = true;
        } catch {}
      }
      modelsWithId.forEach((mesh: any) => {
        const faded = mesh.userData?.['ifcjsFadedModel'];
        if (faded) faded.removeFromParent();
        if (!closed) {
          try { ctx.scene.removeModel?.(mesh); } catch {}
          if (mesh.parent) mesh.removeFromParent();
          mesh.geometry?.dispose?.();
          const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          materials.forEach((mat) => mat?.dispose?.());
        }
      });
      ctx.items.ifcModels = ctx.items.ifcModels.filter((model: any) => model?.modelID !== modelID);
      ctx.items.pickableIfcModels = ctx.items.pickableIfcModels.filter((model: any) => model?.modelID !== modelID);
      const shadowDropper = (viewer.IFC as any).shadowDropper;
      try { shadowDropper?.deleteShadow?.(String(modelID)); } catch {}
    } catch {}
  }

  function disposeAllModels() {
    // 모델 ID와 상관없이 현재 씬에 남아 있는 모든 IFC 메쉬를 완전히 제거합니다.
    try {
      const ctx: any = viewer.context;
      const ids = Array.from(
        new Set(
          ctx.items.ifcModels
            .map((model: any) => model?.modelID)
            .filter((id: number | undefined | null): id is number => typeof id === 'number')
        )
      );
      ids.forEach((id) => disposeModel(id));
      ctx.items.ifcModels = [];
      ctx.items.pickableIfcModels = [];
    } catch {}
    currentModelID = null;
  }

  // 마지막으로 호출된 로딩만 유효하도록 토큰을 이용해 경합 상황을 차단합니다.
  async function runExclusiveLoad(executor: LoadExecutor) {
    const token = ++activeLoadToken;
    const model = await executor();
    if (!model) {
      if (token === activeLoadToken) currentModelID = null;
      return null;
    }
    const modelID = model?.modelID ?? null;
    if (token !== activeLoadToken) {
      disposeModel(modelID);
      return null;
    }
    currentModelID = modelID;
    viewer.context.renderer.postProduction.active = true;
    fit();
    return currentModelID;
  }

  async function loadFromFile(file: File) {
    const url = URL.createObjectURL(file);
    try {
      return await runExclusiveLoad(() => viewer.IFC.loadIfcUrl(url, true));
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  async function loadFromUrl(url: string) {
    return await runExclusiveLoad(() => viewer.IFC.loadIfcUrl(url, true));
  }

  function fit() {
    const ctx: any = viewer.context as any;
    const models: any[] = ctx.items?.ifcModels || [];
    if (!models.length) {
      ctx.fitToFrame();
      return;
    }
    // IFC 모델들만의 경계 박스로 카메라를 맞춥니다(그리드/축/하이라이트 제외).
    const box = new Box3();
    models.forEach((m) => box.expandByObject(m));
    const center = new Vector3();
    box.getCenter(center);
    const sphere = new Sphere();
    box.getBoundingSphere(sphere);
    // 여유 반경 확보
    sphere.radius *= 0.6;
    const controls = ctx.getIfcCamera().cameraControls;
    controls.fitToSphere(sphere, true);
  }

  function toggleGrid() {
    viewer.grid.active = !viewer.grid.active;
  }

  function toggleAxes() {
    viewer.axes.active = !viewer.axes.active;
  }

  function getCurrentModelID() {
    return currentModelID;
  }

  return { viewer, toggleGrid, toggleAxes, fit, loadFromFile, loadFromUrl, getCurrentModelID, disposeModel, disposeAllModels };
}
