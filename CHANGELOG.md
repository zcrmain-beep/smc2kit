# 版本记录

每次改动都留一条，不覆盖历史。tag 与版本号对应，可回退到任一版本。

## v1.2.1 · 2026-12-31

**新增**

- `patch ldst`：往 LD 段内嵌 ST（IST，JSON 的 `CLs[0].TXT`）末尾追加 ST 代码，不改梯形图触点 / 连线。支持 `--pou` / `--body` / `--st`。采用最小字节插入，内置 BOM、`H` / `W`、原 `TXT` 前缀与 JSON 可解析断言，只改 1 个 zip 条目。

**修复**

- 明确 LD 段内嵌 ST 的格式红线：原 JSON 带 UTF-8 BOM，固定使用 `\u0009` / `\u000d\u000a` / `\/` 转义；用 `json.dumps` 整文件重序列化会把转义改成 `\t` / `\r\n` / `/`，Sysmac Studio 打开后整段内嵌 ST 显示空白（看起来像代码被删光）。文档（README / SKILL.md / 使用说明）已补该约束，并统一按 `patch ldst` 写入。

## v1.2.0 · 2026-12-29

**新增**

- `parse` / `snapshot` 支持 `--password`（`snapshot` 另有 `--password-b`），可直接解析带“工程文件密码”的 `.smc2`。
- 新增 `decrypt` 子命令，把加密工程解成普通 `.smc2`。
- 新增 `scripts/smc_crypto.py`（纯 Python AES-128-CBC 解密，无第三方依赖）。
- 支持 `kumquat` cryptoProvider 的工程文件密码：`.oemc` / `.datc` / `.dtf`；`key = MD5(password)`，固定 IV，PKCS#7。
- 文档：补充工程文件密码与控制器用户账号的区别；MCP 接入说明改为通用客户端表述。

**注意**

- 本工具只解密读取，不负责把修改后的工程重新加密；需要再加密请在 Sysmac Studio 里另存为并勾选工程文件密码保护。
- 数据保护 POU（`<EncryptedFile>`）仍无法解析，这是 POU 级保护，与工程文件密码不是一回事。
- 工程文件密码的 KDF 较弱（`MD5(password)` + 固定 IV，无盐），弱密码可被离线字典攻击；建议使用强密码，并配合控制器用户认证 + 不传输程序源代码。

## v1.1.0 · 2026-12-03

跨工程测试（test / 铂索 / Auto Connect / KNK v33 双控制器 / VED0917 / DD马达 六个工程，36 项回归全过）发现的问题：

**新增**

- `patch setting` 和 `patch vars --pou GLOBAL` 支持 `--controller P1|P2`，用于双控制器工程（两台 PLC 放在同一个 `.smc2` 里）。
- 改一台控制器的 IP 时，自动同步另一台连接配置里指向它的对端地址（含 `ArchiveData` 快照），保证两台配置一致。

**修复**

- **双控制器工程改 IP 会改错设备**。原来 `EipConnectionSetting` 固定取第一条，改 P2 的 IP 实际改到 P1 的连接配置上，把对端地址写成本机地址，P1↔P2 的 EIP 通信直接断。现在按 Device 子树定位。
- **双控制器工程的 P2 无法改 IP**。P2 的连接快照只缓存对端地址、不含本机 IP，旧逻辑直接报「找不到旧 IP」回滚。现在能区分「快照有效但不缓存本机」和「旧值判断错了」两种情况。
- **`CommunicationSetting` 改到空值上**。一个工程可能有多份该文件（空模板 + 实际配置），旧逻辑取第一份，把空值写成了 IP。现在只有值等于本机旧 IP 的那份才改。
- **全局变量加错 PLC**。双控制器工程有两张全局变量表，原来只往第一张加。现在必须指定 `--controller`。
- **裸 `STRING` 未拦截**。`--type STRING` 能写进去，编译时才报「字符串类型必须指定大小」。现在 `vars` 和 `dtype` 都在写入前拦住，要求写 `STRING[24]`。
- newpou 找不到同类模板时，报错改为说明原因和解法（新建是从同类 POU 复制结构，底版里至少要有一个）。

**文档**

- 修正章节编号重复（两个「七」）。
- 补充多控制器工程的说明与 `--controller` 用法。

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
