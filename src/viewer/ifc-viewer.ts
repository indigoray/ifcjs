// ifc.js 기반 최소 뷰어 유틸
// - IfcViewerAPI 초기화, WASM 경로 설정, 그리드/축, 파일 로드 기능 제공

import { IfcViewerAPI } from 'web-ifc-viewer';
import { Color, Box3, Sphere, Vector3 } from 'three';

export type IfcDemoViewer = {
  viewer: IfcViewerAPI;
  toggleGrid(): void;
  toggleAxes(): void;
  fit(): void;
  loadFromFile(file: File): Promise<number | null>;
  loadFromUrl(url: string): Promise<number | null>;
  getCurrentModelID(): number | null;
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

  // 초기 표시: 그리드/축 생성 및 표시
  viewer.grid.setGrid();
  viewer.axes.setAxes();
  // 레이캐스터: three-mesh-bvh 가속 레이캐스트의 최근접만 반환하도록 설정(정확한 전면 선택)
  try {
    const rc: any = (viewer as any).context.ifcCaster;
    if (rc?.raycaster) rc.raycaster.firstHitOnly = true;
  } catch {}

  async function loadFromFile(file: File) {
    const url = URL.createObjectURL(file);
    try {
      const model = await viewer.IFC.loadIfcUrl(url, true);
      currentModelID = model?.modelID ?? null;
      viewer.context.renderer.postProduction.active = true;
      fit();
      return currentModelID;
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  async function loadFromUrl(url: string) {
    const model = await viewer.IFC.loadIfcUrl(url, true);
    currentModelID = model?.modelID ?? null;
    viewer.context.renderer.postProduction.active = true;
    fit();
    return currentModelID;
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

  return { viewer, toggleGrid, toggleAxes, fit, loadFromFile, loadFromUrl, getCurrentModelID };
}
