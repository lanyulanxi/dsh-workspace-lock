/** Server-rendered copy for the lock page. The in-app settings page uses the
 * Client locale service instead; these strings never reach the SPA. */

const ZH = {
  lang: 'zh-CN',
  docTitleLocked: '工作区已锁定',
  docTitleSetup: '设置工作区密码',
  lockedTitle: '工作区已锁定',
  lockedSubtitle: '输入密码后才能查看工作区中的会话内容。',
  setupTitle: '设置工作区密码',
  setupSubtitle: '首次使用工作区锁。设置密码后，每次启动 DeepSeek 都需要输入。',
  labelPassword: '密码',
  labelNewPassword: '新密码',
  labelConfirm: '确认密码',
  actionUnlock: '解锁',
  actionCreate: '设置密码并继续',
  forgotSummary: '忘记密码？',
  recoveryTitle: '用恢复码重置',
  recoveryHint: '输入一个恢复码并设置新密码。每个恢复码只能使用一次。',
  labelRecoveryCode: '恢复码',
  actionReset: '重置并解锁',
  errShort: '密码至少需要 8 个字符。',
  errMismatch: '两次输入的密码不一致。',
  errBadPassword: '密码不正确。',
  errBadRecovery: '恢复码无效或已被使用。',
  errBlocked: '尝试次数过多，请稍后再试。',
  errAlreadySetup: '密码已经设置过了。',
  errNotSetup: '尚未设置密码。',
  errLocked: '工作区当前处于锁定状态。',
  errSettings: '自动锁定时间必须在 0 到 240 分钟之间。',
  codesTitleSetup: '请保存恢复码',
  codesTitleNew: '新的恢复码',
  codesNoteSetup: '忘记密码时，每个恢复码可以重置一次。它们只显示这一次，请立即保存到安全的地方。',
  codesNoteNew: '旧的恢复码已全部失效。请立即保存这些新恢复码，它们只显示这一次。',
  actionContinue: '我已保存，继续',
  overlayLoading: '正在检查锁定状态…',
  overlayRetry: '重试',
  overlayCopy: '复制全部',
  overlayCopied: '已复制到剪贴板',
  overlayCopyFailed: '复制失败，请手动选中文本复制。',
  failClosed: '工作区已锁定，但锁定页渲染失败。请重启 DeepSeek 或检查插件日志。',
}

const EN = {
  lang: 'en',
  docTitleLocked: 'Workspace locked',
  docTitleSetup: 'Set a workspace password',
  lockedTitle: 'Workspace locked',
  lockedSubtitle: 'Enter your password to see the sessions in this workspace.',
  setupTitle: 'Set a workspace password',
  setupSubtitle: 'This is the first run of the workspace lock. After you set a password, DeepSeek asks for it every time it starts.',
  labelPassword: 'Password',
  labelNewPassword: 'New password',
  labelConfirm: 'Confirm password',
  actionUnlock: 'Unlock',
  actionCreate: 'Set password and continue',
  forgotSummary: 'Forgot your password?',
  recoveryTitle: 'Reset with a recovery code',
  recoveryHint: 'Enter one recovery code and choose a new password. Each code works once.',
  labelRecoveryCode: 'Recovery code',
  actionReset: 'Reset and unlock',
  errShort: 'The password must be at least 8 characters.',
  errMismatch: 'The two passwords do not match.',
  errBadPassword: 'That password is not correct.',
  errBadRecovery: 'That recovery code is invalid or already used.',
  errBlocked: 'Too many attempts. Try again later.',
  errAlreadySetup: 'A password is already set.',
  errNotSetup: 'No password is set yet.',
  errLocked: 'The workspace is currently locked.',
  errSettings: 'Auto-lock must be between 0 and 240 minutes.',
  codesTitleSetup: 'Save your recovery codes',
  codesTitleNew: 'New recovery codes',
  codesNoteSetup: 'Each code resets the password once if you forget it. They are shown only now, so store them somewhere safe.',
  codesNoteNew: 'All older recovery codes are now invalid. Save these new codes now; they are shown only this once.',
  actionContinue: 'Saved, continue',
  overlayLoading: 'Checking lock state…',
  overlayRetry: 'Retry',
  overlayCopy: 'Copy all',
  overlayCopied: 'Copied to clipboard',
  overlayCopyFailed: 'Copy failed; select the text and copy it manually.',
  failClosed: 'The workspace is locked, but the lock page failed to render. Restart DeepSeek or check the plugin log.',
}

/**
 * Resolve the configured language to one of the two dictionaries.
 * @param {unknown} value - `auto`, `zh`, `zh-CN`, `en`, ...
 * @returns {'zh'|'en'}
 */
export function resolveLang(value) {
  const text = String(value ?? 'auto').toLowerCase()
  if (text.startsWith('zh')) return 'zh'
  if (text.startsWith('en')) return 'en'
  const env = `${process.env.LC_ALL ?? ''} ${process.env.LC_MESSAGES ?? ''} ${process.env.LANG ?? ''}`.toLowerCase()
  if (env.includes('zh')) return 'zh'
  if (env.includes('en')) return 'en'
  return 'zh'
}

/**
 * @param {'zh'|'en'} lang
 * @returns {typeof ZH}
 */
export function stringsFor(lang) {
  return lang === 'en' ? EN : ZH
}
