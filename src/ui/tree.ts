// 간단한 IFC 트리 뷰 렌더러
// - getSpatialStructure 결과를 <details>/<summary>로 표현
// - 항목 클릭 시 onSelect(expressID) 콜백 호출

export type IfcTreeNode = {
  expressID: number;
  type: string;
  name?: string;
  children?: IfcTreeNode[];
};

export type TreeOptions = {
  onSelect?: (id: number) => void;
};

export function renderTree(container: HTMLElement, root: IfcTreeNode, opts: TreeOptions = {}) {
  container.innerHTML = '';
  const tree = document.createElement('div');
  tree.appendChild(renderNode(root, opts));
  container.appendChild(tree);
}

function labelOf(node: IfcTreeNode) {
  const base = node.name?.trim() || '';
  const type = node.type?.replace(/^IFC/, '');
  const id = node.expressID;
  return base ? `${type} · ${base} (#${id})` : `${type} (#${id})`;
}

function renderNode(node: IfcTreeNode, opts: TreeOptions): HTMLElement {
  const hasChildren = Boolean(node.children && node.children.length);
  if (!hasChildren) {
    const leaf = document.createElement('div');
    const span = document.createElement('span');
    span.className = 'tree-node-label';
    (span as any).dataset.expressId = String(node.expressID);
    span.textContent = labelOf(node);
    span.addEventListener('click', (e) => {
      e.stopPropagation();
      opts.onSelect?.(node.expressID);
      activateLabel(span);
    });
    leaf.appendChild(span);
    return leaf;
  }

  const details = document.createElement('details');
  details.open = true;
  const summary = document.createElement('summary');
  const label = document.createElement('span');
  label.className = 'tree-node-label';
  (label as any).dataset.expressId = String(node.expressID);
  label.textContent = labelOf(node);
  label.addEventListener('click', (e) => {
    e.stopPropagation();
    opts.onSelect?.(node.expressID);
    activateLabel(label);
  });
  summary.appendChild(label);
  details.appendChild(summary);
  const container = document.createElement('div');
  for (const child of node.children || []) {
    container.appendChild(renderNode(child as IfcTreeNode, opts));
  }
  details.appendChild(container);
  return details;
}

function activateLabel(el: HTMLElement) {
  document.querySelectorAll('.tree-node-label.active').forEach((n) => n.classList.remove('active'));
  el.classList.add('active');
}

// 외부에서 ExpressID로 트리 라벨을 활성화
export function activateTreeNode(container: HTMLElement, expressID: number) {
  const label = container.querySelector(`.tree-node-label[data-express-id="${expressID}"]`) as HTMLElement | null;
  if (!label) return;
  // 조상 details를 모두 펼침
  let p: HTMLElement | null = label.parentElement;
  while (p) {
    if (p.tagName.toLowerCase() === 'details') (p as HTMLDetailsElement).open = true;
    p = p.parentElement as HTMLElement | null;
  }
  document.querySelectorAll('.tree-node-label.active').forEach((n) => n.classList.remove('active'));
  label.classList.add('active');
  label.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}
