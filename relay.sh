#!/bin/sh
# Run from the checkout on the host. This script never installs system packages.
set -eu
cd "$(dirname "$0")"
usage() {
  cat <<'HELP'
sh relay.sh demo
sh relay.sh local
sh relay.sh interpret
sh relay.sh benchmark
sh relay.sh start|quick [passive|held] [15s|1..720] [--context|vocabulary_id|-]
sh relay.sh report [--json] [trial_id]
sh relay.sh note trial_id visible|gone|unknown bare|named|interrupted|unknown 1234|none|unknown
sh relay.sh model
sh relay.sh stop

local     downloads and warms the local model without an Amazon account
interpret reads one test sentence from standard input after local
benchmark tests fixed synthetic Italian phrases after local
--context uses local interpretation instead of a fixed vocabulary
start     listens only on 127.0.0.1:8080
quick     also opens a temporary public Cloudflare tunnel
15s       short control, otherwise use whole minutes
-         selects the code prompt instead of a word
HELP
}
fail() { printf '%s\n' "$1" >&2; exit 1; }
action=${1:-help}
if [ "$#" -gt 0 ]; then shift; fi
case "$action" in
  help|-h|--help) usage; exit 0 ;;
  start|quick|demo|local|interpret|benchmark|report|note|model|stop) ;;
  *) usage >&2; exit 2 ;;
esac
docker compose version >/dev/null 2>&1 || fail 'Docker con Compose v2 e supporto per --wait richiesti.'
if [ -f vocabulary.local.json ]; then
  export COMPOSE_FILE=compose.yaml:compose.words.yaml
fi
prepare_model() {
  docker compose build relay
  docker compose --profile local up -d --wait --wait-timeout 90 ollama
  if ! docker compose --profile local exec -T ollama ollama show qwen3:4b-instruct >/dev/null 2>&1; then
    printf '%s\n' 'Scarico i pesi del modello locale (circa 2,5 GB) nel volume Docker.'
    docker compose --profile download run --rm --no-deps -T weights
  fi
  docker compose run --rm --no-deps -T relay node tools/local.mjs warm
}
case "$action" in
  local)
    export RELAY_CONTEXT=1
    prepare_model
    exit 0 ;;
  benchmark)
    export RELAY_CONTEXT=1
    exec docker compose run --rm --no-deps -T relay node tools/benchmark.mjs ;;
  interpret)
    export RELAY_CONTEXT=1
    printf '%s\n' 'Inserisci una frase in italiano e premi Invio.' >&2
    exec docker compose run --rm --no-deps -T relay node tools/local.mjs interpret ;;
  demo)
    docker compose build relay
    exec docker compose run --rm --no-deps -T relay node tools/demo.mjs ;;
  report)
    exec docker compose exec -T relay node tools/report.mjs "$@" ;;
  note)
    exec docker compose exec -T relay node tools/report.mjs note "$@" ;;
  model)
    docker compose build relay >&2
    exec docker compose run --rm --no-deps -T relay node tools/model.mjs --stdout ;;
  stop)
    exec docker compose --profile quick --profile local --profile download down ;;
esac

export RELAY_CONTEXT=0
[ "$#" -le 3 ] || fail 'Troppi parametri. Vedi sh relay.sh help.'
if [ "$#" -ge 1 ]; then
  case "$1" in passive|held) export TRIAL_MODE="$1" ;; *) fail 'Usa passive oppure held.' ;; esac
fi
if [ "$#" -ge 2 ]; then
  case "$2" in
    15s) export TRIAL_MINUTES=0.25 ;;
    ''|*[!0-9]*) fail 'Usa 15s oppure un numero intero di minuti.' ;;
    *)
      [ "$2" -ge 1 ] && [ "$2" -le 720 ] || fail 'Durata da 1 a 720 minuti.'
      export TRIAL_MINUTES="$2" ;;
  esac
fi
if [ "$#" -ge 3 ]; then
  case "$3" in
    --context) export TRIAL_WORD='' RELAY_CONTEXT=1 ;;
    -) export TRIAL_WORD='' ;;
    ''|*[!a-z0-9_]*) fail 'Usa un ID del dizionario oppure -.' ;;
    *) export TRIAL_WORD="$3" ;;
  esac
fi

if [ -z "${ALEXA_SKILL_ID:-}" ] && [ ! -e .env ]; then
  printf 'Skill ID dalla console Alexa (amzn1.ask.skill.…): ' >&2
  IFS= read -r skill || fail 'Manca lo Skill ID.'
  printf '%s\n' "$skill" | grep -Eq '^amzn1\.ask\.skill\.[0-9a-fA-F]{8}(-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12}$' ||
    fail 'Formato inatteso. Usa lo Skill ID, non la password.'
  (umask 077; set -C; printf 'ALEXA_SKILL_ID=%s\n' "$skill" > .env)
fi

if [ "$action" = start ] && [ -n "$(docker compose --profile quick ps -q tunnel)" ]; then
  fail 'Tunnel già attivo. Per passare al solo server locale esegui prima sh relay.sh stop.'
fi

if [ "$RELAY_CONTEXT" = 1 ]; then prepare_model; fi
docker compose up -d --wait --wait-timeout 90 --build --force-recreate relay
if [ "$action" = start ]; then
  printf '%s\n' 'Backend locale attivo. Inoltra solo POST /alexa dal tuo proxy HTTPS.'
  exit 0
fi

printf '%s\n' 'Apro un endpoint di prova pubblico. Il report rimane accessibile solo dal server.'
docker compose --profile quick up -d --no-deps tunnel
i=0
while [ "$i" -lt 45 ]; do
  url=$(docker compose --profile quick logs --no-color --no-log-prefix --tail 100 tunnel 2>&1 |
    grep -Eo 'https://[a-z0-9-]+\.trycloudflare\.com' | tail -n 1)
  if [ -n "$url" ] && [ -n "$(docker compose --profile quick ps -q tunnel)" ]; then
    printf '\nEndpoint HTTPS per Alexa: %s/alexa\n' "$url"
    printf '%s\n' 'Controlla questo URL dopo ogni riavvio del tunnel. Arresto: sh relay.sh stop'
    exit 0
  fi
  i=$((i + 1))
  sleep 1
done
fail 'URL non trovato. Controlla docker compose --profile quick logs tunnel. Arresto: sh relay.sh stop'
