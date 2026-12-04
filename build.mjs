// Build: src/index.html (nguồn, cú pháp mới) -> index.html (chạy được cả iPhone/Android đời cũ, iOS 11+)
// Chạy: node build.mjs   (cần esbuild: npm i esbuild)
import fs from 'fs';
import { transformSync } from 'esbuild';
const src = fs.readFileSync(new URL('./src/index.html', import.meta.url), 'utf8');
const POLY = "if(!Object.fromEntries)Object.fromEntries=function(it){var o={};Array.from(it).forEach(function(p){o[p[0]]=p[1]});return o};";
const BUILD_VER = new Date(Date.now() + 7 * 3600e3).toISOString().slice(5, 16).replace('T', ' ');
let n = 0;
const out = src.replace(/<script>([\s\S]*?)<\/script>/g, (m, code) => {
  n++;
  // Bọc trong hàm để trình duyệt cũ (iOS 12) không vấp lỗi phạm vi biến của khối {...}
  const js = transformSync(code, { loader: 'js', target: ['es2017', 'safari11', 'chrome61'], charset: 'utf8', legalComments: 'none' }).code;
  return '<script>' + POLY + js.replace(/<\/script/gi, '<\\/script') + '</script>';
});
if (!n) throw new Error('no inline script');
fs.writeFileSync(new URL('./index.html', import.meta.url), out.replace('</body>', '<div style="position:fixed;left:4px;bottom:2px;font-size:9px;opacity:.35;pointer-events:none;z-index:99">v' + BUILD_VER + '</div></body>'));
console.log('built index.html', out.length, 'bytes,', n, 'script(s)');
