#!/usr/bin/env bash
set -euo pipefail

: "${SSH_HOST:?Missing SSH_HOST}" "${SSH_USERNAME:?Missing SSH_USERNAME}"
: "${SSH_PASSWORD:?Missing SSH_PASSWORD}" "${SSH_KNOWN_HOSTS:?Missing SSH_KNOWN_HOSTS}"
: "${RELEASE_ID:?Missing RELEASE_ID}"
[[ "$SSH_HOST" =~ ^[a-zA-Z0-9.-]+$ && "$SSH_USERNAME" =~ ^[a-zA-Z0-9_-]+$ ]]
[[ "$RELEASE_ID" =~ ^[a-f0-9]{40}-[0-9]+-[0-9]+$ ]]

scratch=$(mktemp -d)
printf '%s\n' "$SSH_KNOWN_HOSTS" > "$scratch/known_hosts"
cat > "$scratch/askpass" <<'ASKPASS'
#!/bin/sh
printf '%s\n' "$SSH_PASSWORD"
ASKPASS
chmod 700 "$scratch/askpass"
export SSH_ASKPASS="$scratch/askpass" SSH_ASKPASS_REQUIRE=force DISPLAY=utclsdm-deploy:0
options=(-o "UserKnownHostsFile=$scratch/known_hosts" -o StrictHostKeyChecking=yes
  -o UpdateHostKeys=no -o HostKeyAlgorithms=ssh-ed25519 -o PreferredAuthentications=password
  -o PubkeyAuthentication=no -o NumberOfPasswordPrompts=1 -o ConnectTimeout=15)
remote="${SSH_USERNAME}@${SSH_HOST}"
control="$scratch/control.sock"
master_ready=false
session_options=("${options[@]}" -o "ControlPath=$control" -o ControlMaster=no -o BatchMode=yes)

cleanup() {
  if [[ "$master_ready" == true ]]; then
    ssh "${options[@]}" -S "$control" -O exit "$remote" </dev/null >/dev/null 2>&1 || true
  fi
  rm -rf -- "$scratch"
}
trap cleanup EXIT

# Authenticate once, then reuse the same SSH TCP connection for staging,
# SCP and activation. Windows OpenSSH can reset rapid successive handshakes.
# Client-side multiplexing requires no change to sshd on VPR-SERVER.
for attempt in 1 2 3 4; do
  if ssh "${options[@]}" -M -S "$control" -fN "$remote" </dev/null; then
    master_ready=true
    if ssh "${options[@]}" -S "$control" -O check "$remote" </dev/null >/dev/null 2>&1; then
      break
    fi
    ssh "${options[@]}" -S "$control" -O exit "$remote" </dev/null >/dev/null 2>&1 || true
    master_ready=false
  fi
  if ((attempt == 4)); then
    echo "Could not establish one verified SSH master connection." >&2
    exit 1
  fi
  sleep "$((attempt * 4))"
done

# GitHub-hosted runners can encounter transient SSH handshake resets when
# opening successive sessions. Retry only the idempotent staging operations.
# Activation is intentionally NOT retried: it changes the live application.
retry_stage_transport() {
  local attempt
  for attempt in 1 2 3 4; do
    if "$@" < /dev/null; then return 0; fi
    if ((attempt == 4)); then
      echo "Staging transport failed after four attempts." >&2
      return 1
    fi
    sleep "$((attempt * 4))"
  done
}

# Inline commands work with the server's existing policy; no execution-policy changes.
encode() { iconv -f UTF-8 -t UTF-16LE | base64 -w 0; }
mkdir_command="\$ErrorActionPreference='Stop'; \$stage='D:/citl.co.in/DeployStaging/${RELEASE_ID}'; if (-not (Test-Path -LiteralPath \$stage)) { New-Item -ItemType Directory -Path \$stage -ErrorAction Stop | Out-Null }; if (-not (Test-Path -LiteralPath \$stage -PathType Container)) { throw 'Unable to create staging directory.' }"
encoded=$(printf '%s' "$mkdir_command" | encode)
retry_stage_transport ssh "${session_options[@]}" "$remote" "powershell.exe -NoLogo -NoProfile -NonInteractive -EncodedCommand $encoded"
retry_stage_transport scp "${session_options[@]}" output/frontend/frontend.zip output/frontend/artifact.json "$remote:D:/citl.co.in/DeployStaging/$RELEASE_ID/"
# Windows OpenSSH's default cmd.exe limits command lines to 8191 characters.
activate_command="\$ErrorActionPreference='Stop'; \$source=[Text.Encoding]::UTF8.GetString([Convert]::FromBase64String([Console]::In.ReadLine())); & ([scriptblock]::Create(\$source)) -ReleaseId '$RELEASE_ID'"
encoded=$(printf '%s' "$activate_command" | encode)
{ base64 -w 0 deploy/iis/Deploy-Frontend.ps1; printf '\n'; } | ssh "${session_options[@]}" "$remote" "powershell.exe -NoLogo -NoProfile -NonInteractive -EncodedCommand $encoded"
