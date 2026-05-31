const { downloadArtifact } = require('@electron/get');
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const version = require('../node_modules/electron/package.json').version;
const electronDir = path.resolve(__dirname, '../node_modules/electron');
const distDir = path.join(electronDir, 'dist');
const exePath = path.join(distDir, 'electron.exe');

if (fs.existsSync(exePath)) {
  process.exit(0);
}

async function main() {
  console.log('Скачивание Electron', version, '...');
  const zip = await downloadArtifact({
    version,
    artifactName: 'electron',
    platform: 'win32',
    arch: 'x64',
  });

  fs.mkdirSync(distDir, { recursive: true });
  // extract-zip нестабилен на некоторых системах — используем tar (Windows 10+)
  execSync(`tar -xf "${zip}" -C "${distDir}"`, { stdio: 'inherit' });

  if (!fs.existsSync(exePath)) {
    throw new Error('electron.exe не найден после распаковки');
  }

  fs.writeFileSync(path.join(electronDir, 'path.txt'), 'electron.exe', { encoding: 'utf8' });
  console.log('Electron установлен:', exePath);
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
