# ShiftMart Selenium suite

ShiftMart is a small demo store with eight planted bugs. This repository holds the store and a Selenium + pytest suite that tests it. All data in it is synthetic.

It is exported from the TestShift repository, which is the master copy. Make changes there, then export again from the TestShift folder with `node scripts/export-shiftmart-suite.mjs <path-to-this-folder>`, so the two never drift apart.

## What is here

| Path | What it is |
|---|---|
| `fixtures/shiftmart/` | The store: static HTML, CSS and JavaScript, a zero-dependency Node server, and `planted-bugs.json` |
| `fixtures/golden-python/` | The Selenium suite: 24 tests, with page objects, fixtures and a `unittest` file |
| `scripts/run-golden.mjs` | Runs the suite on the clean store and with each planted bug, and checks which tests catch each bug against `planted-bugs.json` |
| `scripts/count-golden-constructs.py` | Counts the Selenium constructs the suite uses |
| `vercel.json` | Static deployment settings |
| `.github/workflows/selenium.yml` | CI |

The store and its bugs are described in [`fixtures/shiftmart/README.md`](fixtures/shiftmart/README.md); the suite in [`fixtures/golden-python/README.md`](fixtures/golden-python/README.md).

## Run it locally

You need Node 24, Python 3.13 and Chrome.

```bash
python -m venv .venv
.venv/Scripts/python -m pip install -r fixtures/golden-python/requirements.txt   # .venv/bin/python on macOS and Linux

npm run golden        # starts the store, runs the 24 tests on the clean store, stops the store
npm run golden:bugs   # the clean store plus each planted bug; writes results/<date>-golden-selenium.md
```

To browse the store yourself: `npm start`, then open http://127.0.0.1:4173. Add `SHIFTMART_BUG=M3` (or any of M1 to M8) to switch a planted bug on.

## The deployed store

`npm run build` writes nine static copies to `dist/`: the clean store at `/` and one copy per planted bug at `/m1/` to `/m8/`. Each copy answers `health.json` with the bug it carries, for example `/m3/health.json` returns `{"ok":true,"bugs":["M3"]}`.

Run the suite against a deployment:

```bash
node scripts/run-golden.mjs --all --concurrency 2 --record results --base-url https://<your-project>.vercel.app
```

The repository is private, but the deployed store can be opened by anyone who has its URL. Every response is sent with `X-Robots-Tag: noindex` so search engines leave it out.

### Deploy to Vercel (once)

1. Sign in at vercel.com with the GitHub account that owns this repository.
2. Choose **Add New**, then **Project**, and import this repository.
3. Keep the settings Vercel reads from `vercel.json` (no framework, no install step, build `node fixtures/shiftmart/build-static.mjs dist`, output `dist`) and deploy.

After that, every push to `main` deploys again.

## CI

| Trigger | What runs |
|---|---|
| Push to `main`, pull request | The 24 tests on the clean store, started inside the runner |
| **Run workflow** on the Actions tab | The clean store plus each planted bug. Give it a deployed URL to test the deployment instead |

Each run uploads its results as the `golden-selenium-results` artifact.
