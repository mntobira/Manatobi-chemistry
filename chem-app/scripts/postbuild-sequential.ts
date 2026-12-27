/**
 * 第3工程（順次チャンク注入＋esbuild 1ファイルずつ順番ミニファイ＋public静的アセット順序コピー）：
 * 1) Vite本体のOOMを防ぐため copyPublicDir: false でRollupを先に終了させる
 * 2) 生成された `dist/assets/*.js` を1ファイルずつ順番に開き、プレースホルダ差し替え＆esbuildミニファイ
 * 3) `public/` 配下の静的ファイルを `dist/` へ順番にコピーする
 *    （解説入りの下敷き図 `-bw.png` のうち、アプリから参照していないものは配信しない）
 */
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { transformSync } from 'esbuild';

const ROOT = process.cwd();
const CACHE_DIR = resolve(ROOT, '.vite-seq-cache');
const DIST_DIR = resolve(ROOT, 'dist');
const ASSETS_DIR = resolve(DIST_DIR, 'assets');
const PUBLIC_DIR = resolve(ROOT, 'public');
const MARKER_RE = /"__MANATOBI_SEQ_DATA__:([a-z0-9-]+):([A-Z0-9_]+)__"/g;

let replacedTotal = 0;
let minifiedCount = 0;

for (const fname of readdirSync(ASSETS_DIR).sort()) {
  if (!fname.endsWith('.js')) continue;
  const fullPath = resolve(ASSETS_DIR, fname);
  let code = readFileSync(fullPath, 'utf-8');

  if (code.includes('__MANATOBI_SEQ_DATA__:')) {
    code = code.replace(MARKER_RE, (_, key: string, expName: string) => {
      replacedTotal++;
      const rawJson = readFileSync(resolve(CACHE_DIR, `${key}__${expName}.json`), 'utf-8');
      return `JSON.parse(${JSON.stringify(rawJson)})`;
    });
    console.log(`[seq-step3] Injected serialized data into ${fname}`);
  }

  const minified = transformSync(code, {
    loader: 'js',
    minify: true,
    target: 'es2022',
    legalComments: 'none',
  });
  writeFileSync(fullPath, minified.code);
  minifiedCount++;
}

if (replacedTotal === 0) {
  throw new Error('No sequential placeholders were found in dist/assets/*.js');
}

const SKIP_PUBLIC_DIRS = new Set<string>();

// 図の参照はビルド後のJSに文字列そのままで残る。パスを組み立てて -bw の図を指すと配信されないので注意。
const builtCode = readdirSync(ASSETS_DIR)
  .filter((f) => f.endsWith('.js'))
  .map((f) => readFileSync(resolve(ASSETS_DIR, f), 'utf-8'))
  .join('\n');
const SOURCE_FIGURE_RE = /-bw(-sample)?\.png$/;
let skippedSources = 0;

function copyDirSequential(srcDir: string, dstDir: string, isRoot = false): number {
  mkdirSync(dstDir, { recursive: true });
  let count = 0;
  for (const name of readdirSync(srcDir)) {
    if (isRoot && SKIP_PUBLIC_DIRS.has(name)) continue;
    const srcPath = join(srcDir, name);
    const dstPath = join(dstDir, name);
    const st = statSync(srcPath);
    if (st.isDirectory()) {
      count += copyDirSequential(srcPath, dstPath, false);
    } else if (SOURCE_FIGURE_RE.test(name) && !builtCode.includes(`/chemistry/figures/${name}`)) {
      skippedSources++;
    } else {
      copyFileSync(srcPath, dstPath);
      count++;
    }
  }
  return count;
}

const copiedFiles = copyDirSequential(PUBLIC_DIR, DIST_DIR, true);

const missingFigures = [...new Set(builtCode.match(/\/chemistry\/figures\/[A-Za-z0-9_\-/]+\.(png|svg|webp)/g) ?? [])]
  .filter((url) => !existsSync(join(DIST_DIR, url)));
if (missingFigures.length > 0) {
  throw new Error(`Figures referenced by the app are missing from dist: ${missingFigures.join(', ')}`);
}
console.log(`[seq-step3] Injected ${replacedTotal} dataset(s), minified ${minifiedCount} JS chunks, and copied ${copiedFiles} public files sequentially (skipped ${skippedSources} unreferenced source figures).`);
