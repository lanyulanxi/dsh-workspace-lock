# dsh-workspace-lock

English | [中文](README.md)

[![check](https://github.com/lanyulanxi/dsh-workspace-lock/actions/workflows/check.yml/badge.svg)](https://github.com/lanyulanxi/dsh-workspace-lock/actions/workflows/check.yml)

A password lock for the DeepSeek Harness workspace: **you must enter a password before the workspace opens**, and while locked an opaque overlay covers the UI so no session content is visible. Includes password change, one-time recovery codes, idle auto-lock, and a "lock now" action.

> Built for DeepSeek Harness `0.2.2-rc.5` (Desktop and Web), developed and verified on Windows.

## Features

- **Locked at startup** — after every DeepSeek launch the first screen asks for the password.
- **Locked before mount** — the overlay arrives through the Host's structured index injections, so it exists *before* the app renders; no flash of session content.
- **Two layers** — on the Web carrier, page requests to `/api` return `423` while locked; on Desktop the overlay hides `#root` (see "How it works").
- **Idle auto-lock** — 5 minutes by default; 1 / 5 / 15 / 30 / 60 minutes or never.
- **Recovery codes** — ten one-time codes at setup, copy-all in one click, regenerable at any time (older codes are invalidated).
- **Change password / lock now** — Settings → Security, plus a lock button at the sidebar foot.
- **No dependencies** — Node built-ins on the Host, runtime-provided React on the Client.

## Install

Requires DeepSeek Harness `>= 0.2.2-rc.5`.

1. Clone this repository to a local directory, e.g. `D:\deepseek\dsh-workspace-lock`.
2. Install it as a local plugin:
   - **UI**: Settings → Plugins → Add plugin → pick the directory, or
   - **CLI/agent**: `plugin_manager install_bundle` with the absolute directory as target.
3. **Fully quit and restart DeepSeek.** The overlay script is injected when the Host boots; a page refresh is not enough.
4. On first open, set a password (at least 8 characters), save the ten recovery codes, and continue.

The installed row is named `@local/dsh-workspace-lock`. The scope is only a local identifier; renaming it requires reinstalling the plugin.

## Usage

| Action | Where |
|---|---|
| Unlock | The first screen after launch |
| Forgot password | Lock screen → "Forgot your password?" → recovery code + new password |
| Change password | Settings → Security → Change password |
| Regenerate recovery codes | Settings → Security → Generate new recovery codes (current password required) |
| Auto-lock duration | Settings → Security → Auto-lock |
| Lock now | Sidebar lock button, or Settings → Security → Lock now |

### Forgot the password and lost the recovery codes

Delete `workspace-lock/vault.json` in the profile directory and restart DeepSeek:

```
C:\Users\<you>\.dsh\profiles\desktop\workspace-lock\vault.json
```

This clears the password, recovery codes, and auto-lock preference only. Sessions, account sign-in, and other plugins are untouched.

## Security model

This is a **local screen lock**, not disk encryption:

| Scenario | Protected |
|---|---|
| A colleague walks up to your signed-in window | ✅ lock screen only |
| Another browser on the same machine, not signed in to DSH | ✅ DSH cookie + password |
| Calling `/api` directly while locked (Web) | ✅ `423` |
| Page API calls while locked (Desktop) | ⚠️ the shell forwards them with browser headers stripped, so the overlay is the barrier |
| A local process reading `vault.json` or session JSONL | ❌ plain text on disk |
| Deleting `vault.json`, disabling the plugin, or editing the patch | ❌ equivalent to a reset |

Passwords use salted scrypt (N=32768, r=8, p=1); recovery codes are hashed the same way. Failed unlocks back off (30 s after 5 failures, 5 minutes after 10).

## How it works

The Host pushes three rows through `webserver/index-inject`: a stylesheet, the overlay container, and an inline script.

- **Web**: `renderIndex` renders those rows into the HTML; the script hides `#root`, probes `api/lock/state`, and decides whether to show the lock screen.
- **Desktop**: the window loads the bundled `dsh-app://app/` index, never the Web server; the renderer applies the same rows before mounting the app.

The overlay only talks to `/api/lock/*`, which the API gate always allows. If those routes answer `404` (plugin disabled or not loaded), the overlay fails open so it can never brick the workspace.

## Configuration

```yaml
- insert:
    - id: workspace-lock
      name: '@local/dsh-workspace-lock'
      config:
        autoLockMinutes: 5      # default; editable from the lock UI afterwards
        language: auto          # auto | zh | en
```

## Uninstall / emergency disable

- UI: Settings → Plugins → disable "Workspace lock".
- Patch: append to the profile's `cordis.patch.yml`:

  ```yaml
  - id: workspace-lock
    name: '@local/dsh-workspace-lock'
    disabled: true
  ```

  then restart DeepSeek.

## Known limitations

- The Desktop app still boots behind the overlay; session data may already be in memory.
- Session JSONL files on disk are not encrypted.
- Background agents, schedules, and subagents keep running while locked.
- The overlay script is injected at boot, so UI changes require a host restart.

## Development

```
index.js            Host plugin: state machine, gates, overlay injection, routes
lib/vault.js        scrypt hashing and recovery codes
lib/overlay.js      overlay injection rows (style / container / script)
lib/i18n.js         lock-screen copy (zh / en)
client.js           Client plugin: settings page and sidebar lock button
locale/*.json       Plugin Manager metadata
docs/DETAIL.md      plugin detail page
test/smoke.test.mjs smoke tests
```

```bash
node --check index.js
node --test test/
```

## License

MIT
