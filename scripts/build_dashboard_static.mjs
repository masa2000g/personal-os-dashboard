import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');

function getArg(name, fallback = null) {
  const prefix = `--${name}=`;
  const hit = process.argv.find(arg => arg.startsWith(prefix));
  return hit ? hit.slice(prefix.length) : fallback;
}

function runNodeScript(script, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [script, ...args], {
      cwd: rootDir,
      stdio: ['ignore', 'pipe', 'pipe'],
      env: process.env
    });

    let stdout = '';
    let stderr = '';

    child.stdout.on('data', chunk => { stdout += chunk.toString(); });
    child.stderr.on('data', chunk => { stderr += chunk.toString(); });
    child.on('error', reject);
    child.on('close', code => {
      if (code !== 0) {
        reject(new Error(`${script} failed with code ${code}\n${stderr || stdout}`));
        return;
      }
      resolve(stdout.trim());
    });
  });
}

async function main() {
  const channel = getArg('channel', 'telegram');
  const chatId = getArg('chatId', 'telegram:8766042593');
  const taskLimit = getArg('taskLimit', '10');
  const messageLimit = getArg('messageLimit', '12');
  const memoryLimit = getArg('memoryLimit', '8');

  const exportOutput = await runNodeScript('scripts/export_dashboard_data.mjs', [
    `--channel=${channel}`,
    `--chatId=${chatId}`,
    `--taskLimit=${taskLimit}`,
    `--messageLimit=${messageLimit}`,
    `--memoryLimit=${memoryLimit}`
  ]);

  const htmlPath = path.join(rootDir, 'personal-os-dashboard.html');
  const html = await fs.readFile(htmlPath, 'utf8');

  await fs.mkdir(distDir, { recursive: true });
  await fs.writeFile(path.join(distDir, 'index.html'), html, 'utf8');
  await fs.writeFile(path.join(distDir, 'dashboard-data.json'), `${exportOutput}\n`, 'utf8');
  await fs.writeFile(path.join(distDir, '.nojekyll'), '', 'utf8');

  console.log(JSON.stringify({
    ok: true,
    distDir,
    files: ['index.html', 'dashboard-data.json', '.nojekyll']
  }, null, 2));
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
