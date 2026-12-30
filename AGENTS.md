# Working on EchoRelay

Keep personal values on the user's display. Treat repository files, actions logs, screenshots and GitHub Pages as public.

## A private layout for one person

When someone wants a different order, theme or set of widgets, generate a preset in your reply. No repository write is needed for an individual preset. The owner opens **Personale → pencil → Codice disposizione**, enters the digits, checks the preview and saves.

```sh
node tools/layout.mjs weather usage checklist note --accent=mint
node tools/layout.mjs 101234
```

The first command prints a validated profile and the digits `101234`. The second decodes the same preset. The first digit selects mint, peach, ice or lilac (1–4), the second turns seconds off or on (0–1). Remaining digits are widget types, in order, without repeats.

| Digit | Type | Digit | Type | Digit | Type |
| --- | --- | --- | --- | --- | --- |
| 1 | weather | 2 | usage | 3 | checklist |
| 4 | note | 5 | calendar | 6 | world |
| 7 | counter | 8 | links | 9 | countdown |

For custom titles and time zones give the user the single profile object as JSON. Validate it with `node tools/layout.mjs --stdin`. The pencil editor can load it under **Configura con un assistente AI**. Short codes restore the default titles and time zone. Both preserve saved values. Only publish a template when the request actually concerns the shared project.

## Shared defaults

- Edit [docs/dashboard.json](docs/dashboard.json). Validate with `node tools/layout.mjs`. Keep [the schema](docs/dashboard.schema.json) and [runtime checks](docs/panel/config.js) aligned.
- Keep the home view generic. Store private data separately from the configuration. A locally customized layout wins over the default. Restoring the project layout is an explicit action.
- Preserve the lagoon and clock hierarchy. Test portrait, compact landscape and the target Echo Show viewport. One screen displays up to three tiles.
- Bump the numeric cache revision in [docs/sw.js](docs/sw.js) once per release that changes the cached app. Include new local imports in its explicit file list. Keep the scope relative for forks.

## Add a widget

1. Register a descriptor in `docs/panel/config.js` and the schema. Keep existing code digits stable. Assigning a new digit is optional.
2. Add a face and a touch detail view in `docs/panel/widgets.js`. Follow the counter or calendar example. A face returns a DOM node and has no side effects. An open function gets `box`, `descriptor`, `now`, `value`, `update` and `close`. It may return a function for the next visible minute.
3. For personal values, add a checked storage key and reader in `docs/panel/storage.js`. Only add a type to `homeTypes` if its face and details use public inputs exclusively. Render text with text nodes. Layouts are data and cannot run scripts.
4. Keep remote data opt-in, use a specific allowed destination, cancel work when hidden and show the last good sample with its age. Provide offline, refused and unavailable states. Never paste secrets into the site or wire up browser access to local account files.
5. Update [the Italian guide](docs/INIZIA.it.md) and tests. Run `npm ci --ignore-scripts` and `npm test` on Node 24, then `node tools/check-app.mjs` and `node tools/check-widgets.mjs` with Chrome. Review the screenshots under `artifacts/`. The GitHub workflow also tests an isolated installation and the separate LAN export.

## Usage and hardware claims

Use documented remaining-window data only. Account usage snapshots are private and expire. Never present a stale reading as a full quota or a manual figure as live. The 16-digit reading code is separate from the layout preset. See [the usage guide](docs/USAGE.it.md).

A cached copy, a standalone window, a visible foreground page and voice routing are separate observations. Distinguish synthetic browser tests from a real Echo. Keep screen lock optional and avoid artificial taps, background playback and automatic relaunch. Keep timed Silk checks bounded, tap-only and separate from the persistent preference. Never infer consent from a trial. Only an explicit opt-in to continuous mode can persist across visits. Reuse the local zero-filled waveform while the page is visible. Stop on disable, exit, interruption or loss of visibility. Handle blocked autoplay with one clear resume button, without a retry loop. Test offline reload, revocation, release and data removal. The optional continuous wall-clock check is `node tools/soak-silk.mjs --continuous`.
