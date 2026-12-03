/**
 * Workspace-lock overlay, delivered through the Host's structured index
 * injections.
 *
 * The Desktop window loads its index from the bundled `dist`, not from the Web
 * server, so a Host route replacement can never reach it. The one seat both
 * carriers share is `webserver/index-inject`: the Desktop renderer applies
 * those rows before it mounts the app, and the Web index renders them inline.
 * The row set is therefore always injected, and the script decides at runtime
 * whether this page is locked.
 */

const LOCK_MARK = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4.5" y="10.5" width="15" height="9.5" rx="2.2"/><path d="M8 10.5V7.8a4 4 0 0 1 8 0v2.7"/><circle cx="12" cy="15.2" r="1.2" fill="currentColor" stroke="none"/></svg>'

const CSS = `
html.dshl-locked #root{visibility:hidden!important}
#dsh-workspace-lock{position:fixed;inset:0;z-index:2147483646;display:grid;place-items:center;padding:24px;background:#f3f4f6;color:#16181d;font:14px/1.55 -apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",system-ui,sans-serif;-webkit-font-smoothing:antialiased;color-scheme:light dark}
@media (prefers-color-scheme:dark){#dsh-workspace-lock{background:#111214;color:#eceef2}}
#dsh-workspace-lock.dshl-hidden{display:none}
#dsh-workspace-lock .dshl-card{width:min(92vw,400px);background:#fff;border:1px solid #e2e5ea;border-radius:18px;padding:28px 26px 24px;box-shadow:0 18px 50px rgba(15,23,42,.10)}
@media (prefers-color-scheme:dark){#dsh-workspace-lock .dshl-card{background:#1a1c20;border-color:#2a2e35;box-shadow:0 18px 50px rgba(0,0,0,.45)}}
#dsh-workspace-lock .dshl-mark{width:40px;height:40px;border-radius:12px;display:grid;place-items:center;background:rgba(77,107,254,.14);color:#4d6bfe;margin-bottom:16px}
#dsh-workspace-lock h1{font-size:19px;line-height:1.35;margin:0 0 6px;font-weight:600}
#dsh-workspace-lock h2{font-size:13px;margin:20px 0 4px;font-weight:600}
#dsh-workspace-lock p{margin:0 0 4px}
#dsh-workspace-lock .dshl-sub{color:#6b7280;margin:0 0 20px}
#dsh-workspace-lock .dshl-hint{color:#6b7280;font-size:12.5px;margin:0 0 10px}
#dsh-workspace-lock label{display:block;font-size:12px;color:#6b7280;margin:12px 0 6px}
#dsh-workspace-lock input{width:100%;box-sizing:border-box;padding:9px 12px;border:1px solid #d6d9de;border-radius:10px;background:#fff;color:inherit;font:inherit}
#dsh-workspace-lock input:focus{outline:2px solid rgba(77,107,254,.45);outline-offset:1px;border-color:#4d6bfe}
#dsh-workspace-lock button{width:100%;margin-top:14px;padding:10px 12px;border:0;border-radius:10px;background:#4d6bfe;color:#fff;font:inherit;font-weight:600;cursor:pointer}
#dsh-workspace-lock button:disabled{opacity:.55;cursor:default}
#dsh-workspace-lock .dshl-notice{margin:0 0 14px;padding:9px 12px;border-radius:10px;font-size:13px;background:rgba(37,99,235,.12);color:#2563eb}
#dsh-workspace-lock .dshl-notice.dshl-error{background:rgba(192,57,43,.12);color:#c0392b}
#dsh-workspace-lock details{margin-top:20px;padding-top:16px;border-top:1px solid #eceef1}
#dsh-workspace-lock summary{cursor:pointer;color:#6b7280;font-size:13px;list-style:none}
#dsh-workspace-lock summary::-webkit-details-marker{display:none}
#dsh-workspace-lock summary::before{content:"\\25B8";display:inline-block;margin-right:6px}
#dsh-workspace-lock details[open] summary::before{transform:rotate(90deg)}
#dsh-workspace-lock .dshl-codes{list-style:none;margin:14px 0 18px;padding:0;display:grid;grid-template-columns:1fr 1fr;gap:8px}
#dsh-workspace-lock .dshl-actions{display:flex;gap:8px}
#dsh-workspace-lock .dshl-actions button{margin-top:0;flex:1}
#dsh-workspace-lock .dshl-actions button.dshl-secondary{background:transparent;color:#4d6bfe;border:1px solid rgba(77,107,254,.45)}
#dsh-workspace-lock .dshl-codes code{display:block;padding:7px 9px;border:1px solid #e2e5ea;border-radius:8px;font:13px/1.4 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;text-align:center;letter-spacing:.4px}
@media (prefers-color-scheme:dark){#dsh-workspace-lock .dshl-codes code{border-color:#2a2e35;background:#14161a}}
#dsh-workspace-lock .dshl-spinner{width:18px;height:18px;border-radius:50%;border:2px solid rgba(77,107,254,.25);border-top-color:#4d6bfe;animation:dshl-spin .8s linear infinite;margin:4px 0 2px}
@keyframes dshl-spin{to{transform:rotate(360deg)}}
`

/**
 * Build the three injection rows (style, container, script) for one language.
 * @param {Record<string, any>} t
 * @returns {Array<Record<string, unknown>>}
 */
export function overlayRows(t) {
  return [
    { kind: 'style', text: CSS },
    { kind: 'html', placement: 'body', html: '<div id="dsh-workspace-lock" data-state="loading"></div>' },
    { kind: 'script', placement: 'body', text: scriptFor(t) },
  ]
}

/** @param {unknown} value @returns {string} */
function esc(value) {
  return String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]))
}

/**
 * @param {Record<string, any>} t
 * @returns {string}
 */
function scriptFor(t) {
  const strings = JSON.stringify({
    lockedTitle: t.lockedTitle,
    lockedSubtitle: t.lockedSubtitle,
    setupTitle: t.setupTitle,
    setupSubtitle: t.setupSubtitle,
    password: t.labelPassword,
    newPassword: t.labelNewPassword,
    confirm: t.labelConfirm,
    unlock: t.actionUnlock,
    create: t.actionCreate,
    forgot: t.forgotSummary,
    recoveryTitle: t.recoveryTitle,
    recoveryHint: t.recoveryHint,
    code: t.labelRecoveryCode,
    reset: t.actionReset,
    codesTitle: t.codesTitleSetup,
    codesNote: t.codesNoteNew,
    continue: t.actionContinue,
    copy: t.overlayCopy,
    copied: t.overlayCopied,
    copyFailed: t.overlayCopyFailed,
    loading: t.overlayLoading,
    retry: t.overlayRetry,
    failed: t.failClosed,
  })

  return `(function () {
  var S = ${strings};
  var host = document.getElementById('dsh-workspace-lock');
  if (!host) return;
  var root = document.documentElement;
  root.classList.add('dshl-locked');
  var state = { view: 'loading', notice: null, codes: null, busy: false };
  var settled = false;

  function esc(v) { return String(v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  function api(path, body) {
    var init = body === undefined
      ? { headers: { accept: 'application/json' }, cache: 'no-store', credentials: 'same-origin' }
      : { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json' }, body: JSON.stringify(body), credentials: 'same-origin' };
    return fetch('api/lock/' + path, init).then(function (r) { return r.json(); });
  }

  // A 404 means the Host plugin is not loaded (disabled or still starting):
  // fail open so an unavailable lock can never brick the workspace.
  function probe() {
    return fetch('api/lock/state', { headers: { accept: 'application/json' }, cache: 'no-store', credentials: 'same-origin' })
      .then(function (r) { return r.status === 404 ? { phase: 'unlocked' } : r.json(); });
  }

  function hide() {
    host.classList.add('dshl-hidden');
    root.classList.remove('dshl-locked');
  }

  function show() {
    host.classList.remove('dshl-hidden');
    root.classList.add('dshl-locked');
  }

  function notice() {
    if (!state.notice) return '';
    return '<p class="dshl-notice' + (state.notice.kind === 'error' ? ' dshl-error' : '') + '">' + esc(state.notice.text) + '</p>';
  }

  function mark() { return '<div class="dshl-mark">${LOCK_MARK.replace(/'/g, "\\'")}</div>'; }

  function render() {
    var body = '';
    if (state.view === 'loading') {
      body = '<div class="dshl-spinner" aria-hidden="true"></div><p class="dshl-sub">' + esc(S.loading) + '</p>';
    } else if (state.view === 'error') {
      body = '<h1>' + esc(S.lockedTitle) + '</h1><p class="dshl-sub">' + esc(S.failed) + '</p>'
        + '<button type="button" data-action="retry">' + esc(S.retry) + '</button>';
    } else if (state.view === 'setup') {
      body = '<h1>' + esc(S.setupTitle) + '</h1><p class="dshl-sub">' + esc(S.setupSubtitle) + '</p>'
        + notice()
        + '<label for="dshl-pw">' + esc(S.password) + '</label>'
        + '<input id="dshl-pw" type="password" autocomplete="new-password" minlength="8" autofocus>'
        + '<label for="dshl-cf">' + esc(S.confirm) + '</label>'
        + '<input id="dshl-cf" type="password" autocomplete="new-password" minlength="8">'
        + '<button type="button" data-action="setup">' + esc(S.create) + '</button>';
    } else if (state.view === 'codes') {
      body = '<h1>' + esc(S.codesTitle) + '</h1><p class="dshl-sub">' + esc(S.codesNote) + '</p>'
        + notice()
        + '<ol class="dshl-codes">' + state.codes.map(function (code) { return '<li><code>' + esc(code) + '</code></li>'; }).join('') + '</ol>'
        + '<div class="dshl-actions">'
        + '<button type="button" class="dshl-secondary" data-action="copy">' + esc(S.copy) + '</button>'
        + '<button type="button" data-action="continue">' + esc(S.continue) + '</button>'
        + '</div>';
    } else {
      body = '<h1>' + esc(S.lockedTitle) + '</h1><p class="dshl-sub">' + esc(S.lockedSubtitle) + '</p>'
        + notice()
        + '<label for="dshl-pw">' + esc(S.password) + '</label>'
        + '<input id="dshl-pw" type="password" autocomplete="current-password" autofocus>'
        + '<button type="button" data-action="unlock">' + esc(S.unlock) + '</button>'
        + '<details><summary>' + esc(S.forgot) + '</summary>'
        + '<h2>' + esc(S.recoveryTitle) + '</h2><p class="dshl-hint">' + esc(S.recoveryHint) + '</p>'
        + '<label for="dshl-rc">' + esc(S.code) + '</label>'
        + '<input id="dshl-rc" type="text" autocomplete="off" spellcheck="false" placeholder="XXXXX-XXXXX">'
        + '<label for="dshl-rn">' + esc(S.newPassword) + '</label>'
        + '<input id="dshl-rn" type="password" autocomplete="new-password">'
        + '<button type="button" data-action="recovery">' + esc(S.reset) + '</button>'
        + '</details>';
    }
    host.innerHTML = '<section class="dshl-card" role="dialog" aria-modal="true">' + mark() + body + '</section>';
    var first = host.querySelector('input');
    if (first) first.focus();
  }

  function apply(value) {
    if (value && value.ok === true) { state.notice = null; return true; }
    state.notice = { kind: 'error', text: (value && value.message) || S.failed };
    render();
    return false;
  }

  function request(path, body) {
    if (state.busy) return;
    state.busy = true;
    host.querySelectorAll('button').forEach(function (b) { b.disabled = true; });
    api(path, body).then(function (value) {
      state.busy = false;
      if (path === 'setup' && value && value.ok === true && Array.isArray(value.codes)) {
        state.codes = value.codes;
        state.view = 'codes';
        render();
        return;
      }
      if (apply(value) === false) return;
      location.reload();
    }).catch(function () {
      state.busy = false;
      state.notice = { kind: 'error', text: S.failed };
      render();
    });
  }

  function unlockFlow() {
    probe().then(function (value) {
      if (!value || !value.phase) throw new Error('bad state');
      if (value.phase === 'unlocked') { settled = true; hide(); return; }
      settled = false;
      state.view = value.phase === 'setup' ? 'setup' : 'locked';
      show();
      render();
    }).catch(function () {
      state.view = 'error';
      show();
      render();
    });
  }

  function copyCodes() {
    if (!state.codes || state.codes.length === 0) return;
    var text = state.codes.join('\\n');
    function copied() {
      state.notice = { kind: 'info', text: S.copied };
      render();
    }
    function fallback() {
      var area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', 'readonly');
      area.style.position = 'fixed';
      area.style.top = '-1000px';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (error) { ok = false; }
      document.body.removeChild(area);
      if (ok) copied();
      else { state.notice = { kind: 'error', text: S.copyFailed }; render(); }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(copied).catch(fallback);
    } else {
      fallback();
    }
  }

  host.addEventListener('click', function (event) {
    var target = event.target;
    if (!target || target.tagName !== 'BUTTON') return;
    var action = target.getAttribute('data-action');
    if (action === 'retry') { state.view = 'loading'; render(); unlockFlow(); return; }
    if (action === 'continue') { location.reload(); return; }
    if (action === 'copy') { copyCodes(); return; }
    var pw = host.querySelector('#dshl-pw');
    if (action === 'unlock') return request('unlock', { password: pw ? pw.value : '' });
    if (action === 'setup') {
      var cf = host.querySelector('#dshl-cf');
      return request('setup', { password: pw ? pw.value : '', confirm: cf ? cf.value : '' });
    }
    if (action === 'recovery') {
      var rc = host.querySelector('#dshl-rc');
      var rn = host.querySelector('#dshl-rn');
      return request('recovery', { code: rc ? rc.value : '', next: rn ? rn.value : '' });
    }
  });

  host.addEventListener('keydown', function (event) {
    if (event.key !== 'Enter' || event.target.tagName !== 'INPUT') return;
    event.preventDefault();
    var button = host.querySelector('button[data-action]');
    if (button) button.click();
  });

  unlockFlow();
  setInterval(function () {
    if (!settled) return;
    probe().then(function (value) {
      if (value && value.phase && value.phase !== 'unlocked') { settled = false; unlockFlow(); }
    }).catch(function () {});
  }, 4000);
})();`
}
