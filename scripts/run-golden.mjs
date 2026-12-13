// Runs the golden Python suite under Selenium against ShiftMart: clean, and optionally with each planted bug.
// Usage: node scripts/run-golden.mjs [--bug M3] [--all] [--concurrency 2] [--record evals/results]
//        [--base-url https://host]   (a deployed static build: clean at /, each bug at /m1/ ... /m8/)
import { spawn } from 'node:child_process';
import { createWriteStream, existsSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';

const ROOT = resolve(import.meta.dirname, '..');
const SUITE = join(ROOT, 'fixtures', 'golden-python');
const SERVER = join(ROOT, 'fixtures', 'shiftmart', 'server.mjs');
const SPEC = join(ROOT, 'fixtures', 'shiftmart', 'planted-bugs.json');

const { values: args } = parseArgs({
  options: {
    bug: { type: 'string' },
    all: { type: 'boolean', default: false },
    concurrency: { type: 'string', default: '1' },
    record: { type: 'string' },
    'base-port': { type: 'string', default: '4180' },
    'base-url': { type: 'string' },
  },
});

const BASE_URL = args['base-url'] ? args['base-url'].replace(/\/+$/, '') : null;
if (BASE_URL && !/^https?:$/.test(new URL(BASE_URL).protocol)) {
  console.error('--base-url must be an http or https URL');
  process.exit(1);
}

function pythonPath() {
  if (process.env.PYTHON) return process.env.PYTHON;
  for (const candidate of [join(ROOT, '.venv', 'Scripts', 'python.exe'), join(ROOT, '.venv', 'bin', 'python')]) {
    if (existsSync(candidate)) return candidate;
  }
  return process.platform === 'win32' ? 'python' : 'python3';
}

function run(command, commandArgs, options, logPath) {
  return new Promise((resolvePromise, reject) => {
    const child = spawn(command, commandArgs, { ...options, stdio: ['ignore', 'pipe', 'pipe'] });
    let output = '';
    const log = logPath ? createWriteStream(logPath) : null;
    for (const stream of [child.stdout, child.stderr]) {
      stream.on('data', (chunk) => {
        output += chunk;
        log?.write(chunk);
      });
    }
    child.on('error', reject);
    child.on('close', (code) => {
      log?.end();
      resolvePromise({ code, output });
    });
  });
}

class WrongVariant extends Error {}

async function waitForVariant(url, bug, timeoutMs) {
  const expected = JSON.stringify(bug ? [bug] : []);
  const deadline = Date.now() + timeoutMs;
  let lastError = null;
  while (Date.now() < deadline) {
    try {
      const health = await (await fetch(`${url}/health.json`, { cache: 'no-store' })).json();
      if (JSON.stringify(health.bugs) !== expected) {
        throw new WrongVariant(`${url} serves bugs ${JSON.stringify(health.bugs)}, expected ${expected}`);
      }
      return;
    } catch (error) {
      if (error instanceof WrongVariant) throw error;
      lastError = error;
      await new Promise((r) => setTimeout(r, 200));
    }
  }
  throw new Error(`ShiftMart is not reachable at ${url}: ${lastError instanceof Error ? lastError.message : lastError}`);
}

async function openTarget(bug, port) {
  if (BASE_URL) {
    const url = bug ? `${BASE_URL}/${bug.toLowerCase()}` : BASE_URL;
    await waitForVariant(url, bug, 15_000);
    return { url, close: () => {} };
  }
  const child = spawn(process.execPath, [SERVER], {
    env: { ...process.env, SHIFTMART_BUG: bug ?? '', SHIFTMART_PORT: String(port) },
    stdio: 'ignore',
  });
  const url = `http://127.0.0.1:${port}`;
  try {
    await waitForVariant(url, bug, 10_000);
  } catch (error) {
    child.kill();
    throw error;
  }
  return { url, close: () => child.kill() };
}

const unescapeXml = (text) =>
  text.replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

function nodeId(classname, name) {
  const parts = classname.split('.');
  for (let i = parts.length; i > 0; i -= 1) {
    const file = `${parts.slice(0, i).join('/')}.py`;
    if (existsSync(join(SUITE, file))) return [file, ...parts.slice(i), name].join('::');
  }
  return `${classname}::${name}`;
}

function parseJunit(xml) {
  const results = {};
  for (const match of xml.matchAll(/<testcase\b([^>]*?)(?:\/>|>([\s\S]*?)<\/testcase>)/g)) {
    const attrs = Object.fromEntries([...match[1].matchAll(/([\w-]+)="([^"]*)"/g)].map((a) => [a[1], unescapeXml(a[2])]));
    const body = match[2] ?? '';
    const outcome = /<failure\b/.test(body) ? 'fail' : /<error\b/.test(body) ? 'error' : /<skipped\b/.test(body) ? 'skipped' : 'pass';
    const message = body.match(/<(?:failure|error)\b[^>]*message="([^"]*)"/)?.[1];
    results[nodeId(attrs.classname, attrs.name)] = {
      outcome,
      seconds: Number(attrs.time),
      message: message ? unescapeXml(message).split('\n')[0].slice(0, 240) : null,
    };
  }
  return results;
}

// Driver or connection failures say nothing about the app under test.
const INFRASTRUCTURE = /ReadTimeoutError|MaxRetryError|NewConnectionError|ConnectionRefusedError|SessionNotCreated|session not created|chrome not reachable/i;
const isInfrastructure = (result) => result.outcome !== 'pass' && INFRASTRUCTURE.test(result.message ?? '');

async function pytest(url, junit, log, nodeIds = []) {
  const { code } = await run(
    pythonPath(),
    ['-m', 'pytest', '-q', `--junitxml=${junit}`, ...nodeIds],
    { cwd: SUITE, env: { ...process.env, SHIFTMART_URL: url } },
    log,
  );
  if (!existsSync(junit)) throw new Error(`pytest wrote no results (exit ${code}); see ${log}`);
  return parseJunit(await readFile(junit, 'utf8'));
}

async function runScenario(bug, port, workDir) {
  const label = bug ?? 'clean';
  const started = Date.now();
  const target = await openTarget(bug, port);
  try {
    const results = await pytest(target.url, join(workDir, `junit-${label}.xml`), join(workDir, `pytest-${label}.log`));
    const rerunIds = Object.keys(results).filter((id) => isInfrastructure(results[id]));
    if (rerunIds.length > 0) {
      const rerun = await pytest(target.url, join(workDir, `junit-${label}-rerun.xml`), join(workDir, `pytest-${label}-rerun.log`), rerunIds);
      for (const id of rerunIds) {
        const second = rerun[id];
        const firstMessage = results[id].message;
        results[id] = second && !isInfrastructure(second)
          ? { ...second, rerunAfterInfrastructureError: firstMessage }
          : { ...(second ?? results[id]), outcome: 'infrastructure', rerunAfterInfrastructureError: firstMessage };
      }
    }
    const passed = Object.values(results).filter((r) => r.outcome === 'pass').length;
    const rerunNote = rerunIds.length > 0 ? ` (${rerunIds.length} re-run after an infrastructure error)` : '';
    console.log(`${label.padEnd(5)} ${passed}/${Object.keys(results).length} passed${rerunNote}`);
    return { scenario: label, bug, durationMs: Date.now() - started, results, infrastructureReruns: rerunIds };
  } finally {
    target.close();
  }
}

async function pool(items, size, worker) {
  const out = new Array(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(size, items.length) }, async (_, slot) => {
      while (next < items.length) {
        const index = next++;
        out[index] = await worker(items[index], slot);
      }
    }),
  );
  return out;
}

async function environment() {
  const probe = [
    'import json, platform, selenium, pytest',
    'from selenium import webdriver',
    'from selenium.webdriver.chrome.options import Options',
    'o = Options(); o.add_argument("--headless=new")',
    'd = webdriver.Chrome(options=o)',
    'print(json.dumps({"python": platform.python_version(), "selenium": selenium.__version__, "pytest": pytest.__version__, "browser": d.capabilities.get("browserName"), "browserVersion": d.capabilities.get("browserVersion")}))',
    'd.quit()',
  ].join('\n');
  const { code, output } = await run(pythonPath(), ['-c', probe], { cwd: ROOT });
  const line = output.trim().split('\n').pop();
  return code === 0 && line ? { ...JSON.parse(line), os: `${process.platform} ${process.arch}`, node: process.version } : null;
}

function markdown(report) {
  const rows = (cells) => `| ${cells.join(' | ')} |`;
  const lines = [
    `# Golden Python suite under Selenium, ${report.date}`,
    '',
    'Every number below was measured by `scripts/run-golden.mjs` in this run. Nothing is estimated.',
    '',
    rows(['Item', 'Value']),
    rows(['---', '---']),
    rows(['Tests', String(report.clean.total)]),
    rows(['Passed on the clean app', `${report.clean.passed} of ${report.clean.total}`]),
  ];
  if (report.bugs.length > 0) {
    lines.push(rows(['Planted bugs caught', `${report.bugs.filter((b) => b.caughtBy.length > 0).length} of ${report.bugs.length}`]));
    lines.push(rows(['Catches match planted-bugs.json', report.bugs.every((b) => b.matchesSpec) ? 'yes' : 'no']));
  }
  if (report.environment) {
    const env = report.environment;
    lines.push(rows(['Selenium / pytest / Python', `${env.selenium} / ${env.pytest} / ${env.python}`]));
    lines.push(rows(['Browser', `${env.browser} ${env.browserVersion}`]));
    lines.push(rows(['OS / Node', `${env.os} / ${env.node}`]));
  }
  lines.push(rows(['Clean run time', `${(report.clean.durationMs / 1000).toFixed(1)} s`]));
  lines.push(rows(['Target', report.target]));
  lines.push(rows(['Runs in parallel', String(report.concurrency)]));
  lines.push(rows(['Tests re-run once after an infrastructure error (driver or connection), all runs', String(report.infrastructureReruns)]));
  if (report.bugs.length > 0) {
    lines.push('', '## Planted bugs', '', rows(['Bug', 'What is wrong', 'Caught by (measured)', 'Matches spec']), rows(['---', '---', '---', '---']));
    for (const b of report.bugs) {
      lines.push(rows([b.id, b.title, b.caughtBy.map((t) => `\`${t}\``).join('<br>') || 'not caught', b.matchesSpec ? 'yes' : 'no']));
    }
  }
  lines.push('', '## Clean run', '', rows(['Test', 'Result', 'Seconds']), rows(['---', '---', '---']));
  for (const [id, r] of Object.entries(report.clean.results)) lines.push(rows([`\`${id}\``, r.outcome, r.seconds.toFixed(2)]));
  return `${lines.join('\n')}\n`;
}

async function main() {
  const spec = JSON.parse(await readFile(SPEC, 'utf8'));
  const bugIds = args.all ? spec.bugs.map((b) => b.id) : args.bug ? [args.bug.toUpperCase()] : [];
  const scenarios = [null, ...bugIds];
  const basePort = Number(args['base-port']);
  const workDir = await mkdtemp(join(tmpdir(), 'testshift-golden-'));
  const started = Date.now();
  try {
    const runs = await pool(scenarios, Number(args.concurrency), (bug, slot) => runScenario(bug, basePort + slot, workDir));
    const [clean, ...bugRuns] = runs;
    const cleanPassing = Object.entries(clean.results).filter(([, r]) => r.outcome === 'pass').map(([id]) => id);

    const bugs = bugRuns.map((runResult) => {
      const definition = spec.bugs.find((b) => b.id === runResult.bug);
      const caughtBy = cleanPassing.filter((id) => ['fail', 'error'].includes(runResult.results[id]?.outcome));
      const unresolved = cleanPassing.filter((id) => runResult.results[id]?.outcome === 'infrastructure');
      const expected = definition?.expectedCaughtBy ?? [];
      return {
        id: runResult.bug,
        title: definition?.title ?? '',
        caughtBy,
        expectedCaughtBy: expected,
        matchesSpec: unresolved.length === 0 && JSON.stringify([...caughtBy].sort()) === JSON.stringify([...expected].sort()),
        unresolvedInfrastructureErrors: unresolved,
        infrastructureReruns: runResult.infrastructureReruns,
        failureMessages: Object.fromEntries(caughtBy.map((id) => [id, runResult.results[id]?.message ?? null])),
        durationMs: runResult.durationMs,
      };
    });

    const report = {
      date: new Date().toISOString().slice(0, 10),
      generatedAt: new Date().toISOString(),
      environment: args.record ? await environment() : null,
      target: BASE_URL ?? 'local ShiftMart server (scripts start it per run)',
      concurrency: Number(args.concurrency),
      totalDurationMs: Date.now() - started,
      infrastructureReruns: runs.reduce((sum, r) => sum + r.infrastructureReruns.length, 0),
      clean: {
        total: Object.keys(clean.results).length,
        passed: cleanPassing.length,
        durationMs: clean.durationMs,
        infrastructureReruns: clean.infrastructureReruns,
        results: clean.results,
      },
      bugs,
    };

    for (const b of bugs) {
      const status = b.matchesSpec ? 'matches spec' : `MISMATCH (expected ${b.expectedCaughtBy.join(', ') || 'none'})`;
      console.log(`${b.id}: caught by ${b.caughtBy.length} test(s), ${status}`);
    }

    if (args.record) {
      const outDir = resolve(ROOT, args.record);
      await mkdir(outDir, { recursive: true });
      const base = join(outDir, `${report.date}-golden-selenium${BASE_URL ? '-deployed' : ''}`);
      await writeFile(`${base}.json`, `${JSON.stringify(report, null, 2)}\n`);
      await writeFile(`${base}.md`, markdown(report));
      console.log(`Recorded ${base}.md and .json`);
    }

    const cleanFailed = report.clean.passed !== report.clean.total;
    const bugProblem = bugs.some((b) => !b.matchesSpec || b.caughtBy.length === 0);
    if (cleanFailed) console.error(`Clean run: ${report.clean.total - report.clean.passed} test(s) failed. Logs: ${workDir}`);
    process.exitCode = cleanFailed || bugProblem ? 1 : 0;
    if (!cleanFailed && !bugProblem) await rm(workDir, { recursive: true, force: true });
  } catch (error) {
    console.error(error instanceof Error ? error.message : error, `\nLogs: ${workDir}`);
    process.exitCode = 1;
  }
}

await main();
