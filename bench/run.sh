#!/usr/bin/env bash
# Runs one prompt several times on the local WordPress, each run the request Analyze
# results sends, and saves each run as bench/out/<label>-<model>-<time>-<n>.json.
#
#   bench/run.sh <prompt> <model> <runs> <label>
#
# <prompt> is "approved", for the plugin's own prompt (shared/synthesis-prompt.txt,
# the approved one in notebooklm/README.md), or a file under bench/prompts/, which git
# ignores. <model> is one the synthesis screen offers, such as gemini-3.8-flash.
# <label> names the prompt in the table bench/tabulate.mjs makes, such as "approved"
# or "candidate".
#
# Needs the local WordPress running (bin/wp-init, then docker compose up -d) with a
# Google API key on FireHouse → Settings or in .env. Only a one-off WP-CLI container is
# started (--no-deps), so the running site is left as it is. Each run takes a few
# minutes and is billed to that key's Google Cloud project.
set -euo pipefail

cd "$(dirname "$0")/.."
# Git Bash on Windows would otherwise rewrite /var/www/... arguments into Windows paths.
export MSYS_NO_PATHCONV=1

if [ "$#" -ne 4 ]; then
	sed -n '2,16p' "$0" | sed 's/^# \{0,1\}//'
	exit 2
fi
prompt=$1
model=$2
runs=$3
label=$4

if ! [[ "$runs" =~ ^[1-9][0-9]?$ ]]; then
	echo "Runs is a number from 1 to 99." >&2
	exit 2
fi
if ! [[ "$label" =~ ^[A-Za-z0-9._-]+$ ]]; then
	echo "The label may hold letters, digits, dots, dashes and underscores." >&2
	exit 2
fi

if [ "$prompt" = approved ]; then
	inside=/var/www/html/wp-content/plugins/firehouse/shared/synthesis-prompt.txt
else
	bench=$(cd bench && pwd -P)
	file=$(cd "$(dirname "$prompt")" && pwd -P)/$(basename "$prompt")
	case "$file" in
		"$bench"/prompts/*) inside=/var/www/bench/${file#"$bench"/} ;;
		*)
			echo "Put the prompt in bench/prompts/, which git ignores, so the container can read it." >&2
			exit 2
			;;
	esac
	if [ ! -f "$file" ]; then
		echo "No such file: $prompt" >&2
		exit 2
	fi
fi

mkdir -p bench/out
for n in $(seq 1 "$runs"); do
	out="bench/out/${label}-${model}-$(date -u +%Y%m%dT%H%M%SZ)-${n}.json"
	echo "Run $n of $runs: $label on $model ..." >&2
	if docker compose -f docker-compose.yml -f bench/compose.yml run --rm --no-deps -T wpcli \
		eval-file /var/www/bench/runs.php "$inside" "$model" "$label" > "$out.part"; then
		mv "$out.part" "$out"
		echo "$out" >&2
	else
		rm -f "$out.part"
		echo "Run $n stopped; nothing was saved for it." >&2
		exit 1
	fi
done
