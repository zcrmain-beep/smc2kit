# 版本记录

每次改动都留一条，不覆盖历史。tag 与版本号对应，可回退到任一版本。

## v1.0.2 · 2026-12-03

文档：使用说明开头标注当前版本号与 GitHub 地址，方便使用者对照 `CHANGELOG` 判断自己手上是不是旧版。无功能变更。

## v1.0.1 · 2026-12-03

修复（由同事移植到 own 工程时发现）：

- **newpou 漏建 `DebugProgramSetting` 的 xml**。模板子树里带了这个子实体并换了新 id，但只为 `Variables` / `PouBody` / `PouBodySourceHolder` 生成了 xml，oem 里留下一个指向不存在文件的子实体。现在四个都建。
- **`vars --pou GLOBAL` 无条件加 `NTP=PublicationOnly`**。这个标记表示"发布到上位机"，工程里只有 `EQ_*` 接口变量才带，普通变量（`P1`、`AlwaysTrue`、IO 变量）都没有。改为默认不加，`--ntp` 显式指定。
- **字段顺序错**。原来写成 `N=xxx\tG=VAR_GLOBAL\tNTP=...`，工程实际规范是 `N=xxx\tNTP=...\tG=VAR_GLOBAL`。
- **末尾多一个空行 + 文件结尾 `\r\n` 被吃掉**。改为插在组内最后一条变量之后，跳过尾部空串。
- **文档任务名示例不通用**。原文写 `--task PrimaryTask1`，那是特定工程的任务名；换成 `PrimaryTask` / `PeriodicTask10ms` / `PeriodicTask0` 的工程会直接报「未找到任务实体」。改为 `<你的任务名>` 并提示先 parse 查「任务分布」。

已知限制（未改，属有意设计）：

- 不写 `NextTransferInformation`。这条交给 Sysmac 编译后「更新配置并传送」时补登，工具硬造空 Hash 会引发 `ArgumentNullException`。新建 POU 后需在 Sysmac 里编译一次并做一次全量传送。

## v1.0.0 · 2026-12-01

首个版本。能力：

- `parse` 解包工程，导出 POU 源码 / 变量表 / 任务归属
- `xref` 查变量或 FB 的声明位置、调用点、读写方向
- `snapshot` 对比两个工程版本
- `patch param` 改参数字段
- `patch setting` 改控制器设置（IP 四处同步 / OPC UA / FINS 等）
- `patch io` 改 IO 映射变量名并同步全部引用
- `patch newpou` 新建程序 / 功能块 / 功能空壳，可挂任务
- `patch dtype` 新建 STRUCT / ENUM / UNION
- `patch code` 写 ST 代码体
- `patch vars` 加变量声明
