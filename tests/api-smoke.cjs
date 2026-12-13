const { spawn } = require("node:child_process");
const assert = require("node:assert/strict");

const port = 4317 + Math.floor(Math.random() * 1000);
const base = `http://127.0.0.1:${port}`;
const child = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(port), "-H", "127.0.0.1"], {
  stdio: ["ignore", "pipe", "pipe"],
  env: { ...process.env, NODE_ENV: "production" }
});

let output = "";
child.stdout.on("data", chunk => { output += chunk.toString(); });
child.stderr.on("data", chunk => { output += chunk.toString(); });

async function waitForServer() {
  const deadline = Date.now() + 30_000;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) throw new Error(`Next.js server exited early.\n${output}`);
    try {
      const response = await fetch(`${base}/api/health`);
      if (response.ok) return;
    } catch {}
    await new Promise(resolve => setTimeout(resolve, 300));
  }
  throw new Error(`Next.js server did not become ready.\n${output}`);
}

async function expectStatus(path, init, status) {
  const response = await fetch(`${base}${path}`, init);
  assert.equal(response.status, status, `${init?.method ?? "GET"} ${path}: expected HTTP ${status}`);
  return response;
}

(async () => {
  try {
    await waitForServer();

    const health = await expectStatus("/api/health", undefined, 200);
    const healthBody = await health.json();
    assert.equal(healthBody.status, "ready");
    assert.equal(healthBody.architecture, "database-free");
    assert.equal(health.headers.get("cache-control"), "no-store");

    const missingSearch = await expectStatus("/api/search", undefined, 400);
    assert.ok((await missingSearch.json()).error);

    const shortSearch = await expectStatus("/api/search?q=a", undefined, 400);
    assert.ok((await shortSearch.json()).error);

    const invalidBarcode = await expectStatus("/api/barcode?code=12345", undefined, 400);
    assert.ok((await invalidBarcode.json()).error);

    const malformedAnalyze = await expectStatus("/api/analyze", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{not-json"
    }, 400);
    assert.ok((await malformedAnalyze.json()).error);

    const invalidAnalyze = await expectStatus("/api/analyze", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ sugar: -1, unknown: true })
    }, 400);
    assert.ok((await invalidAnalyze.json()).error);

    const validAnalyze = await expectStatus("/api/analyze", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ energy: 450, sugar: 12, salt: 1 })
    }, 200);
    const score = await validAnalyze.json();
    assert.equal(typeof score.score, "number");

    const headers = await fetch(`${base}/api/health`);
    assert.equal(headers.headers.get("x-content-type-options"), "nosniff");
    assert.equal(headers.headers.get("x-frame-options"), "DENY");
    assert.equal(headers.headers.get("referrer-policy"), "strict-origin-when-cross-origin");

    process.stdout.write("Production API smoke tests passed (health, security headers, search validation, barcode validation, analysis validation and scoring).\n");
  } catch (error) {
    process.stderr.write(`${error.stack ?? error}\n`);
    process.exitCode = 1;
  } finally {
    child.kill("SIGTERM");
  }
})();
