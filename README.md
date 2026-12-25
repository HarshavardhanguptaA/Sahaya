# Sahaya AI

Sahaya brings classroom content into accessible reading, audio and task-based workspaces. The Phase 1 interface is served by the modular Phase 2 Flask backend. No frontend build is required.

## Run on Windows

Open PowerShell in the actual application root and use the existing environment.

```powershell
Set-Location -LiteralPath 'C:\Users\Harshavardhan Gupta\Downloads\SahayaAI\SahayaAI'
. .\venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
if (-not (Test-Path -LiteralPath .env)) { Copy-Item -LiteralPath .env.example -Destination .env }
notepad .env
python server.py
```

In the configuration file, set camera and serial values to match the kit, or leave those three settings empty to disable capture, preview and serial output. Leave cloud API keys blank for the primary application. If activation is disabled by PowerShell execution policy, use `.\venv\Scripts\python.exe` in place of `python` from the same directory. If the dependencies are already installed, skip the install command.

In another terminal, run `Start-Process 'http://127.0.0.1:5000/'` or open [Sahaya AI](http://127.0.0.1:5000/). Use Ctrl+C in the server terminal to stop. Browser-local data is isolated by origin and profile.

## Fresh installation

Use Python 3.11 and install the Tesseract executable plus English language data. Add Tesseract to PATH or set `TESSERACT_CMD` to the executable path. Preserve the supplied `yolo26n.pt` next to `server.py` unless configuring a different location for the same file.

```powershell
py -3.11 -m venv .venv-local
.\.venv-local\Scripts\python.exe -m pip install -r requirements.txt
.\.venv-local\Scripts\python.exe server.py
```

Local YOLO and Tesseract work after installation without internet services. The separate ElevenLabs and OCR.space clients require connectivity and credentials if explicitly used. Browser playback depends on installed device voices.

## Test

With the main app stopped or running, run the Python suite from the project root.

```powershell
.\venv\Scripts\python.exe -m unittest discover -s tests -p 'test_*.py' -v
```

With Flask running, run the browser suite in another PowerShell terminal. It needs locally installed Chrome and Puppeteer available to Node.

```powershell
$env:NODE_PATH = "$env:APPDATA/npm/node_modules"
node tests/workspace.cjs
```

Set `SAHAYA_TEST_URL` if Flask uses a different origin. Set `CHROME_PATH` if Chrome is installed outside its default location.

See the [Phase 2 implementation report](docs/PHASE_2.md), [test report](docs/TEST_REPORT.md) and [device settings](docs/hardware/DEVICE_CONFIGURATION.md). [Phase 1](PHASE_1.md) records the original frontend implementation.

## GitHub checkout

The active application, model, firmware, tests and reusable prototypes are included. The Phase 1 rollback ZIP and original recordings, photographs, presentations and unrelated reference material listed in the relocation manifest are retained in the original local workspace. The integrity test checks the published files in a fresh checkout and also checks the local archive when the rollback ZIP is present.
