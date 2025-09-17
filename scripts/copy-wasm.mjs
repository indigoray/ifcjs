// 설치 후 web-ifc.wasm을 public/wasm 으로 복사해 런타임에서 접근 가능하도록 합니다.
// 크로스 플랫폼 동작을 위해 Node fs API 사용.
import { mkdir, copyFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const from = 'node_modules/web-ifc/web-ifc.wasm';
const to = 'public/wasm/web-ifc.wasm';

async function main() {
  try {
    await mkdir(dirname(to), { recursive: true });
    await copyFile(from, to);
    console.log(`[copy-wasm] Copied ${from} -> ${to}`);
  } catch (err) {
    console.warn('[copy-wasm] Skip copy. Install deps first or missing web-ifc.', err?.message);
  }
}

main();

