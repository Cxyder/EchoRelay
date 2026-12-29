# EchoRelay

**Can an Echo Show still route a question to the same skill after eight quiet hours?**

EchoRelay is a self-hosted experiment for Echo Show. It pairs your observation of the screen with a record of the command and word that Alexa delivered. The first interaction model is Italian. The reference device for the planned hardware trial is an unmodified Echo Show 8 (3rd generation).

[Guida italiana](docs/PROVA.it.md) · [Dizionario](docs/WORDS.it.md) · [Protocollo](docs/EVIDENCE.md) · [CI results](https://github.com/Cxyder/EchoRelay/actions/workflows/ci.yml) · [MIT](LICENSE)

| Before speaking | After the skill receives the question |
| --- | --- |
| ![EchoRelay asks Alexa, cosa significa diorama after a simulated eight hours](docs/images/question.png) | ![The slot contains dio ramo. The dictionary finds diorama and the panel shows a trial code.](docs/images/recognition.png) |

*Reference renders from the actual APL documents using a virtual clock and synthetic input. Physical results are pending.*

## What you can test

- **Display.** Compare an APL duration hint with a second trial that adds one bounded screen lock. Both use a local clock. No background pings or automatic relaunches.
- **Voice routing.** Ask the displayed question without naming the skill. Compare the session, document token when available, time of the first command and the four digits spoken by EchoRelay.
- **Recognition.** Compare a free phrase with a custom vocabulary. The panel shows the slot supplied by Alexa separately from any dictionary match. A recognized alias can help with recurring splits such as *dio ramo* for *diorama*.

Amazon [documents up to 30 additional seconds](https://developer.amazon.com/en-US/docs/alexa/custom-skills/manage-skill-session-and-session-attributes.html) for a follow-up with the microphone closed on screen devices. Start with a **15-second control**. Longer intervals test what happens outside that window. Alexa can dismiss the panel, answer the question itself or close the session. A screen that remains visible proves only what you see at that moment. The experiment records each signal independently. It never keeps the microphone open.

## Try it without an Amazon account

Run the demo on a Linux host with Git, Docker Engine and Docker Compose v2 with `--wait` support.

```sh
git clone https://github.com/Cxyder/EchoRelay.git
cd EchoRelay
sh relay.sh demo
```

The demo uses an in-memory database, synthetic Alexa envelopes and a virtual eight-hour jump. It starts no HTTP listener or public tunnel. Expect `delaySeconds: 28800` and an `unconfirmed` outcome because there is no human observation.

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
- GitHub Actions checks the model, runs the test suite, starts the container on Linux and renders eight states at three viewport sizes. It never contacts a personal Echo or opens a tunnel.

This prototype does not connect to ChatGPT Dot or Muse, change firmware or replace Alexa. Its purpose is to establish what the stock device can actually do before adding an agent.
