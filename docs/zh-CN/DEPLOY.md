# Dockge 升级与回滚

仅在发布工作流成功且已取得镜像 digest 后执行。这里的步骤不会自动操作家庭服务器。

1. 从应用显示的版本和容器镜像标签确认当前上游版本、镜像 ID 及可拉取的旧 digest。`latest` 和短镜像 ID 都不足以确认版本。对照上游发行说明检查迁移、依赖和环境变量。若生产版本更新，先停止升级并重新选基线。
2. 停止 Norish 写入，保留数据库服务。用 PostgreSQL 17 的 `pg_dump -Fc` 备份应用数据库，在隔离环境中验证还原。同步备份 uploads、Compose、.env、主密钥文件和必要的持久卷。妥善保管，不上传仓库。确认可用磁盘足够放下新旧镜像与备份。
3. 在 GitHub 个人主页的 **Packages → norish-zh → Package settings → Danger Zone → Change visibility** 查看包的可见性。如需匿名拉取，先确认构建内容可公开，再选择 **Public** 并按提示确认。用未登录的 Docker 客户端测试拉取。
4. 将下列占位符换成成功运行摘要中的完整 digest。仅修改 Dockge 栈引用的 `NORISH_IMAGE`，重新拉取并只重建应用服务。

```sh
docker pull ghcr.io/undefined777/norish-zh@sha256:<64位摘要>
```

```dotenv
NORISH_IMAGE=ghcr.io/undefined777/norish-zh@sha256:<64位摘要>
```

保留原有 13000 到 3000 的端口映射、/app/uploads、PostgreSQL、Valkey、Obscura、认证、主密钥及其他环境变量。不要将测试 Compose、测试密钥或测试卷用于生产。检查 `/api/v1/health/live` 和 `/api/v1/health/ready`，再验证登录、语言切换、菜谱和图片。

## 回滚

如果数据库没有不兼容的变动，恢复原镜像 digest 并重建应用。若存在不可逆迁移或无法确认兼容性，先停止应用并保留当前故障现场，使用升级前备份在独立库和卷还原数据、uploads 及匹配的密钥配置，验证旧版后再切回。恢复备份会丢失备份之后的更改。不要直接让旧程序连接未知版本的数据库。
