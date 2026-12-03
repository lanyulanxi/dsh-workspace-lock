# 工作区锁 · dsh-workspace-lock

[English](README.en.md) | 中文

[![check](https://github.com/lanyulanxi/dsh-workspace-lock/actions/workflows/check.yml/badge.svg)](https://github.com/lanyulanxi/dsh-workspace-lock/actions/workflows/check.yml)

给 DeepSeek Harness 的工作区加一道密码锁：**打开工作区前必须输入密码**，锁定期间界面被不透明遮罩覆盖，看不到会话内容。支持修改密码、一次性恢复码重置、自动锁定与立即锁定。

> 适用于 DeepSeek Harness `0.2.2-rc.5`（桌面版与网页版），在 Windows 上开发与验证。

## 特性

- **启动即锁定**：每次启动 DeepSeek 后第一次打开工作区需要密码。
- **挂载前上锁**：锁屏通过宿主的结构化 index 注入下发，在界面渲染**之前**就存在，不会先闪出会话再被盖住。
- **双重门禁**：网页版锁定期间浏览器页面发起的 `/api` 请求统一返回 `423`；桌面版依赖遮罩隐藏 `#root`（原因见「工作原理」）。
- **自动锁定**：默认 5 分钟无操作后自动锁定，可选 1 / 5 / 15 / 30 / 60 分钟或从不。
- **恢复码**：首次设置密码时生成 10 个一次性恢复码，可一键复制；随时可重新生成（旧码全部失效）。
- **修改密码 / 立即锁定**：「设置 → 安全」页，以及侧栏底部的锁按钮。
- **零依赖**：Host 端只使用 Node 内置模块，Client 端只依赖运行时提供的 React。

## 安装

需要 DeepSeek Harness `>= 0.2.2-rc.5`。

1. 把本仓库放到任意本地目录，例如 `D:\deepseek\dsh-workspace-lock`。
2. 安装为本地插件，二选一：
   - **界面**：设置 → 插件 → 添加插件 → 选择该目录；
   - **命令行/代理**：`plugin_manager install_bundle`，target 为该目录的绝对路径。
3. **完全退出并重启 DeepSeek**。锁屏脚本在宿主启动时注入，仅刷新页面不会生效。
4. 首次打开会显示「设置工作区密码」：输入至少 8 位密码 → 复制并保存 10 个恢复码 → 进入工作区。

安装后插件行名称为 `@local/dsh-workspace-lock`。包名中的 scope 只是本地标识，可按需修改，但已安装的插件需要重新安装才会生效。

## 使用

| 操作 | 位置 |
|---|---|
| 解锁 | 启动后第一个界面，输入密码 |
| 忘记密码 | 锁定页「忘记密码？」→ 输入恢复码 + 新密码 |
| 修改密码 | 设置 → 安全 → 修改密码 |
| 重新生成恢复码 | 设置 → 安全 → 生成新的恢复码（需当前密码） |
| 自动锁定时长 | 设置 → 安全 → 自动锁定 |
| 立即锁定 | 侧栏底部锁按钮，或设置 → 安全 → 立即锁定 |

### 忘记密码且恢复码丢失

删除该 profile 目录下的 `workspace-lock/vault.json` 并重启 DeepSeek：

```
C:\Users\<你>\.dsh\profiles\desktop\workspace-lock\vault.json
```

只清除密码、恢复码与自动锁定设置，不影响会话记录、账号登录与其他插件。

## 安全模型

这是一把**本地锁**，不是磁盘加密。请按真实收益评估：

| 场景 | 是否防住 |
|---|---|
| 同事走到工位，看到已登录的窗口 | ✅ 只有锁屏 |
| 同一台电脑、未登录 DSH 的浏览器 | ✅ DSH 自身 Cookie + 密码 |
| 网页版锁定期间直接调用 `/api` | ✅ 返回 423 |
| 桌面版锁定期间页面的 API 请求 | ⚠️ 页面请求由桌面壳转发并剥离浏览器请求头，接口层无法区分，主要依靠遮罩 |
| 本机进程读取 `vault.json` 或会话 JSONL | ❌ 均为明文，需 BitLocker / 独立系统账户 |
| 本机用户删除 `vault.json` / 停用插件 / 改 patch | ❌ 等同于重置 |

密码使用 scrypt（N=32768, r=8, p=1）加盐哈希保存，恢复码同样以哈希保存，配置文件不含明文。连续失败会触发退避（5 次 30 秒，10 次 5 分钟）。

## 工作原理

宿主通过 `webserver/index-inject` 下发三行注入：样式、锁屏容器、内联脚本。

- **网页版**：`renderIndex` 把这三行渲染进 HTML，脚本在解析阶段执行，先隐藏 `#root`，再请求 `api/lock/state` 决定是否显示锁屏。
- **桌面版**：窗口加载的是本地 `dsh-app://app/`，不走 Web 服务器；渲染进程在应用挂载前应用注入行，因此同一份脚本同样生效。

锁屏脚本只依赖 `/api/lock/*`（解锁、恢复、设置），这些路径在门禁白名单内。

若锁定接口返回 `404`（插件被停用或尚未加载），脚本会自动放行，避免锁屏把界面卡死。

## 配置

`cordis.patch.yml` 的插件行配置：

```yaml
- insert:
    - id: workspace-lock
      name: '@local/dsh-workspace-lock'
      config:
        autoLockMinutes: 5      # 默认自动锁定分钟数，锁屏后可在界面修改
        language: auto          # auto | zh | en
```

## 卸载与应急关闭

- 界面：设置 → 插件 → 停用「工作区锁」。
- 配置：在 profile 的 `cordis.patch.yml` 末尾加入

  ```yaml
  - id: workspace-lock
    name: '@local/dsh-workspace-lock'
    disabled: true
  ```

  然后重启 DeepSeek。

## 已知限制

- 桌面版的应用仍会在遮罩后完成启动，会话数据可能已在内存中。
- 不加密磁盘上的会话记录（JSONL）。
- 锁定不影响后台 Agent、定时任务与子代理，它们继续运行。
- 锁屏脚本在启动时注入，修改锁屏界面需要重启宿主才会生效。

## 开发

```
index.js            Host 插件：状态机、门禁、锁屏注入、HTTP 路由
lib/vault.js        scrypt 哈希与恢复码
lib/overlay.js      锁屏注入行（样式 / 容器 / 脚本）
lib/i18n.js         锁屏文案（zh / en）
client.js           Client 插件：设置页与侧栏锁按钮
locale/*.json       Plugin Manager 展示信息
docs/DETAIL.md      插件详情页
test/smoke.test.mjs 冒烟测试
```

本地校验：

```bash
node --check index.js
node --test test/
```

## 许可证

MIT
