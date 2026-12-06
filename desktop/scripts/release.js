'use strict';
// After `npm run dist`: zip the Chrome extension, then write SHA256SUMS.txt and RELEASE_NOTES.md
// next to the installer, ready to upload to a GitHub release. Usage: node scripts/release.js
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { execFileSync } = require('node:child_process');

const desktop = path.resolve(__dirname, '..'), root = path.resolve(desktop, '..');
const out = path.join(root, 'dist', 'desktop');

function sectionFor(changelog, v) {
  const lines = changelog.split(/\r?\n/), start = lines.findIndex(l => l.startsWith('## ' + v));
  if (start < 0) return null;
  const end = lines.findIndex((l, i) => i > start && l.startsWith('## '));
  return lines.slice(start + 1, end < 0 ? undefined : end).join('\n').trim();
}

function main() {
  const version = require(path.join(desktop, 'package.json')).version;
  const installer = path.join(out, `MosaLive-Setup-${version}.exe`);
  if (!fs.existsSync(installer)) throw new Error('找不到安裝檔，請先執行 npm run dist：' + installer);

  const extManifest = JSON.parse(fs.readFileSync(path.join(root, 'extension', 'manifest.json'), 'utf8'));
  if (extManifest.version !== version) throw new Error(`擴充功能版本 ${extManifest.version} 和 App 版本 ${version} 不一致`);
  const zip = path.join(out, `MosaLive-Chrome-Extension-${version}.zip`);
  fs.rmSync(zip, { force: true });
  execFileSync('powershell.exe', ['-NoProfile', '-Command',
    `Compress-Archive -Path '${path.join(root, 'extension', '*')}' -DestinationPath '${zip}' -Force`], { stdio: 'inherit' });

  const files = [installer, zip];
  const sums = files.map(f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex') + '  ' + path.basename(f)).join('\n') + '\n';
  fs.writeFileSync(path.join(out, 'SHA256SUMS.txt'), sums);

  const notes = sectionFor(fs.readFileSync(path.join(root, 'CHANGELOG.md'), 'utf8'), version);
  if (!notes) throw new Error('CHANGELOG.md 沒有 ' + version + ' 的段落');
  const size = f => (fs.statSync(f).size / 1048576).toFixed(1) + ' MB';
  fs.writeFileSync(path.join(out, 'RELEASE_NOTES.md'), `# MosaLive ${version}

${notes}

## 下載

| 檔案 | 大小 | 用途 |
| --- | --- | --- |
| \`${path.basename(installer)}\` | ${size(installer)} | Windows 安裝檔（桌面 App＋字幕服務） |
| \`${path.basename(zip)}\` | ${size(zip)} | Chrome 擴充功能（安裝檔裡也有一份） |
| \`SHA256SUMS.txt\` | | 檔案校驗碼 |

## 安裝前請先看

- 需要 Windows 10／11 64 位元與 NVIDIA 顯示卡（建議 8 GB；4 GB 只能用「只顯示原文」）。
- Windows 11「智慧型應用程式控制」開啟時無法執行；關閉後無法再開啟，請自行評估。
- 安裝檔沒有數位簽章，SmartScreen 警告請按「其他資訊」→「仍要執行」。
- 第一次開啟會下載約 8 GB 的元件與模型。

完整說明見 [README](https://github.com/howwang0507/MosaLive#readme)。
`);
  console.log('Release files in ' + out + ':\n' + sums);
}

if (require.main === module) {
  try { main(); } catch (error) { console.error(error.message); process.exit(1); }
}
module.exports = { sectionFor };
