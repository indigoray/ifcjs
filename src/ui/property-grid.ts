// 간단한 속성 그리드 렌더러
// - 기본 속성, 타입, Pset/Type/Material 속성을 표 형태로 표시

export function clearPropertyGrid(container: HTMLElement) {
  container.innerHTML = '';
}

export async function renderPropertyGrid(container: HTMLElement, props: any) {
  clearPropertyGrid(container);

  const root = document.createElement('div');

  // 기본 정보 섹션
  root.appendChild(section('Basic', grid([
    ['ExpressID', props?.ExpressID ?? props?.expressID ?? ''],
    ['GlobalId', props?.GlobalId?.value ?? props?.GlobalId ?? ''],
    ['Name', props?.Name?.value ?? props?.Name ?? ''],
    ['Type', props?.type ?? props?.constructor?.name ?? ''],
  ])));

  // 네이티브 속성(원시형만) 섹션
  const primitives = Object.entries(props || {})
    .filter(([k, v]) => isPrimitive(v) && !['ExpressID', 'GlobalId', 'Name', 'type'].includes(k))
    .map(([k, v]) => [k, stringify(v)]) as [string, string][];
  if (primitives.length) root.appendChild(section('Native', grid(primitives)));

  // 타입 속성
  if (props?.type) {
    const typeObj = props.typeProps || props.type; // 호환
    if (typeObj && typeof typeObj === 'object') {
      const rows = Object.entries(typeObj)
        .filter(([, v]) => isPrimitive(v))
        .map(([k, v]) => [k, stringify(v)]) as [string, string][];
      if (rows.length) root.appendChild(section('Type', grid(rows)));
    }
  }

  // Psets
  const psets = props?.psets || [];
  if (Array.isArray(psets) && psets.length) {
    for (const p of psets) {
      const title = `Pset: ${p?.Name?.value ?? p?.Name ?? ''}`.trim();
      const rows: [string, string][] = [];
      const hasProps = p?.HasProperties || p?.HasProperty || [];
      if (Array.isArray(hasProps)) {
        for (const hp of hasProps) {
          rows.push([hp?.Name?.value ?? hp?.Name ?? '', stringify(hp?.NominalValue)]);
        }
      }
      root.appendChild(section(title, grid(rows)));
    }
  }

  // 재질/재료 속성(있다면)
  const mats = props?.mats || props?.materials || [];
  if (Array.isArray(mats) && mats.length) {
    for (const m of mats) {
      const title = `Material`;
      const rows = Object.entries(m || {})
        .filter(([, v]) => isPrimitive(v))
        .map(([k, v]) => [k, stringify(v)]) as [string, string][];
      if (rows.length) root.appendChild(section(title, grid(rows)));
    }
  }

  container.appendChild(root);
}

function section(title: string, content: HTMLElement) {
  const wrap = document.createElement('div');
  wrap.className = 'section';
  const h = document.createElement('div');
  h.className = 'section-title';
  h.textContent = title;
  wrap.appendChild(h);
  wrap.appendChild(content);
  return wrap;
}

function grid(rows: [string, string][]) {
  const div = document.createElement('div');
  div.className = 'grid';
  for (const [k, v] of rows) {
    const kEl = document.createElement('div');
    kEl.className = 'k';
    kEl.textContent = k;
    const vEl = document.createElement('div');
    vEl.className = 'v';
    vEl.textContent = v ?? '';
    div.appendChild(kEl);
    div.appendChild(vEl);
  }
  return div;
}

function isPrimitive(v: any) {
  return (
    v == null ||
    typeof v === 'string' ||
    typeof v === 'number' ||
    typeof v === 'boolean' ||
    typeof v === 'bigint'
  );
}

function stringify(v: any): string {
  if (v == null) return '';
  if (isPrimitive(v)) return String(v);
  // IFC NominalValue는 { value: ... } 형태인 경우가 많음
  if (typeof v === 'object' && 'value' in v) {
    const val = (v as any).value;
    if (isPrimitive(val)) return String(val);
  }
  try { return JSON.stringify(v); } catch { return String(v); }
}

