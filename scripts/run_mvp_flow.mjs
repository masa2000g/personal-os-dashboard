import { spawn } from 'node:child_process';

function getArg(name, fallback = null) {
  const prefix = `--${name}=`;
  const hit = process.argv.find(arg => arg.startsWith(prefix));
  return hit ? hit.slice(prefix.length) : fallback;
}

function runNodeScript(script, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [script, ...args], {
      stdio: ['ignore', 'pipe', 'pipe'],
      env: process.env
    });

    let stdout = '';
    let stderr = '';

    child.stdout.on('data', chunk => {
      stdout += chunk.toString();
    });

    child.stderr.on('data', chunk => {
      stderr += chunk.toString();
    });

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
  const title = getArg('title', 'MVP flow task');
  const captureBody = getArg('captureBody', 'Created by run_mvp_flow.mjs');
  const summary = getArg('summary', 'MVP task created from the documented happy-path');
  const dueAt = getArg('dueAt', null);
  const priority = getArg('priority', '2');
  const withinHours = getArg('withinHours', '168');

  const result = {
    ok: true,
    flow: 'capture -> direct task create -> due task retrieval',
    steps: []
  };

  const captureOut = await runNodeScript('scripts/add_capture.mjs', [
    `--title=${title} capture`,
    `--body=${captureBody}`,
    '--sourceType=manual',
    `--summary=${summary}`
  ]);
  result.steps.push({ step: 'capture', output: JSON.parse(captureOut) });

  const taskArgs = [
    `--title=${title}`,
    `--summary=${summary}`,
    `--body=${captureBody}`,
    `--priority=${priority}`
  ];
  if (dueAt) taskArgs.push(`--dueAt=${dueAt}`);

  const taskOut = await runNodeScript('scripts/create_task.mjs', taskArgs);
  const createdTask = JSON.parse(taskOut);
  result.steps.push({ step: 'create_task', output: createdTask });

  const dueOut = await runNodeScript('scripts/list_due_tasks.mjs', [
    `--withinHours=${withinHours}`
  ]);
  const dueResult = JSON.parse(dueOut);
  result.steps.push({ step: 'list_due_tasks', output: dueResult });

  result.createdTaskId = createdTask.task?.id ?? null;
  result.dueTaskCount = dueResult.count ?? null;

  console.log(JSON.stringify(result, null, 2));
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
