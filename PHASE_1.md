# Sahaya AI · Phase 1 implementation report

## Launch and installation

The application root is the **inner SahayaAI folder**, alongside the model and the bundled Python 3.11 environment. From PowerShell on this machine:

```powershell
Set-Location -LiteralPath 'C:\Users\Harshavardhan Gupta\Downloads\SahayaAI\SahayaAI'
.\venv\Scripts\python.exe server.py
```

Open [the local website](http://127.0.0.1:5000/). Direct links to the [student workspace](http://127.0.0.1:5000/#/student/overview) and [teacher workspace](http://127.0.0.1:5000/#/teacher/overview) work after a reload. Use Ctrl+C to stop. The [README](README.md) includes fresh-environment installation commands.

## Original repository assessment

The active application served one HTML file with embedded CSS and JavaScript. It supported image uploads, YOLO detection, English Tesseract OCR, browser speech synthesis, ESP32 video and camera OCR. The live-camera OCR button was nested inside the photo OCR button, leaving its label outside the intended control. Camera and upload actions shared a narrow card, and a successful scan could start speech automatically. There was no workspace navigation, preferences store or project test suite.

`server.py` loads the bundled model at startup. `main.py` is a separate inference example using the bottle photograph. `server.pypy` is an earlier server variant with a subset of the primary contracts. The project includes a Windows virtual environment, model weights, input images, miscellaneous training notes, presentations and an unrelated HTML dashboard. The two front-page JPEGs are byte-identical.

`images/backend.zip` packages the secondary Flask prototype also present under `images/backend/backend/`. The extracted prototype points to a sibling frontend directory absent from that extracted tree. `images/uno-voice.zip` includes a frontend, backend, environment example and Arduino Bridge sketch. Its firmware handles an LED and analog sensor updates. The main server uses newline-delimited serial text for the OLED. The separate ElevenLabs and OCR.space clients require cloud credentials and connectivity.

Before editing, the original homepage returned HTTP 200 through Flask's test client. The original homepage SHA-256 was `57D36CD49D0D466E2D5B4EEF51D517D05D925665DA5001A6BAA4B0AEC6AC40CE`. An independent temporary copy was taken during implementation. The server and model hashes matched before and after the work. No Git metadata was present in the supplied project.

## Frontend architecture and file inventory

Flask serves the root HTML and its standard `/static/` directory. Native JavaScript modules render hash routes, so deep links use the existing root endpoint. The app works with local system fonts, SVG icons and a bundled photo. The only hardware-specific browser request is the user-initiated local camera stream.

| File | Change and responsibility |
| --- | --- |
| `index.html` | Modified. Semantic shell, skip link, live status region and local asset entry points |
| `static/app.js` | Added. Route registry, shared layout, navigation, overview, insights and device management |
| `static/shared.js` | Added. Shared controls, icons, preferences, namespaced storage, clipboard and speech |
| `static/public.js` | Added. Public site, solution descriptions and local workspace selection |
| `static/design.css` | Added. Responsive layout, typography, themes, focus states, motion and reading ruler |
| `static/lesson.svg`, `static/mark.svg` | Added. Local classroom flow illustration and brand mark |
| `static/classroom-prototype.jpeg` | Added. Local static copy of the existing prototype photo in `images/` |
| `static/services.js`, `static/vision.js` | Added. Flask contract wrapper, backend probe, camera preview, upload validation, results and OCR transfer |
| `static/reading.js`, `static/focus.js` | Added. Adaptive reading, global settings, local tasks and persistent timers |
| `static/classroom.js` | Added. Local classroom sessions, content sharing, announcements, support requests and caption preferences |
| `static/learning.js`, `static/materials.js` | Added. Language assistance, tutor drafts and filterable material library |
| `tests/workspace.cjs` | Added. Browser regression suite against the running Flask app |
| `requirements.txt`, `README.md`, `PHASE_1.md` | Added. Tested direct package versions, setup, launch instructions and implementation report |

## Page hierarchy

Append the indicated route to the local origin. Browser Back, Forward and refresh retain the route.

| Area | Routes |
| --- | --- |
| Public | `#/` Home, `#/about`, `#/how`, `#/solutions`, `#/kit`, `#/start` |
| Public solution details | `#/solutions/hear`, `#/solutions/vision`, `#/solutions/read`, `#/solutions/focus` |
| Student workspace | Under `#/student/`: `overview`, `classroom`, `hear`, `vision`, `read`, `focus`, `languages`, `tutor`, `materials`, `settings` |
| Teacher workspace | Under `#/teacher/`: `overview`, `sessions`, `preferences`, `materials`, `insights`, `devices`, `settings` |

## Implemented workflows

- **VisionAssist** validates an image before enabling scans, shows its preview, reports detections with percentage confidence and displays OCR text and OLED write status. Students can copy, save, speak or transfer text into ReadAssist. Camera preview and camera OCR are separate actions.
- **ReadAssist** retains original text, imports saved notes and OCR, and supports text size, line and word spacing, letter spacing, reading width, themes, a movable line ruler and distraction-free reading. Audio supports device voices, rate, pause, resume and stop.
- **FocusAssist** saves an objective, editable and reorderable tasks, completion state and a single-task view. Optional focus and break timers store their deadline or paused duration across navigation and reloads.
- **Classroom** supports a teacher starting a local session, sharing original content, posting announcements and ending the session. A student can join locally, choose a format, play shared text, save a bookmark and request assistance. The timeline records actual local events. Other tabs in the same profile receive session changes.
- **Library** stores user-entered notes and transcripts, scanned documents and bookmarks. Search, subject and material-type filters use the saved records. ReadAssist and speech playback operate on their actual contents.
- **Preferences** persist locally, including combined learning modes, reading presentation, preferred language, speech speed, optional reminders and motion settings. Reset restores defaults. High contrast and dark mode can be combined.
- **Integration-ready pages** expose caption and haptic preferences, original language content, language selection and tutor question drafts with curriculum context. Future speech transcription, translation, AI simplification, tutoring, catch-up, comprehension, haptic delivery and analytics have explicit unavailable states.

## Existing API contracts

The primary server configuration remains in `server.py`. The default camera capture is `http://10.139.205.155/capture`, with a ten-second timeout. The browser preview uses `http://10.139.205.155:81/stream` in `static/services.js`. Update both addresses if the device changes. Arduino uses COM8 at 115200 baud. The receiver expects a single newline-terminated UTF-8 line of up to 500 text characters. OCR uses English data and `C:\Program Files\Tesseract-OCR\tesseract.exe`. Main-app operation requires no API key.

| Method and endpoint | Request | Success | Failure |
| --- | --- | --- | --- |
| GET / | None | Homepage HTML | Standard Flask file errors |
| GET /static/&lt;path&gt; | Asset path | Local file | 404 for missing asset |
| POST /detect | Multipart field `image` with filename | JSON `detections` array of `{object, confidence}`. Confidence is already a percentage | Missing field or empty filename gives 400. Inference or file errors give 500 with `error` |
| POST /ocr | Multipart field `image` with filename | JSON `text`, `message`, `oled_sent`. Empty text is a successful empty result | Missing field or empty filename gives 400. Image or OCR errors give 500 with `error` |
| GET /live-ocr | None | Same response fields as upload OCR, from a new ESP32 capture | Capture, decode or OCR errors give 500 with `error` |
| OPTIONS /detect | None | Flask method list used to check backend reachability without running inference | Failure is shown as backend unavailable |

OLED unavailability does not invalidate recognized text. A successful serial write records delivery to the serial interface. The backend supplies no independent display acknowledgement.

### Separate archived prototype

| Method and path | Request and response |
| --- | --- |
| GET / | Prototype HTML from its configured sibling frontend directory. Missing file gives 404 |
| POST /api/transcribe | Multipart `audio` → JSON `text` |
| POST /api/speak | JSON `text` → MPEG audio |
| POST /api/ocr | Multipart `file`, optional `language` (default `eng`) → JSON `text`, `pages` |
| POST /api/led | JSON boolean `on` → JSON `led` |
| GET /api/status | JSON `led`, `sensor` |
| GET /api/health | JSON `ok`, `on_board` |

The three cloud operations return 400 for missing inputs and 502 with an error string for service failures. The Board service falls back to a development stub off-board. Its state does not establish a physical classroom connection. Prototype settings include `ELEVENLABS_API_KEY`, voice and model identifiers, `OCRSPACE_API_KEY`, `OCRSPACE_ENGINE` and `PORT`. These belong to the separate prototype. The main frontend uses no cloud keys.

## Verification

The browser suite uses an isolated headless Chrome profile, a running local Flask server and Puppeteer as a test-only dependency. On this computer, start Flask in one terminal. In a second PowerShell window run:

```powershell
Set-Location -LiteralPath 'C:\Users\Harshavardhan Gupta\Downloads\SahayaAI\SahayaAI'
$env:NODE_PATH = "$env:APPDATA/npm/node_modules"
node tests/workspace.cjs
```

For another machine, make Puppeteer available to Node and set `CHROME_PATH` to the installed Chrome executable. `SAHAYA_TEST_URL` overrides the default local origin.

| Check | Observed result |
| --- | --- |
| Routing and responsive layout | All 27 pages rendered at widths of 1440, 768 and 375 pixels. A mobile overflow in the reading form was corrected |
| Real object detection | The bundled model identified one **vase** at **51.53%** on `images/bottle.jpg`. This establishes inference and response handling, without validating the model's classification accuracy |
| Real OCR | Tesseract read **Classroom learning** from a generated image. A blank image produced the empty-result message and disabled transfer. Browser upload, save and ReadAssist transfer exercised the actual endpoint |
| File and camera failures | Invalid file selection left scan actions disabled. Missing multipart input returned 400 on both upload routes. Camera capture timed out and the stream yielded no frames. The browser displayed both disconnection states and restored the controls |
| Arduino and OLED | COM8 was unavailable. OCR succeeded with `oled_sent: false` |
| Local classroom and library | Teacher session creation, content sharing, local student join, assistance request, bookmark and library filtering exercised end to end |
| Learning tools | Task creation, editing, moving, completion and deletion, paused timer persistence, saved reading content, line ruler movement, preferences, distraction-free mode and playback control activation exercised |
| Accessibility and assets | Keyboard skip link reached main content. Both system and app reduced-motion controls suppressed the entrance animation. Public and workspace UI fetched local assets. No external font, script, image or AI API is required |
| Contrast | Default body text on the main background measured 14.89:1, secondary text 5.83:1 and white text on the primary button 7.76:1. Dark-mode secondary text on the surface measured 8.48:1 |

## Limitations and Phase 2 handoff

- Workspaces are local views without authentication. Sessions, materials and preferences are scoped to the browser origin and profile. Clearing site data removes them. Cross-device transport, multi-user authorization and conflict resolution remain future work.
- The local Flask process must be running to load a fresh copy of the shell. No service worker is installed. Internet access is unnecessary for the installed primary application.
- The existing detection handler uses a single scratch filename. Concurrent detection requests from independent clients need backend work before a multi-user deployment.
- Physical ESP32 streaming, Arduino reception, OLED display and haptic output remain unverified. Voice audibility and regional-language voice quality require testing on the target devices. Automated checks cover representative keyboard behavior. Full assistive-technology testing and formal WCAG conformance assessment are outstanding.
- For Phase 2, validate real classroom hardware and test the reading experience with learners using screen readers and keyboard or switch input. Establish authenticated session transport and per-user storage before connecting offline speech recognition, IndicTrans2, curriculum retrieval and catch-up services.
