# EchoRelay

**Turn an Echo Show into a personal dashboard in Silk.** The clock, widgets and visual timer run on the display. Start without a computer, personal server, subscription or API key. The interface is in Italian.

[Apri EchoRelay](https://cxyder.github.io/EchoRelay/apri.html) · [Guida in italiano](docs/INIZIA.it.md) · [AI editing guide](AGENTS.md) · [Tests](https://github.com/Cxyder/EchoRelay/actions/workflows/ci.yml) · [MIT](LICENSE)

![The public EchoRelay dashboard in Chromium at 960 x 600](docs/images/panel.png)

## Start on the display

1. Open Silk and enter [cxyder.github.io/echorelay](https://cxyder.github.io/echorelay/). The original site accepts [all capitalization variants](https://github.com/Cxyder/cxyder.github.io). On an older installation, [open the updater](https://cxyder.github.io/EchoRelay/apri.html) once online, after any running screen check.
2. Tap **Avvia in locale** on first use. **Copia offline pronta** means that the browser verified the app files. Bookmark the final address `https://cxyder.github.io/EchoRelay/` to reopen the panel offline. Browser storage can be evicted. Installation and keeping Silk visible are separate capabilities.
3. Switch from **Oggi** to **Personale**. Use the pencil to choose and rename widgets, move them, set the accent color or show seconds. Swipe across the tiles or use the arrows to switch groups of three. Your last page is remembered when storage is available.
4. To check how long Silk stays in front, tap **Prova schermo**, choose 15 minutes and select **Prova normale**. Compare with **Tieni acceso** enabled if available. A [screen wake lock](https://developer.mozilla.org/en-US/docs/Web/API/Screen_Wake_Lock_API) can be revoked and cannot pin Silk in the foreground.

On one Echo Show 8 (3rd generation), the owner saw the Home screen return after about ten minutes with **Tieni acceso** enabled. This observation does not establish a fixed timeout or a browser shutdown. The screenshots here are from Chromium.

### Keep the dashboard running

For everyday use, open **Impostazioni** (sliders) and turn on **Silk sempre attivo**. The switch is off by default. Once enabled, the dashboard requests a screen wake lock and repeats a locally generated silent track without a timer. It can interrupt other media. **Silk attivo** appears when playback advances. Tap it to check the start time, check the screen lock or turn the setting off. A manual screen lock requested separately is preserved.

The browser remembers the choice locally. Playback stops when the page is hidden or frozen. On a return or reload it tries to resume if opted in. Use **Riprendi Silk** if [autoplay is blocked](https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Autoplay). The page cannot bring itself back from Amazon Home. Turn the switch off to return to the timed checks and their saved results. [Instructions in Italian](docs/INIZIA.it.md#silk-sempre-attivo).

### If the Home screen returns

Keep the same settings, then select **Prova Silk** for 15 minutes. This optional experiment uses a silent WAV loop generated in memory, following [reports from other Echo users](https://github.com/immichFrame/ImmichFrame/issues/476). It may interrupt media playback. It starts only on a tap, needs no microphone and does not change the volume. It stops at the selected time, on a reported hide or freeze, or when you tap the elapsed time and choose **Ferma prova e traccia**. The timed check never resumes automatically. Availability and results depend on the device.

Check the physical display after ten and fifteen minutes. Reopen Silk if needed and read **Esito prova**. Try an hour and then eight hours only if the previous check passed on the actual device. A browser test cannot confirm that Alexa kept Silk in front.

## Build a personal page

![Private layout on the test runner with sample weather, quotas and a task](docs/images/personal.png)

*The weather, limits and task shown above are synthetic examples. A fresh copy has no city or account data.*

- **Nine widget types.** Weather, Codex and Claude usage, checklist, note, calendar, world clock, counter, site links and a countdown. A visual timer is always available.
- **Assistant-friendly editing.** Ask any coding assistant to read [AGENTS.md](AGENTS.md). A short layout code can change your personal setup without publishing it. For example, `101234` selects weather, usage, tasks and notes. The JSON editor supports custom titles and time zones. Shared defaults live in [dashboard.json](docs/dashboard.json).
- **Weather.** Choosing a city opts into [Open-Meteo](https://open-meteo.com/en/docs) requests. A stored forecast remains available offline. The free endpoint is for [non-commercial use](https://open-meteo.com/en/terms).
- **AI usage.** The public app accepts manual percentages or a timestamped 16-digit reading. The [local converters](tools/read-usage.mjs) accept official [Codex](https://developers.openai.com/codex/app-server/) and [Claude Code](https://code.claude.com/docs/en/statusline) data. No account login is embedded. The [optional LAN edition](docs/USAGE.it.md) can read two files from your own private HTTPS origin.
- **Dictation.** Notes and tasks can accept a single phrase after a tap, only when the browser reports local Italian recognition. There is no remote fallback, always-on listener or replacement for Alexa.

## Optional Amazon Home widget

The [widget page](https://cxyder.github.io/EchoRelay/widget/) provides the APL document, a package manifest and step-by-step installation instructions. The clock and five-minute visual timer use local APL expressions. They do not call the voice service. On devices that expose [OpenURL](https://developer.amazon.com/en-US/docs/alexa/alexa-presentation-language/apl-open-url-command.html), a tap requests the panel. Others show its address. Timer state is separate from the web app and can reset when the widget reloads.

[Amazon’s preview](https://developer.amazon.com/en-US/docs/alexa/alexa-presentation-language/create-and-manage-widgets.html) requires a developer account. [Installing a development widget](https://developer.amazon.com/en-US/docs/alexa/alexa-presentation-language/test-widget.html) requires a linked skill, a built interaction model and an eligible device. EchoRelay is not available in Amazon’s public widget gallery. On Echo Show 8, Amazon describes [widget shortcuts](https://developer.amazon.com/en-US/docs/alexa/alexa-presentation-language/about-widgets-and-apl.html) on the Home screen. The widget cannot replace the Home screen, take over the wake word or access microphone recordings.

## Host your own copy

Publish the contents of `docs/` as a static HTTPS site. A public GitHub fork can use **Settings → Pages → Deploy from a branch → main → /docs**. Use the exact URL GitHub supplies, including its case and trailing slash. The app manifest, service worker and cache are scoped to that directory. No build step or npm installation is required to serve it.

On your own HTTPS deployment, open the panel’s widget guide to download a copy that points to **your** deployment. The guide derives the link and image addresses from its directory. The raw JSON in the repository and the preview screenshot show the original site. Use the generated files for your copy.

GitHub Pages serves the files. The panel sends no telemetry, audio or trial records. Personal content lives in browser storage, including city, notes, tasks, links, readings, preferences, timer and screen checks. **Personale** is a local view with no access control. Anyone using the device can open it. Sites on the same origin can share browser storage. Avoid credentials and sensitive content. Use a separate trusted HTTPS origin if you need isolation. **Impostazioni → Rimuovi dati locali** removes only this panel’s saved state, file cache and service worker. Remove an installed web app or Alexa widget separately using the device controls.

## Optional voice experiments

The following tools are independent from the touch app. The [microphone diagnostic](https://cxyder.github.io/EchoRelay/mic.html) remains available for testing other devices. It requests a four-second sample only after a tap, measures the signal locally and stops the track. [A permission prompt alone](docs/INIZIA.it.md#se-hai-accettato-il-microfono-ma-silk-lo-nega) does not establish access to audio.

The Italian development skill and local correction model below need a separate host. The skill explores whether an Echo Show can still route a question to the same skill after eight quiet hours.

### What the skill measures

- **Display.** Compare an APL duration hint with a second trial that adds one bounded screen lock. Both use a local clock. No background pings or automatic relaunches.
- **Voice routing.** Ask the displayed question without naming the skill. Compare the session, document token when available, time of the first command and the four digits spoken by EchoRelay.
- **Recognition.** Compare a [free phrase and the example vocabulary](docs/WORDS.it.md), or try a full sentence with a local model. The context mode needs no hand-written correction list.

Amazon [documents up to 30 additional seconds](https://developer.amazon.com/en-US/docs/alexa/custom-skills/manage-skill-session-and-session-attributes.html) for a follow-up with the microphone closed on screen devices. Start with a **15-second control**. Longer intervals test what happens outside that window. Alexa can dismiss the panel, answer the question itself or close the session. A screen that remains visible proves only what you see at that moment. The experiment records each signal independently. It never keeps the microphone open.

### Run the voice demo without an Amazon account

Run the demo on a Linux host with Git, Docker Engine and Docker Compose v2 with `--wait` support.

```sh
git clone https://github.com/Cxyder/EchoRelay.git
cd EchoRelay
sh relay.sh demo
```

The demo uses an in-memory database, synthetic Alexa envelopes and a virtual eight-hour jump. It starts no HTTP listener or public tunnel. Expect `delaySeconds: 28800` and an `unconfirmed` outcome because there is no human observation.

### Try the optional local model

On the same Linux host run the following commands. The first pulls Ollama and [Qwen3 4B Instruct](https://ollama.com/library/qwen3:4b-instruct), about 2.5 GB of weights in addition to the container images. It warms the model without opening a public port. Type a sentence when prompted, for example *come funziona il micro scopio per vedere le cellule*.

```sh
sh relay.sh local
sh relay.sh interpret
sh relay.sh benchmark
```

The benchmark uses 40 synthetic Italian inputs. A [second check](test/local-session.mjs) exercises 18 simulated skill sessions. See the [CPU test run](https://github.com/Cxyder/EchoRelay/actions/runs/52612784758) and [limits of these development examples](docs/CONTESTO.it.md#risultati-riproducibili). EchoRelay uses a prebuilt Italian lexicon and short inflection rules to generate up to two alternatives per phrase. The local model can select one or keep the original. It cannot issue commands. Short, ambiguous, missing or slow responses may yield no suggestion. See the [Italian guide](docs/CONTESTO.it.md) for limitations and reporting. Run `sh relay.sh stop` when done.

### Connect the optional voice experiment

1. Use the same Amazon account as the device to create a [free developer account](https://developer.amazon.com/en-US/docs/alexa/ask-overviews/create-developer-account.html). Create a **Custom** skill with your own hosting and locale **Italian (IT)**. Enable **Alexa Presentation Language**.
2. Paste [skill/it-IT.json](skill/it-IT.json) into the interaction model JSON editor, save and build. Copy your Skill ID.
3. Choose one server command below. On first run the launcher asks for the Skill ID and writes it to a private `.env` file on your host.
4. Save the full HTTPS URL ending in `/alexa` under **Endpoint**. Select the matching certificate option. Enable **Development** testing and check the skill on the device. Match the device locale to `it-IT`.
5. Say **“Alexa, apri pannello vocale”**. Note the eight-character trial ID. Start a separate stopwatch after the response. Leave the device alone.
6. When the target time has elapsed on your stopwatch, look at the screen. Ask **“Alexa, qual è il codice del pannello?”**. Write down what you heard. Read the report before launching again.

| Command | Effect |
| --- | --- |
| `sh relay.sh quick passive 15s -` | 15-second control via a temporary public [Quick Tunnel](https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/). The launcher prints the endpoint. |
| `sh relay.sh start passive 15s -` | Bind to `127.0.0.1:8080` on the host. Configure an existing public HTTPS reverse proxy for `POST /alexa` on port 443. |
| `sh relay.sh report` | Inspect recent trials from the host. |
| `sh relay.sh stop` | Stop services, including the optional tunnel, and keep the data volume. |

Try `sh relay.sh quick passive 15s diorama` and ask **“Alexa, cosa significa diorama?”** after 15 seconds. Listen for a diagnostic code and a recognition result. Repeat with `1` and `30` in place of `15s` for one minute and half an hour. Use a fresh launch each time. For the eight-hour comparison, ask the same question at the end of each wait.

```sh
sh relay.sh quick passive 480 diorama
# Finish and record trial A before starting B.
sh relay.sh quick held 480 diorama
```

For a sentence trial use `sh relay.sh quick passive 15s --context`. Rebuild the interaction model if it predates `ContextIntent`. Launch the panel and ask **“Alexa, come posso osservare le cellule al microscopio?”** after the wait. The skill receives the part captured by the phrase slot. The original slot and any suggestion are returned to Amazon for display. A four-digit reply checks delivery independently of correction quality.

Use `start` instead of `quick` with your own proxy. The tunnel URL can change. Check it before every launch. The temporary service has no uptime guarantee. A stable endpoint makes long trials easier to interpret.

### Record a result

Replace the example ID and digits with your own observation. A note can be added once. Use `gone` if the panel disappeared, `named` if you included the skill name and `none` if no code was spoken.

```sh
sh relay.sh note 32db91a7 visible bare 4172
sh relay.sh report --json 32db91a7
```

`corroborated-at-checkpoint` requires the expected first command after the target, matching session, no conflicting document or earlier end/relaunch, and a consistent manual observation. An unavailable document token stays unknown. Recognition accuracy is reported separately. `unconfirmed` includes reasons. See the [evidence guide](docs/EVIDENCE.md) and [share a redacted hardware result](https://github.com/Cxyder/EchoRelay/issues/new?template=hardware.yml).

### Cost and privacy for the voice experiment

No AWS account, Home Assistant installation, paid AI API, central EchoRelay service or Windows process is required. With existing hardware and Internet access, the demo and temporary tunnel path are designed for $0 in additional service fees. Hardware, connectivity, power and any hosting you choose are yours.

The backend runs on your host. Amazon processes Alexa interactions and delivers signed requests over the Internet. EchoRelay receives structured intents and slots. It has no access to the raw microphone stream. The optional tunnel routes traffic through Cloudflare. See [Amazon’s endpoint requirements](https://developer.amazon.com/en-US/docs/alexa/custom-skills/host-a-custom-skill-as-a-web-service.html).

The SQLite volume stores trial identifiers, pseudonymous correlation keys, timing, outcome categories, a diagnostic code and your observation. It stores no raw utterances, audio or plain Amazon IDs. Older trials are pruned on the next launch, event or report read after seven days. Reports have no HTTP endpoint. Never post your database, Skill ID, private dictionary or tunnel URL.

## Development

- The browser app lives in `docs/app/`. The timer and trial model, device APIs, offline storage, view and controller are independent modules. Run `node tools/check-app.mjs` with Chrome to check touch, offline and fallback behavior. Increment the cache revision in `docs/sw.js` whenever a cached file changes. The worker installs a complete revision. A visit to `apri.html` or a manual update can activate it without clearing user data.
- To check the local loop over real elapsed time, run `node tools/soak-silk.mjs` with Chrome. It takes about 15 minutes. It disconnects its own browser context after setup, checks playback across the ten-minute mark, then verifies automatic stop and offline reload. Run `node tools/soak-silk.mjs --continuous` for the untimed setting. This second check crosses the fifteen-minute mark and switches the mode off after sixteen minutes. Neither test can observe the Amazon Home screen.
- Widget views, configuration and device-local data are in `docs/panel/`. Run `node tools/check-widgets.mjs`. For a private static site run `node tools/pack-lan.mjs` once, then `node tools/check-lan.mjs`. The test only uses simulated, isolated inputs.
- The [self-contained APL document](docs/widget/EchoRelay.json) can be uploaded directly to the Alexa widget editor. The [example metadata](docs/widget/manifest.json) belongs in the editor’s package manifest. Amazon creates the presentation template.
- `src/model/` owns vocabulary, trial storage and evidence rules. `src/controller.mjs` routes requests. `src/view/` generates APL and speech. `src/http.mjs` checks identity, freshness and the Amazon signature before dispatch.
- With Node.js 24, run `npm ci --ignore-scripts`, `npm test` and `npm run demo`. Run `npm run model` after changing the example vocabulary. Use a [private vocabulary](docs/WORDS.it.md) for your own words.
- `npm run preview` uses Playwright, Chrome and Amazon's [APL Web Viewhost](https://github.com/alexa/apl-viewhost-web). Set `CHROME_PATH` if necessary. Only the test runner fetches the pinned reference bundle. Screenshots use a fallback font and live under `artifacts/`.
- Run `node tools/check-mic.mjs` with Chrome for the microphone page. The browser test uses a synthetic source, checks for unexpected requests and verifies that capture stops.
- GitHub Actions checks the interaction model, runs the test suite, starts the container on Linux and renders twelve APL states at three viewport sizes. It never contacts a personal Echo or opens a tunnel. Routine CI uses test doubles for inference. Run the separate benchmark for real CPU timings.
- EchoRelay's code is MIT. The optional [dictionary-it](https://www.npmjs.com/package/dictionary-it) data package is GPL-3.0 and lives under `lexicon/` when installed. Keep the upstream license with the data. The model and runtime have their own licenses.

This prototype does not connect to ChatGPT Dot or Muse, change firmware or replace Alexa. The native widget and browser panel run independently of the optional speech experiments.
