// Copies the screenshot reader (tesseract.js: worker, LSTM cores, English data) into public/ocr, so
// the "Upload screenshot kode backup" button runs fully on our own origin (CSP, no third party).
// Runs before `dev` and `build`; public/ocr is git-ignored. Works on Windows and macOS.
import { copyFileSync, existsSync, mkdirSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

const require = createRequire(import.meta.url);
const dir = (pkg) => path.dirname(require.resolve(`${pkg}/package.json`));
const out = path.join(process.cwd(), "public", "ocr");

const files = [
  [path.join(dir("tesseract.js"), "dist", "worker.min.js"), "worker.min.js"],
  ...["tesseract-core-lstm.wasm.js", "tesseract-core-simd-lstm.wasm.js", "tesseract-core-relaxedsimd-lstm.wasm.js"].map(
    (file) => [path.join(dir("tesseract.js-core"), file), path.join("core", file)],
  ),
  [
    path.join(dir("@tesseract.js-data/eng"), "4.0.0_best_int", "eng.traineddata.gz"),
    path.join("lang", "eng.traineddata.gz"),
  ],
];

for (const [from, to] of files) {
  const target = path.join(out, to);
  if (existsSync(target) && statSync(target).size === statSync(from).size) continue;
  mkdirSync(path.dirname(target), { recursive: true });
  copyFileSync(from, target);
}
console.log("[ocr] screenshot reader ready in public/ocr");
