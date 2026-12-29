# EchoRelay

**Can an Echo Show still route a question to the same skill after eight quiet hours?**

[Apri il test del microfono · Start the test](https://cxyder.github.io/EchoRelay/?v=2) · [Guida italiana passo per passo](docs/INIZIA.it.md) · [Local model](docs/CONTESTO.it.md) · [Evidence](docs/EVIDENCE.md) · [CI](https://github.com/Cxyder/EchoRelay/actions/workflows/ci.yml) · [MIT](LICENSE)

EchoRelay measures three things separately. Can the browser hear sound? Does Alexa still route a spoken question to your skill after a long pause? Can a local language model recover a misheard word from the surrounding sentence? The first voice model is Italian. The reference hardware is a stock Echo Show 8 (3rd generation).

| Browser microphone check | Optional local inference |
| --- | --- |
| ![EchoRelay microphone test in a browser before pressing Start](docs/images/silk.png) | ![An Italian question with a split word and the proposed correction shown separately](docs/images/context.png) |

*The browser is running in Chromium. The native APL panel uses synthetic text in Amazon’s reference renderer. A physical Echo Show trial is still pending.*

## Try the microphone first

Open [cxyder.github.io/echorelay](https://cxyder.github.io/echorelay/) **on the Echo** in Silk. On the original site, [capitalization aliases](https://github.com/Cxyder/cxyder.github.io) all lead to the same test. Forks can use their exact Pages URL. Tap **Avvia il test**, allow microphone access if prompted and count aloud to four. Repeat in silence to check background noise. No setup, host or Amazon developer account is required for this test.

- **Segnale** means measurable sound reached the page. It does not prove speech quality, background capture or wake-word support.
- **Silenzio** means there was a track with too little signal. **Solo accesso** means the browser provided a track without a usable measurement.
- **Bloccato**, **API assente** and **Assente** distinguish denied access, a missing browser API and a missing audio input. Version 2 shows the browser's error and permission state before and after the request, when available. A granted site permission alone does not establish that the operating system let the browser open an audio track. See [permission troubleshooting](docs/INIZIA.it.md#se-hai-accettato-il-microfono-ma-silk-lo-nega).

The static page requests audio only after a tap. It never uploads or saves audio. The skill uses a separate Amazon-managed path and may work even when the browser test fails.

## What you can test

- **Display.** Compare an APL duration hint with a second trial that adds one bounded screen lock. Both use a local clock. No background pings or automatic relaunches.
- **Voice routing.** Ask the displayed question without naming the skill. Compare the session, document token when available, time of the first command and the four digits spoken by EchoRelay.
- **Recognition.** Compare a [free phrase and the example vocabulary](docs/WORDS.it.md), or try a full sentence with a local model. The context mode needs no hand-written correction list.

Amazon [documents up to 30 additional seconds](https://developer.amazon.com/en-US/docs/alexa/custom-skills/manage-skill-session-and-session-attributes.html) for a follow-up with the microphone closed on screen devices. Start with a **15-second control**. Longer intervals test what happens outside that window. Alexa can dismiss the panel, answer the question itself or close the session. A screen that remains visible proves only what you see at that moment. The experiment records each signal independently. It never keeps the microphone open.

## Try it without an Amazon account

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

## Run it on an Echo Show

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

## Cost and privacy

No AWS account, Home Assistant installation, paid AI API, central EchoRelay service or Windows process is required. With existing hardware and Internet access, the demo and temporary tunnel path are designed for $0 in additional service fees. Hardware, connectivity, power and any hosting you choose are yours.

The backend runs on your host. Amazon processes Alexa interactions and delivers signed requests over the Internet. EchoRelay receives structured intents and slots. It has no access to the raw microphone stream. The optional tunnel routes traffic through Cloudflare. See [Amazon’s endpoint requirements](https://developer.amazon.com/en-US/docs/alexa/custom-skills/host-a-custom-skill-as-a-web-service.html).

The SQLite volume stores trial identifiers, pseudonymous correlation keys, timing, outcome categories, a diagnostic code and your observation. It stores no raw utterances, audio or plain Amazon IDs. Older trials are pruned on the next launch, event or report read after seven days. Reports have no HTTP endpoint. Never post your database, Skill ID, private dictionary or tunnel URL.

## Development

- `src/model/` owns vocabulary, trial storage and evidence rules. `src/controller.mjs` routes requests. `src/view/` generates APL and speech. `src/http.mjs` checks identity, freshness and the Amazon signature before dispatch.
- With Node.js 24, run `npm ci --ignore-scripts`, `npm test` and `npm run demo`. Run `npm run model` after changing the example vocabulary. Use a [private vocabulary](docs/WORDS.it.md) for your own words.
- `npm run preview` uses Playwright, Chrome and Amazon's [APL Web Viewhost](https://github.com/alexa/apl-viewhost-web). Set `CHROME_PATH` if necessary. Only the test runner fetches the pinned reference bundle. Screenshots use a fallback font and live under `artifacts/`.
- Run `node tools/check-mic.mjs` with Chrome for the microphone page. The browser test uses a synthetic source, checks for unexpected requests and verifies that capture stops.
- GitHub Actions checks the interaction model, runs the test suite, starts the container on Linux and renders twelve APL states at three viewport sizes. It never contacts a personal Echo or opens a tunnel. Routine CI uses test doubles for inference. Run the separate benchmark for real CPU timings.
- EchoRelay's code is MIT. The optional [dictionary-it](https://www.npmjs.com/package/dictionary-it) data package is GPL-3.0 and lives under `lexicon/` when installed. Keep the upstream license with the data. The model and runtime have their own licenses.

This prototype does not connect to ChatGPT Dot or Muse, change firmware or replace Alexa. Its purpose is to establish what the stock device can actually do before adding an agent.
