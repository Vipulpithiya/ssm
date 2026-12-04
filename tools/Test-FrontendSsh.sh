#!/usr/bin/env bash
set -euo pipefail

# A local transport simulator. No real SSH connection or deployment occurs.
scratch=$(mktemp -d)
trap 'rm -rf -- "$scratch"' EXIT
export TRANSPORT_LOG="$scratch/transport.log"

cat > "$scratch/ssh" <<'MOCK'
#!/usr/bin/env bash
set -euo pipefail
[[ "$*" == *'StrictHostKeyChecking=yes'* && "$*" == *'HostKeyAlgorithms=ssh-ed25519'* ]]
[[ "$*" != *"$SSH_PASSWORD"* ]]
[[ "$("$SSH_ASKPASS")" == "$SSH_PASSWORD" ]]
[[ "$(cat "${2#UserKnownHostsFile=}")" == "$SSH_KNOWN_HOSTS" ]]

if [[ " $* " == *' -M '* ]]; then
  [[ " $* " == *' -fN '* && " $* " == *' -S '* ]]
  if [[ "${MOCK_MASTER_RESET_ONCE:-0}" == 1 && ! -e "$TRANSPORT_LOG.reset-master" ]]; then
    touch "$TRANSPORT_LOG.reset-master"
    printf 'master-reset\n' >> "$TRANSPORT_LOG"
    exit 255
  fi
  [[ ! -e "$TRANSPORT_LOG.master" ]]
  touch "$TRANSPORT_LOG.master"
  printf 'master\n' >> "$TRANSPORT_LOG"
  exit 0
fi
if [[ " $* " == *' -O check '* ]]; then
  [[ -e "$TRANSPORT_LOG.master" ]]
  exit 0
fi
if [[ " $* " == *' -O exit '* ]]; then
  [[ -e "$TRANSPORT_LOG.master" ]]
  rm "$TRANSPORT_LOG.master"
  printf 'close\n' >> "$TRANSPORT_LOG"
  exit 0
fi

# Every remote command must reuse the authenticated SSH master connection.
[[ -e "$TRANSPORT_LOG.master" ]]
[[ "$*" == *'ControlPath='* && "$*" == *'BatchMode=yes'* ]]
command="${*: -1}"
decoded=$(printf '%s' "${command##* }" | base64 -d | iconv -f UTF-16LE -t UTF-8)
[[ ${#command} -lt 8191 ]]
[[ "$decoded" == *"$RELEASE_ID"* && "$decoded" != *'ExecutionPolicy'* ]]
if [[ "$decoded" == *'ReadLine()'* ]]; then
  IFS= read -r source
  [[ "$(printf '%s' "$source" | base64 -d)" == "$(cat deploy/iis/Deploy-Frontend.ps1)" ]]
  if [[ "${MOCK_ACTIVATE_FAIL:-0}" == 1 ]]; then
    printf 'activate-failed\n' >> "$TRANSPORT_LOG"
    exit 255
  fi
  printf 'activate\n' >> "$TRANSPORT_LOG"
else
  [[ "$decoded" == *'New-Item'* ]]
  if [[ "${MOCK_STAGE_RESET_ONCE:-0}" == 1 && ! -e "$TRANSPORT_LOG.reset-stage" ]]; then
    touch "$TRANSPORT_LOG.reset-stage"
    printf 'stage-reset\n' >> "$TRANSPORT_LOG"
    exit 255
  fi
  printf 'stage\n' >> "$TRANSPORT_LOG"
fi
MOCK

cat > "$scratch/scp" <<'MOCK'
#!/usr/bin/env bash
set -euo pipefail
[[ "$*" == *'StrictHostKeyChecking=yes'* && "$*" != *"$SSH_PASSWORD"* ]]
[[ "$*" == *'ControlPath='* && "$*" == *'BatchMode=yes'* ]]
[[ -e "$TRANSPORT_LOG.master" ]]
[[ "${*: -1}" == "Administrator@103.96.18.237:D:/citl.co.in/DeployStaging/$RELEASE_ID/" ]]
if [[ "${MOCK_SCP_RESET_ONCE:-0}" == 1 && ! -e "$TRANSPORT_LOG.reset-scp" ]]; then
  touch "$TRANSPORT_LOG.reset-scp"
  printf 'scp-reset\n' >> "$TRANSPORT_LOG"
  exit 255
fi
printf 'scp\n' >> "$TRANSPORT_LOG"
MOCK

chmod 700 "$scratch/ssh" "$scratch/scp"
export PATH="$scratch:$PATH"
export SSH_HOST=103.96.18.237 SSH_USERNAME=Administrator SSH_PASSWORD=fixture-password-only
export SSH_KNOWN_HOSTS='fixture-pinned-host-key'

run_case() {
  local id="$1" expected="$2"
  export RELEASE_ID="$id"
  rm -f "$TRANSPORT_LOG" "$TRANSPORT_LOG".*
  bash tools/Deploy-FrontendOverSsh.sh
  [[ ! -e "$TRANSPORT_LOG.master" ]]
  [[ "$(cat "$TRANSPORT_LOG")" == "$expected" ]]
}

run_case aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa-1-1 $'master\nstage\nscp\nactivate\nclose'
export MOCK_MASTER_RESET_ONCE=1
run_case bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb-1-1 $'master-reset\nmaster\nstage\nscp\nactivate\nclose'
unset MOCK_MASTER_RESET_ONCE
export MOCK_STAGE_RESET_ONCE=1
run_case cccccccccccccccccccccccccccccccccccccccc-1-1 $'master\nstage-reset\nstage\nscp\nactivate\nclose'
unset MOCK_STAGE_RESET_ONCE
export MOCK_SCP_RESET_ONCE=1
run_case dddddddddddddddddddddddddddddddddddddddd-1-1 $'master\nstage\nscp-reset\nscp\nactivate\nclose'
unset MOCK_SCP_RESET_ONCE
export MOCK_ACTIVATE_FAIL=1 RELEASE_ID=eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee-1-1
rm -f "$TRANSPORT_LOG" "$TRANSPORT_LOG".*
if bash tools/Deploy-FrontendOverSsh.sh; then echo 'Failed activation was reported successful.' >&2; exit 1; fi
[[ "$(cat "$TRANSPORT_LOG")" == $'master\nstage\nscp\nactivate-failed\nclose' ]]
[[ ! -e "$TRANSPORT_LOG.master" ]]
unset MOCK_ACTIVATE_FAIL

export RELEASE_ID='../invalid'
rm -f "$TRANSPORT_LOG" "$TRANSPORT_LOG".*
if bash tools/Deploy-FrontendOverSsh.sh; then echo 'Unsafe release ID was accepted.' >&2; exit 1; fi
[[ ! -e "$TRANSPORT_LOG" ]]
echo 'PASS: pinned host, one SSH authentication per release, staged retries, one-shot activation and master cleanup.'
