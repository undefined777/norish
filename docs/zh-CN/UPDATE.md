# 更新上游基线

[检查上游](https://github.com/undefined777/norish/actions/workflows/zh-upstream-check.yml)读取官方最新 Release，在 Linux 上预演合并并上传报告。工作流进入默认分支后，每周检查一次。不会推送、合并或发布。

1. 下载 `zh-upstream.json`，查看 added、removed 和 changed。重命名会表现为一删一增。placeholdersChanged 是变量或格式变化提示，所有英文变更仍需结合上下文核对。查看 `merge-report.txt` 中的冲突路径。
2. 在干净的开发分支拉取确认过的上游版本，以下示例须改为实际标签。先检查迁移、依赖、授权和上游工作流变化，保持个人 Fork 的发布边界。

```sh
git switch feature/zh-cn
git fetch --no-tags upstream refs/tags/v0.28.0-beta
git rev-parse "FETCH_HEAD^{commit}"
git merge --no-commit --no-ff FETCH_HEAD
git diff --name-only --diff-filter=U
```

3. 解决冲突并按新英文原文维护中文。运行 `pnpm install --frozen-lockfile`、`pnpm --filter @norish/i18n test`、`pnpm --filter @norish/i18n typecheck`、`pnpm --filter @norish/i18n lint`。按修改范围补充测试。确认合并时再把脚本中的 base 和 README 中的版本更新为上一步的提交及标签。若无法合并，用 `git merge --abort` 退回。
4. 只推送到个人 Fork 的开发分支，查看中文检查结果。先构建测试、验证中文页面和升级兼容性，验收通过后才将 home 快进至已测试提交，并使用新的汉化修订号发布。不要向上游发起 PR。
