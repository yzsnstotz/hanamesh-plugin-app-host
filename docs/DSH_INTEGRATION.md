## 0.6.2 compatibility candidate (2026-10-15)

Public host peers use the ranges recorded in `package.json`; development package versions remain exact. The installed
official Desktop rc.2 public API and alpha.2 tag were compared; details and remaining product gates are in
`DSH_COMPATIBILITY.md`. Older exact-target descriptions below are historical inputs, not current host restrictions.

The rc.2 manager cannot save an exact version through its public `installBundle` options. For the verified packaged
macOS layout, AppHost invokes the installation's executable `runtime/cli/bin/dsh` directly with ordinary
`plugin --profile desktop add --save-exact ...` arguments. The launcher owns its Electron boot details and its bundled
pnpm selection; AppHost neither extracts ASAR nor writes a replacement launcher. The inferred `DSH_HOME` selects the
same proven `profiles/desktop`; only HOME, that DSH_HOME, LANG and the launcher/system PATH enter the child environment.
The result remains `restart-required`. A verified alpha.2-or-later compatible manager retains live installation.
Missing/unproven manager capability plus missing CLI produces `ready:false` and readable `need` before mutation.

## 0.6.1 (2026-10-15)

Review fixes. The install-target probe on the handoff listener answers only origins in `library.handoff.allowedOrigins`
(others: 403, no CORS grant, no body content); requests without an Origin are still answered. New setting
`library.handoff.pollMs` (default 1500). Removed hidden caps (port count, origin count, ttl range, preflight max-age,
plutil timeout); the remaining fixed rules are served as `rules` by `/hanamesh/library/handoff-settings` and listed on
the settings page. Expiry codes: `HANDOFF_NOT_PICKED_UP` (window never fetched it / fetched but no outcome) and
`HANDOFF_EXPIRED` (shown or confirmed, no answer); the client reports `failed` with `error.code` when the confirmation
cannot open (`HANDOFF_OPEN_FAILED`, `cause`). Live install results carry `restartBaseline`. `@hanamesh/brand` and legacy `hanamesh-brand` are protected.

## 0.6.0 (2026-10-15)

Website handoff listener (library/handoff.js), plugin installs through the host's public `pluginManager` (applied without restart), real `client` identity from the containing app bundle id, and readable `need` when the library cannot install. See C-MARKET 2026-10-15 addition.

## Current D-230 candidate (0.5.9)

The current target is the fixed upstream d743267388641bc76f17c45ce8b4c231aed1d32c and official DSH 0.2.1-alpha.2, with unchanged exact host peers. Older target/version notes below are historical. Normal plugin installation consumes this package root via profile/cordis.patch.yml; upstream client discovery then loads the ./client browser condition. The separately produced 0.5.9-verification.0 client factory calls apply(ctx,{verification:true}); production calls apply(ctx) and defaults off. Both use the existing market/sidebar overlay and 11 editable contract calls, with normal installation confirmation. Config has no verification switch.

For isolated Desktop validation, supply an owned absolute DSH_HOME before activation. AppHost proves the actual host argv/profile link and primary-runtime Node before deriving paths; it does not require a hand-written global overlay or infer a candidate app from an npm bin. Exact mode inputs and artifact hashes are supplied in this card run directory. Native startup remains subject to the independently approved Desktop logging/write-isolation route. Failed activation now removes earlier routes/listeners/domains before rejecting; successful unload retains normal owned-process termination semantics.

# DSH 集成

> **NPM-APPHOST-01（2026-10-05，当前候选）：** 目标为官方 `@deepseek-ai/dsh@0.2.0-rc.2`；本地 tarball 在隔离官方 profile 的 `dsh.profile.bundles` 中落座，`--dump-config` 可见 `hanamesh-app-host`。以下 rc.11 及更早说明保留为历史，不作为本候选的公开 npm 门。owner D-2026-10-05-02 已确认内联 `lib-provision` 为自有且可分发；独立许可分区见根 `LICENSE`，PUBLIC_NPM 由 PM 执行。浏览器可见性证据以 BlueMap 当前卡 REPORT 为准。

> **2026-09-19（rc.11）：** 本包现在声明 DSH bundle。对独立 profile 执行 `dsh plugin --profile <name> add <本包.tgz>` 即会通过 `profile/cordis.patch.yml` 激活包根 `@hanamesh/dsh-app-host`，不要再手写 insert。包根保留核心 API，并以懒加载方式落座 Host；固定版本 `dsh-client-modules` 只有在 loader entry 是包根时才会发现 `./client`。HanaMesh 套件已内含本包；套件用户不要单独安装。若此前装过单包，先 `plugin remove @hanamesh/dsh-app-host` 再安装套件，避免重复 `hanamesh-app-host` loader id。桌面 Electron 壳必须在 config 提供独立可执行 `nodeBinary`。
>
> 应用库浏览可只配置 `library.fixture` 或 `library.sources`；`sources` 未配置时默认 HanaMesh 目录源（rc.26）。安装/卸载需要绝对 `library.profileDir`、`library.profileName`、`library.dshBin` 与 `nodeBinary`——桌面壳 overlay 显式给出；纯 DSH CLI profile 下 rc.26 从本包自身真实安装位置、启动本进程的 `@deepseek-ai/dsh/lib/bin.js` 和（非 Electron 的）`process.execPath` 推断，显式配置优先。钉版本宿主没有公开 profile-directory 服务，因此仍不从 cwd、PATH 或个人 `~/.dsh` 猜。目录源与安装契约见 `LIBRARY.md`，推断规则见 `CONTRACT.md`「应用库配置」。

> **2026-09-12（rc.3）：** 干净安装锁文件和占用 Stop 的 HTTP 409 已修复；五个动作的重新验收证据见 `acceptance/wave01-resolution-report.md`。rc.2 的回收证据保留在下方，不能作为 rc.3 的包摘要。

> **2026-09-12（rc.2）：DSH 侧已实现并在真实 profile 加载。** 入口 `@hanamesh/dsh-app-host/dsh`（`src/dsh.js`）绑定固定版本 DSH 0.1.5-alpha.1 **声明过的**公开 API：`ctx.storageDomain.open()`（single 布局，整个快照是一个 global，`global.set` 即一次整体发布）、`ctx.webServer.register()`（八条 exact 路由）、`ctx.connection.requestRejection()`（与 `/api` 通道相同的 Host/Origin 栅栏 + 浏览器 cookie；主体为本 profile 唯一的本地浏览器会话 `dsh-browser`）、`ctx.provide/ctx.effect`。`inject` 声明三项服务，缺 `connection` 时插件不激活、不会有公开路由。profile 接法：
>
> ```yaml
> - insert:
>     - id: hanamesh-app-host
>       name: '@hanamesh/dsh-app-host/dsh'
>       config: { dataRoot: /abs/path, applications: [ …AppDefinition… ] }
> ```
>
> 证据：`docs/acceptance/recovery-20260912/h01-real-profile.log`、`dsh-real-cordis.tap`。下文是 rc.1 交付方写下的当时缺口，作为历史保留。

## rc.1 时的缺口（历史）

**当时不支持直接把本候选当成已加载的 DSH 插件。** `apply()` 有意抛出 DSH_BINDING_REQUIRED。`createDshPlugin()` 接受的 bridge 是本仓定义的集成端口，不是已验证的官方 API 名称；不能填几个假函数就把 H01/H11 标 PASS。

## 已知目标与实际证据

输入文档锁定 DSH `0.1.5-alpha.1`、Node `24.13.1`、pnpm `10.33.0`、desktop `v0.1.0`、Tauri `2.11.5`、macOS arm64 / web profile。当前只有 Linux Node22.16.0，未安装真实 DSH。npm registry 网络解析失败；所需私有原型仓通过连接器读取返回404。

因此以下结论没有成立：原型代码提取完成、原许可证继承、Cordis 服务加载成功、DSH domain 持久化成功、DSH session 写后自读成功、Tauri iframe兼容、macOS进程组/端口检查通过、workspace依赖已满足。

## 接续开发只做这几步

1. **取得指定原型。** `yzsnstotz/hanamesh` 的 `research/dsh-greenfield-2026-09-09/workspace/packages/hanamesh-app-host/`。记录实际 commit、许可证、package exports、描述符与路由契约；与本候选比对，尽量把已验证核心回归合入原型提取版，而不是机械替换未核对的接口。
2. **读取固定版本公开扩展点。** 在独立 profile 查清 `ctx.provide`、`ctx.webServer.register`、卸载 hook、认证/授权上下文，以及官方 storage-domain 的 single 布局完整镜像发布 API。不要修改 DSH 内核，不调用猜测名称的接口，不写未知 Session.append 事件。
3. **实现一个小的真实 bridge。** `storage(ctx)` 返回 `{layout:'single',domain:'hanamesh-app-host',readSnapshot,publishSnapshot,acquireExclusive,releaseExclusive}`；publishSnapshot 必须一次提交整个镜像。`mountAuthenticatedRoutes`、`provide` 返回真实注销函数；`onDispose` await 本模块 dispose；authenticate/authorize 连接宿主既有身份系统。bridge版本判断必须来自实际运行宿主，不是配置字符串自证。
4. **最小 profile 真实加载验证。** 安装固定 tarball、实际读取 `ctx.hanameshApps`、注册受控应用并调用 Open/Close；移除研究目录仍能启动。随后通过 DSH 自己的 session API 建立/读取合法 session，执行租约写入，再通过 DSH 自己读取原 session；保存实际输入输出，完成 H01/H11。
5. **复跑强杀和浏览器验收。** 在真实 single domain 发布边界运行 X02/X03；Mac上验证应用监听端口确属已启动进程组。允许正常回环访问的合法测试环境复跑浏览器H10/H13/H14，不绕过任何管理员控制。MOD-05 上游应用行为由对应适配包验收，不挤进 app-host 伪造通过。
6. **核对版本与依赖门。** 修改与原型的差异按版本说明，发布新锁定产物和摘要。只有完整门通过才可标 DELIVERED；ACCEPTED 仍由用户操作。不要直接把本 rc 改成正式0.1.0并解锁 workspace。

peer 范围保留输入要求：`@deepseek-ai/cordis ^4.0.2` 与 `@deepseek-ai/schemastery ^3.18.2`。目前标 optional 仅为了核心独立安装不从网络拉未验证组件；不表示 DSH 集成可以不用它们。

运行 `npm run preflight:dsh` 会输出当前缺失项并以代码2退出，这个预检是阻塞说明，不是安装器，也不是自动联网修复。


## Plugin-local installation environment

In Settings → 安装环境, save the named source/version/storage settings if desired, then click 准备安装环境. Review the platform, exact version, URL, archive/extracted sizes, disk budget and license. Only 确认下载并准备 begins acquisition. Progress exposes download, SHA verification, extraction, independent Node check and promotion; 取消准备 aborts that one operation. Refresh failure is visible and does not silently retry. Successful preparation automatically rebinds later plugin operations; no DSH restart or manually entered path is needed. Existing configured Node is kept as an explicit advanced external mode.

New runtime acquisition is executed by the already-running plugin host using public lib-provision APIs; it does not require the missing standalone Node to bootstrap, and does not use Electron as a guardian. All native evidence must use an unchanged official rc2 app plus isolated HOME/DSH_HOME/user-data-dir. Source/component tests and signed assets alone do not establish real-host or x64 native acceptance.

## Building and verifying the integration

Use Node.js 24.13.1 and pnpm 10.33.0 with isolated HOME and DSH_HOME.
Keep Git operations inside the repository's credential guard.

```sh
node scripts/safe-git.mjs pnpm install --frozen-lockfile
pnpm run check:toolchain
pnpm run build
pnpm test
pnpm run test:contract
pnpm run test:mutation
pnpm run test:types
pnpm run check:consistency
pnpm run preflight
```

Use `pnpm run preflight:dsh <host-project>` to inspect host dependencies.
The separate `test:native-driver` script needs `AH_DSH_UPSTREAM` pointing to
a built upstream checkout. Use `pnpm pack --pack-destination <output-directory>`
and `pnpm run verify:pack <path-to-tarball>` for the clean-consumer check.

Use the package root for the host service, `./client` for view operations,
`./client-ui` for DSH panels and `./dsh` for the explicit adapter.
See [CONTRACT.md](CONTRACT.md) for ownership and recovery,
[INSTALL_TARGET.md](INSTALL_TARGET.md) for catalog handoff and
[SECURITY.md](SECURITY.md) for process and gateway boundaries.

Both release scripts use the same target list in `release/installation-targets.json`.
The mandatory platform check follows required and optional dependency paths
across the declared targets. Inspect the frozen lock, package integrity and
installer version when investigating a failure. A passing check on the
developer machine alone cannot establish coverage of the target matrix.

## Release candidate 0.6.32

本次开发候选为 `0.6.32`，合并 Antigravity 目录兼容修复。目录可以展示该渠道的安装信息，仍不授予 DSH 一键安装权限。发布前须按合批提交复审并核验产品包。

开发依赖 `@hanamesh/release-platform-gate` **0.1.13** 来自 `hanamesh-docs/tools/release-platform-gate` 的 main 提交 `620820e73f958fb14a9fd86e2036319be842560b`。归档 SHA256 为 `42f9cbb8bc22e21f030430a4733fbecb2ef5b7ae2e50aa71a15ae44974585937`，文件摘要见 `vendor/release-platform-gate.json`。本工具不进入运行时。文档仓 [TLG13 独审记录](https://github.com/yzsnstotz/hanamesh-docs/blob/80dc879eec9b9b0c01d84f1bd711103bddc65b7c/prd/2026-12-15-TLG13独审.md)（`80dc879eec9b9b0c01d84f1bd711103bddc65b7c:prd/2026-12-15-TLG13独审.md`）确认上述源码增量及工具包 **PASS**。记录已通过 [PR #32](https://github.com/yzsnstotz/hanamesh-docs/pull/32) 合入。该结论不覆盖本仓产品包。

`npm run release:publish` 会在本次调用内重新打包、检查并复核 SHA，再以 `--tag next` 发布该归档。用户级配置由 `--userconfig ~/.config/hanamesh/npmrc-publish` 指定，项目、全局和环境配置仍按 npm 规则生效。满 24 小时后，编排的独立任务仅在版本仍挂 `next`、为稳定版且比已有可比较的 `latest` 更新等条件满足时才提升到 `latest`。

`DSH_PNPM_PLATFORM_CLOSURE` 是不可关闭的正确性不变量（disableable:false）。历史 DSH bundled pnpm 11.7.0 位于 pnpm#12297 风险系列，修复收录于 pnpm 11.23.0。原始 HanaMesh 挂起进程首错仍未找回，不能宣称历史身份/归因已闭合。合法 optional 平台字段和完整强 SRI 也不能独自证明安装器会退出。
