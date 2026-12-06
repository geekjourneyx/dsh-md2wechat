# Changelog

## 2.0.0-rc.7 - 2026-12-06

- 排版、公众号和生图配置统一交给 md2wechat CLI。缺少密钥时显示对应的配置指引，旧预览需重新生成。
- 上传素材或保存草稿前若密钥验证未通过，修复配置后可以手动重试。提交结果不确定时仍会阻止重复操作。
- 改进排版服务连接失败和草稿功能关闭时的提示，上传、导出和保存草稿前用中文说明操作范围。

## 2.0.0-rc.6 - 2026-11-30

- 修复草稿检查：优先读取 CLI 当前目标状态，显示缺封面等阻碍；结果不完整时不再误报通过。
- 新增 DSH 0.2.2-rc.5 支持，保留此前五个版本；公众号创作功能无需重写。
- 修正自动化验收对新版工具批量调用与确认处理顺序的适配，继续检查权限拒绝、页面交互和重启恢复。
- 补充新版宿主的 Node.js 要求，扩充自动化验证组合；不自动放行未经验证的实验版。

## 2.0.0-rc.5 - 2026-11-01

- 新增 DSH 0.2.1-rc.3 与 0.2.1-rc.5 支持，保留 0.2.0-rc.2、0.2.1-rc.2、0.2.1-rc.4。
- 补充版本兼容表与旧插件升级说明，继续按明确版本验证，不自动放行未来版本。
- 0.2.2-alpha.2 的完整验收尚未通过，不纳入支持范围。

## 2.0.0-rc.4 - 2026-10-29

- 支持 DSH 宿主与网页客户端 0.2.1-rc.4。
- 在润色按钮旁加入「高级排版」，根据文章和当前可用模块提出建议；整篇最多 8 个模块，确认后应用并检查模块格式。
- 修复预览错误提示：区分标题、作者、摘要超限，以及密钥、连接、超时等问题；未知原因不再误导用户修改配置或重新导入文章。
- README 改为中文，补充 CLI 安装、配置文档、IP 白名单与多账号能力边界，许可证更新为 AGPL-3.0。

## 2.0.0-rc.3 - 2026-10-24

- Replace article tabs with a single-page editor: cover/title message card, inline cover choices and paragraph editing.
- Track three-cover batches, preserve partial results, and report background failures without affecting newer requests.
- Keep article history read-only with navigation back to its source conversation; fix clipped scrolling.
- Replace the wide conversation article banner with a compact icon disclosure aligned to the composer; correct suggestion labels.
- Preserve unsaved edits and delivery checks, fix browser icon loading, and reopen intact rc.1/rc.2 articles after upgrading without rewriting originals.
- Browser-verified local installation, real CLI preview, and wide/narrow layouts. Paid generation and live WeChat delivery were not exercised.

## 2.0.0-rc.2 - 2026-10-22

- Run sidebar layout previews directly through the CLI without a model request or redundant approval. Keep approval requirements for agent tools and external delivery.
- Prepare title and image requests through the CLI, send creative work to the current conversation, and return structured results to the article sidebar.
- Add direct article checks with actionable cover and layout guidance; retain results until the article changes. Preserve the body preview when selecting a cover.
- Keep pending suggestions and image results refreshing during longer tasks. Improve missing preview credential guidance and default credential lookup.
- Verified 806 tests and 33 isolated host checks with DSH 0.2.1-rc.2 and CLI 3.8.0, plus a real article layout preview in the browser. Paid image generation and live WeChat delivery were not exercised.

## 2.0.0-rc.1 - 2026-10-21

- Fixed article loading dependencies, direct conversation-text import, title/preview consistency and safe image-byte import. Simplified article controls and collapsed internal suggestion requests in the conversation.

- Fixed `protocol/remote-info` loading on DSH 0.2.0-rc.2 by using the official 0.2.0 generator baseline without hand-written runtime shims. Both DSH 0.2.0-rc.2 and 0.2.1-rc.2 pass the installed HTTP/Remote and simulated-delivery matrix with CLI 3.3.0 and 3.8.0; peers permit only those two host versions. Browser/live-provider acceptance remains separate.
- Replaced the exact CLI 3.3.0 gate with protocol/capability validation and real runtime version provenance; changing the CLI invalidates old preview authority. Added 3.3.0/3.8.0 regression coverage. Earlier source-build users must create/review a new preview after recovery or explicit reimport. Compatible saved revisions can be recovered; revisions using the previous CLI-bound identity require importing the original or preserved article.md as a new source. Source-only revision identities no longer claim an unobserved CLI version, and old artifacts are retained rather than silently migrated.
- Default executable discovery uses the DSH host PATH; explicit absolute paths remain supported without silent fallback. Setup failures explain executable-file selection, process environment and restart requirements without exposing configured values.
- Added a native DSH web workspace opened by one article request, with real CLI layout previews, selectable API themes, mobile-width inspection and previous-preview comparison.
- Added host-agent suggestions with exact before/after review, explicit application or dismissal, undo and immutable revisions; original source files remain unchanged.
- Added validated local/host image candidates, explicit cover selection and conservative paragraph-based body placement. Fallback generation remains separately approved and uploads all generated candidates, not only selected ones.
- Extracted shared operations without removing existing tool schemas, approvals, credential handling or background jobs. Creator actions use the authenticated session workspace and current sandbox policy.
- **Breaking:** moved the strict host/client integration target from DSH 0.1.0-rc.5 to the tested 0.2.0-rc.2 / 0.2.1-rc.2 pair, requiring a new major plugin version. External CLI protocol and capabilities are checked before tool registration. Added portable client/Remote packaging and standalone builds without a sibling host checkout. No automatic host or CLI upgrade is performed.
- Added tag-triggered GitHub Release delivery: validate the tag against the package version and `main` ancestry, run validation/build/pack, and attach the prebuilt `.tgz` and `SHA256SUMS`. Release candidates are marked as prereleases; nothing is published to npm. Version 2.0.0-rc.1 is a prerelease; live-service production acceptance is not claimed.
- Made verified prebuilt Release assets the preferred installation route once available, with source builds as a developer fallback. Documented profile-lock `EPERM` before installation separately from host peer mismatches and CLI activation failures; Node.js 22.19.0 remains supported.
- Added native selected-asset delivery controls for approved uploads, review of the resulting final HTML, exact-byte export and unpublished drafts. Live-service acceptance remains a separate check.
- Ordinary local HTML previews embed verified local image bytes before review and export the same portable bytes without requiring a cover or WeChat credentials.
- Made the current conversation the primary article entry: a persistent article card opens the native right sidebar for preview, layout, titles, images and draft preparation. The separate navigation entry is article history; ordinary users do not enter file paths.
- Persisted bounded article records and trusted session ownership independently from editable workspace data. Restore saved revisions, themes, image choices and undo history without restoring approvals, pending jobs or old review eligibility.
- Added explicit changed-source choices, legacy revision recovery, safe actionable errors and container-responsive layouts. Unknown delivery attempts remain blocked across restart until the user checks the external account.
- Validated 796 tests and 32 isolated host checks on DSH 0.2.1-rc.2 with CLI 3.8.0, plus manual browser checks of the conversation/sidebar flow. The older host/CLI matrix was not rerun for this redesign. Paid providers, live WeChat delivery and the native image-file picker remain outside completed acceptance.

## 1.0.0 - 2026-08-28

- Added a standalone TypeScript DeepSeek Harness plugin for immutable Markdown article revisions, improvement requests, image planning, signed previews, and exact HTML export.
- Added optional, approval-gated creation of unpublished WeChat drafts from the current signed preview and verified uploaded images.
- Added doubly gated fallback image generation for cases where image work is required and the current DSH agent has no other image-generation capability. The operation may use the configured image provider and upload generated images to WeChat material storage.
- Added strict compatibility checks for a separately installed absolute-path md2wechat CLI at exactly version 3.3.0. The plugin package and Release do not include or install the CLI.
- Added workspace-local revision artifacts and external private state for image-plan and draft-operation authority.
- No publish or mass-send command is included. No npm publication is provided.
