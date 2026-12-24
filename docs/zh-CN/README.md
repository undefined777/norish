# Norish 简体中文个人维护版

基于 [v0.28.0-beta](https://github.com/norish-recipes/norish/releases/tag/v0.28.0-beta)，提交 `218b597c0dc89d1cd039944344f172860f07ed2a`。保留上游 AGPL-3.0 许可及版权。项目使用 Node 26、pnpm 12、Next.js 和 Expo。Web 与移动端共用 `packages/i18n` 中的静态加载器和语言包。官方商店里的原生应用需要单独升级才能获得新的语言包。

## 使用简体中文

- 新实例首次启动可设 `DEFAULT_LOCALE=zh-CN`。如限制可选语言，将 `zh-CN` 加入 `ENABLED_LOCALES`，例如 `en,zh-CN`。
- 旧实例已有语言配置时，数据库优先。上游启动逻辑会补入新语言，未指定启用名单时默认停用新增项。管理员在 **Settings → Admin → General → Enabled languages** 勾选 **简体中文** 并保存，再按需设置默认语言。
- 在 **Settings → Account → Preferences → Language** 选择 **简体中文**。已登录用户优先使用账号偏好，未登录时可使用 `NEXT_LOCALE` Cookie。语言被停用后回退到实例默认语言，最终回退为英语。
- 管理员自定义的单位和计时词表不会被新默认值覆盖。请先保留原配置，再按需合并 `packages/config/src` 下的两个默认词表。

## 范围

共 2,311 条，通用 285、菜谱 515、购物 183、日历 60、设置 1,130、导航 41、身份验证 97。技术名称、协议、示例地址和纯变量模板按原义保留。默认单位表为 70 种单位提供中文名称，包含克、千克、毫升、升、小勺、大勺、瓣、根、片等。默认计时词表支持小时、钟头、分钟、秒钟和秒。

中文文案不会改变导入内容、营养数据或 AI 输出语言。食材输入优先用“200 克 面粉”这类分隔清晰的写法。斤和两、无空格混排、模糊用量换算、中文步骤关联及中文分词仍需专项验证。搜索使用 PostgreSQL 的 simple 配置，不能保证中文子词命中。不要把斤按磅换算。

## 开发与发布

- `main` 跟踪上游，`feature/zh-cn` 开发及检查，`home` 只接收验收后的提交。不要对上游创建 PR。仅在个人 Fork 使用中文工作流。同步 main 前先确认继承的发布、部署、缓存清理等工作流保持禁用。
- 运行 `pnpm --filter @norish/i18n test` 核对所有语言键、中文实际加载、变量、ICU 和富文本。中文复数只保留有语义的精确分支及 other。
- [中文检查](https://github.com/undefined777/norish/actions/workflows/zh-ci.yml)在开发和稳定分支推送、PR 及手动运行时执行。[镜像构建](https://github.com/undefined777/norish/actions/workflows/zh-build.yml)复用官方 Dockerfile，目标 linux/amd64，使用一次性测试数据。手动入口要求工作流已存在于 GitHub 默认分支。
- 正式发布前先验收应用改动。将 `.github/zh-release` 改为新版本号（如 `0.28.0-beta-zh.1`），推送到 home 时即触发发布。也可在未改该文件时给 home 头提交打版本标签（如 `v0.28.0-beta-zh.1`），或在 home 手动填写不带 v 的版本号。任选一种，手动留空只测试。仅发布任务拥有 packages 写权限。保存运行摘要中的完整 digest，版本号和提交标签不得复用。
- [部署和回滚](DEPLOY.md)
