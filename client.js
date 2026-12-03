window.__ModuleLoader__.load({
  id: '@local/dsh-workspace-lock',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const NS = 'workspace-lock'

    const ZH = {
      sectionTitle: '安全',
      sectionDesc: '工作区锁：启动 DeepSeek 或自动锁定后，需要输入密码才能查看工作区中的会话。',
      statusLabel: '当前状态',
      statusUnlocked: '已解锁',
      statusLocked: '已锁定',
      autoLock: '自动锁定',
      autoLockHint: '超过该时间没有操作时自动锁定。选“从不”则只在启动时要求密码。',
      never: '从不',
      minuteUnit: '分钟',
      lockNow: '立即锁定',
      changePassword: '修改密码',
      currentPassword: '当前密码',
      newPassword: '新密码',
      confirmPassword: '确认新密码',
      save: '保存',
      saved: '已保存',
      recoveryTitle: '恢复码',
      recoveryHint: '忘记密码时用恢复码重置。恢复码只显示一次；重新生成后旧码全部失效。',
      recoveryPasswordHint: '输入当前密码后生成新的恢复码。',
      regenerate: '生成新的恢复码',
      codesTitle: '请立即保存这些恢复码',
      codesHint: '关闭后无法再次查看。',
      copy: '复制',
      copied: '已复制',
      done: '完成',
      note: '该锁保护界面与本地接口访问，不加密磁盘上的会话记录。忘记密码且恢复码也丢失时，删除 profile 目录下的 workspace-lock/vault.json 并重启即可重置。',
      loadFailed: '读取锁定状态失败',
      errShort: '密码至少需要 8 个字符',
      errMismatch: '两次输入的密码不一致',
      errWrong: '密码不正确',
    }

    const EN = {
      sectionTitle: 'Security',
      sectionDesc: 'Workspace lock: after DeepSeek starts or auto-locks, a password is required to see the sessions in this workspace.',
      statusLabel: 'Status',
      statusUnlocked: 'Unlocked',
      statusLocked: 'Locked',
      autoLock: 'Auto-lock',
      autoLockHint: 'Locks after this much inactivity. Choose Never to ask for the password only at startup.',
      never: 'Never',
      minuteUnit: 'min',
      lockNow: 'Lock now',
      changePassword: 'Change password',
      currentPassword: 'Current password',
      newPassword: 'New password',
      confirmPassword: 'Confirm new password',
      save: 'Save',
      saved: 'Saved',
      recoveryTitle: 'Recovery codes',
      recoveryHint: 'A recovery code resets a forgotten password. Codes are shown once; regenerating invalidates every older code.',
      recoveryPasswordHint: 'Enter the current password to generate new recovery codes.',
      regenerate: 'Generate new recovery codes',
      codesTitle: 'Save these recovery codes now',
      codesHint: 'They cannot be shown again after you close this panel.',
      copy: 'Copy',
      copied: 'Copied',
      done: 'Done',
      note: 'This lock protects the UI and local API access; it does not encrypt session files on disk. If the password and every recovery code are lost, delete workspace-lock/vault.json in the profile directory and restart.',
      loadFailed: 'Could not read the lock state',
      errShort: 'The password must be at least 8 characters',
      errMismatch: 'The two passwords do not match',
      errWrong: 'That password is not correct',
    }

    const CSS = `
.dswl-section{display:grid;gap:16px;padding-bottom:28px;max-width:720px}
.dswl-head h1{font-size:17px;font-weight:600;margin:0 0 4px;color:var(--dsw-alias-label-primary)}
.dswl-head p{margin:0;font-size:13px;line-height:1.6;color:var(--dsw-alias-label-secondary)}
.dswl-card{border:1px solid var(--dsw-alias-border-l1);border-radius:12px;padding:16px 18px;background:var(--dsw-alias-bg-layer-1);display:grid;gap:10px}
.dswl-card h2{font-size:14px;font-weight:600;margin:0;color:var(--dsw-alias-label-primary)}
.dswl-card p{margin:0;font-size:12.5px;line-height:1.6;color:var(--dsw-alias-label-secondary)}
.dswl-row{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.dswl-label{font-size:12px;color:var(--dsw-alias-label-secondary)}
.dswl-input{width:100%;box-sizing:border-box;padding:8px 10px;border:1px solid var(--dsw-alias-border-l2);border-radius:8px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit;font-size:13px}
.dswl-input:focus{outline:2px solid color-mix(in srgb,var(--dsw-alias-brand-primary) 45%,transparent);outline-offset:1px}
.dswl-btn{padding:7px 14px;border:0;border-radius:8px;background:var(--dsw-alias-brand-primary);color:var(--dsw-alias-bg-base);font:inherit;font-size:13px;font-weight:500;cursor:pointer}
.dswl-btn:hover{filter:brightness(1.06)}
.dswl-btn:disabled{opacity:.5;cursor:default;filter:none}
.dswl-btn.ghost{background:transparent;color:var(--dsw-alias-label-primary);border:1px solid var(--dsw-alias-border-l2)}
.dswl-msg{font-size:12.5px;margin:0}
.dswl-msg.error{color:var(--dsw-alias-state-error-primary)}
.dswl-msg.ok{color:var(--dsw-alias-state-success-primary)}
.dswl-codes{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:2px 0 0}
.dswl-codeswrap{display:grid;gap:8px;padding:12px;border-radius:10px;background:var(--dsw-alias-bg-layer-2);border:1px solid var(--dsw-alias-border-l1)}
.dswl-code{padding:6px 8px;border:1px solid var(--dsw-alias-border-l1);border-radius:6px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:12.5px/1.4 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;text-align:center;letter-spacing:.4px}
.dswl-foot{display:flex;align-items:center;gap:8px;width:100%;padding:6px 8px;border:0;border-radius:8px;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12.5px;cursor:pointer;text-align:left}
.dswl-foot:hover{background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary)}
.dswl-foot.icon{justify-content:center;padding:6px}
`

    const baseUrl = () => new URL('./', document.baseURI)

    async function call(path, payload) {
      const url = new URL(`api/lock/${path}`, baseUrl())
      const response = await fetch(url, payload === undefined
        ? { method: 'GET', headers: { accept: 'application/json' }, credentials: 'same-origin' }
        : {
            method: 'POST',
            headers: { 'content-type': 'application/json', accept: 'application/json' },
            credentials: 'same-origin',
            body: JSON.stringify(payload),
          })
      const text = await response.text()
      try {
        return JSON.parse(text)
      } catch {
        throw new Error(`HTTP ${response.status}`)
      }
    }

    function LockIcon() {
      return h('svg', {
        viewBox: '0 0 24 24', width: 16, height: 16, fill: 'none',
        stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round',
        'aria-hidden': true, style: { flex: 'none' },
      },
      h('rect', { x: 4.5, y: 10.5, width: 15, height: 9.5, rx: 2.2 }),
      h('path', { d: 'M8 10.5V7.8a4 4 0 0 1 8 0v2.7' }))
    }

    function SecuritySection() {
      const t = React.useMemo(() => ctx.locale.bind(NS), [])
      const [snap, setSnap] = React.useState(null)
      const [busy, setBusy] = React.useState(false)
      const [msg, setMsg] = React.useState(null)
      const [current, setCurrent] = React.useState('')
      const [next, setNext] = React.useState('')
      const [confirm, setConfirm] = React.useState('')
      const [codes, setCodes] = React.useState(null)
      const [autoLock, setAutoLock] = React.useState(5)

      const refresh = React.useCallback(async () => {
        try {
          const value = await call('state')
          setSnap(value)
          if (Number.isInteger(value.autoLockMinutes)) setAutoLock(value.autoLockMinutes)
        } catch {
          setMsg({ kind: 'error', text: t('loadFailed') })
        }
      }, [])

      React.useEffect(() => { refresh() }, [refresh])

      const act = async (path, payload) => {
        setBusy(true)
        setMsg(null)
        try {
          const result = await call(path, payload)
          if (!result || result.ok !== true) {
            setMsg({ kind: 'error', text: (result && result.message) || t('loadFailed') })
            return null
          }
          return result
        } catch (error) {
          setMsg({ kind: 'error', text: String((error && error.message) || error) })
          return null
        } finally {
          setBusy(false)
        }
      }

      const onAutoLock = async (value) => {
        setAutoLock(value)
        const result = await act('settings', { autoLockMinutes: value })
        if (result) {
          setMsg({ kind: 'ok', text: t('saved') })
          refresh()
        }
      }

      const onSavePassword = async () => {
        if (next.length < 8) return setMsg({ kind: 'error', text: t('errShort') })
        if (next !== confirm) return setMsg({ kind: 'error', text: t('errMismatch') })
        const result = await act('password', { current, next })
        if (result) {
          setCurrent('')
          setNext('')
          setConfirm('')
          setMsg({ kind: 'ok', text: t('saved') })
        }
      }

      const onRegenerate = async () => {
        const result = await act('recovery-codes', { password: current })
        if (result && Array.isArray(result.codes)) setCodes(result.codes)
      }

      const onLock = async () => {
        await act('lock', {})
        location.reload()
      }

      const copyCodes = async () => {
        try {
          await navigator.clipboard.writeText(codes.join('\n'))
          setMsg({ kind: 'ok', text: t('copied') })
        } catch {
          setMsg({ kind: 'error', text: t('copy') })
        }
      }

      const field = (label, value, onChange, autoComplete) => h('label', { style: { display: 'grid', gap: 4 }, key: label },
        h('span', { className: 'dswl-label' }, label),
        h('input', {
          className: 'dswl-input',
          type: 'password',
          value,
          autoComplete: autoComplete || 'off',
          onChange: event => onChange(event.target.value),
        }))

      const status = snap ? (snap.phase === 'unlocked' ? t('statusUnlocked') : t('statusLocked')) : '…'
      const options = [0, 1, 5, 15, 30, 60]

      return h('section', { className: 'dswl-section' },
        h('style', null, CSS),
        h('header', { className: 'dswl-head' },
          h('h1', null, t('sectionTitle')),
          h('p', null, t('sectionDesc'))),
        msg ? h('p', { className: `dswl-msg ${msg.kind === 'error' ? 'error' : 'ok'}` }, msg.text) : null,

        h('div', { className: 'dswl-card' },
          h('h2', null, t('statusLabel')),
          h('div', { className: 'dswl-row' },
            h('span', { className: 'dswl-label' }, status),
            h('span', { style: { flex: 1 } }),
            h('button', { className: 'dswl-btn', type: 'button', disabled: busy, onClick: onLock }, t('lockNow'))),
          h('p', null, t('note'))),

        h('div', { className: 'dswl-card' },
          h('h2', null, t('autoLock')),
          h('p', null, t('autoLockHint')),
          h('select', {
            className: 'dswl-input',
            value: autoLock,
            disabled: busy,
            onChange: event => onAutoLock(Number(event.target.value)),
          }, options.map(option => h('option', { key: option, value: option },
            option === 0 ? t('never') : `${option} ${t('minuteUnit')}`)))),

        h('div', { className: 'dswl-card' },
          h('h2', null, t('changePassword')),
          field(t('currentPassword'), current, setCurrent, 'current-password'),
          field(t('newPassword'), next, setNext, 'new-password'),
          field(t('confirmPassword'), confirm, setConfirm, 'new-password'),
          h('div', { className: 'dswl-row' },
            h('button', { className: 'dswl-btn', type: 'button', disabled: busy, onClick: onSavePassword }, t('save')))),

        h('div', { className: 'dswl-card' },
          h('h2', null, t('recoveryTitle')),
          h('p', null, t('recoveryHint')),
          h('p', null, t('recoveryPasswordHint')),
          field(t('currentPassword'), current, setCurrent, 'current-password'),
          h('div', { className: 'dswl-row' },
            h('button', { className: 'dswl-btn ghost', type: 'button', disabled: busy, onClick: onRegenerate }, t('regenerate'))),
          codes ? h('div', { className: 'dswl-codeswrap', style: { background: 'var(--dsw-alias-bg-layer-2, var(--dsw-alias-bg-layer-2))' } },
            h('p', { className: 'dswl-label' }, t('codesTitle')),
            h('p', null, t('codesHint')),
            h('div', { className: 'dswl-codes' }, codes.map(code => h('code', { key: code, className: 'dswl-code' }, code))),
            h('div', { className: 'dswl-row' },
              h('button', { className: 'dswl-btn ghost', type: 'button', onClick: copyCodes }, t('copy')),
              h('button', { className: 'dswl-btn', type: 'button', onClick: () => setCodes(null) }, t('done')))) : null))
    }

    function FooterAction(props) {
      const t = React.useMemo(() => ctx.locale.bind(NS), [])
      const onLock = async () => {
        try {
          await call('lock', {})
        } finally {
          location.reload()
        }
      }
      return h('button', {
        type: 'button',
        title: t('lockNow'),
        'aria-label': t('lockNow'),
        onClick: onLock,
        className: `dswl-foot${props.wide ? '' : ' icon'}`,
      }, h(LockIcon), props.wide ? h('span', null, t('lockNow')) : null)
    }

    let ctx = null

    return {
      inject: ['slots', 'locale'],
      apply(context) {
        ctx = context
        ctx.effect(() => ctx.locale.register(NS, 'zh', ZH), 'workspace-lock: zh')
        ctx.effect(() => ctx.locale.register(NS, 'en', EN), 'workspace-lock: en')
        ctx.slots.inject('settings.section', () => ctx.slots.register({
          name: 'settings.section',
          id: 'workspace-lock',
          order: 30,
          label: () => ctx.locale.bind(NS)('sectionTitle'),
        }, SecuritySection))
        ctx.slots.inject('sidebar.footer.action', () => ctx.slots.register({
          name: 'sidebar.footer.action',
          id: 'workspace-lock',
          order: 20,
          label: () => ctx.locale.bind(NS)('lockNow'),
        }, FooterAction))

        ctx.effect(() => {
          let lastInput = Date.now()
          const mark = () => { lastInput = Date.now() }
          const events = ['pointerdown', 'keydown', 'wheel', 'touchstart']
          for (const name of events) window.addEventListener(name, mark, { capture: true, passive: true })
          const timer = setInterval(() => {
            // Presence signal for idle locking: only a visible window with
            // recent input counts as "someone is here".
            if (document.visibilityState !== 'visible') return
            if (Date.now() - lastInput >= 90_000) return
            call('heartbeat', {}).catch(() => {})
          }, 30_000)
          return () => {
            clearInterval(timer)
            for (const name of events) window.removeEventListener(name, mark, { capture: true })
          }
        }, 'workspace-lock: activity heartbeat')
      },
    }
  },
})
