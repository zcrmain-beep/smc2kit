# smc2kit

读写欧姆龙 Sysmac Studio `.smc2` 工程的命令行工具。直接操作工程文件内容，不依赖 Sysmac Studio 界面，适合批量改代码、查变量引用、比版本这类手工做很慢的活。

只依赖 Python 3.8+ 标准库，无需安装第三方包。

## 能做什么

| 功能 | 命令 |
|---|---|
| 解包工程，导出全部 POU 源码 / 变量表 / 任务归属 | `parse` |
| 解析带工程文件密码的 `.smc2`，或解密成普通工程 | `parse --password` / `snapshot --password` / `decrypt` |
| 查变量或 FB 被谁用、在哪调用、是读还是写 | `xref` |
| 对比两个工程的差异 | `snapshot` |
| 改已有参数字段的数值 | `patch param` |
| 改控制器设置（IP 四处同步 / OPC UA / FINS / CIP / FTP / SNMP） | `patch setting` |
| 改 I/O 映射变量名，同步全部引用并删构建缓存 | `patch io` |
| 新建程序 / 功能块 / 功能空壳，可挂到现有任务 | `patch newpou` |
| 新建 STRUCT / ENUM / UNION 数据类型 | `patch dtype` |
| 往已有 POU 写 ST 代码 | `patch code` |
| 往 LD 段内嵌 ST 末尾追加 ST 代码（最小字节插入） | `patch ldst` |
| 往已有变量表加变量，VAR_INPUT/OUTPUT 自动分配 Ord | `patch vars` |

## 不能做什么

- 新建任务、改任务分配
- 下载到 PLC、在线修改
- 改模块型号 / 增删模块 / 重建 PDO
- 改梯形图本体（触点 / 连线只读；`patch ldst` 仅往已有内嵌 ST 末尾追加代码）
- 往 ESI 设备库里加新型号模块
- 把解密后的工程重新加密（请在 Sysmac Studio 里另存为并勾选工程文件密码保护）

## 安装

1. 装 Python 3.8 以上，安装时勾选 `Add Python to PATH`
2. 下载本仓库，进入目录
3. 验证：

```bash
python scripts/smc2kit.py --help
```

## 快速开始

```bash
# 1. 先解包，看清工程里有什么
python scripts/smc2kit.py parse "工程.smc2" _parsed

# 2. 查一个变量在哪些地方被写
python scripts/smc2kit.py xref "Chop_Status" --out _parsed --write-only

# 3. 改一处设置（IP 会同步四处）
python scripts/smc2kit.py patch setting "工程.smc2" --out "工程_new.smc2" --ip 192.168.0.50

# 4. 新建一个程序并挂到任务（任务名每个工程不同，先 parse 查「任务分布」）
python scripts/smc2kit.py patch newpou "工程_new.smc2" --out "工程_new2.smc2" \
  --name TestPrg --kind program --task <你的任务名>

# 5. 对比，确认只动了预期文件
python scripts/smc2kit.py snapshot "工程.smc2" "工程_new2.smc2"
```

### 带工程文件密码的工程

另存为时勾选“工程文件密码保护”的 `.smc2`，可以直接加 `--password`：

```bash
python scripts/smc2kit.py parse "加密工程.smc2" _parsed --password 你的密码
python scripts/smc2kit.py decrypt "加密工程.smc2" --out "解密后.smc2" --password 你的密码
```

解密后的普通工程可继续 `xref` / `snapshot` / `patch`。本工具只负责解密读取，不负责重新加密。

完整用法见 [references/使用说明.md](references/使用说明.md)。

## 安全约定

- **原工程永不覆盖**：所有写入命令都必须指定 `--out` 新文件名，且不能与源工程相同（同路径会把源文件截断，工具会拒绝）。
- 写完自动逐条比对，除目标文件外任何变化都会报错并中止。
- 建议动手前先 `snapshot` 存一份基线。
- 工程文件密码是文件级 AES 加密（`key = MD5(password)`，固定 IV）；算法较弱，请使用强密码。它不是控制器“设置用户账号”的在线认证，`smc2kit` 不连 PLC。

## 几个容易踩的坑

这些是实测出来的，编译不报错但功能不对，详见使用说明第七章：

1. 挂任务时 `IniFileTrackingId` 必须是 32 位小写无横线，带横线的话编译能过但任务树里看不到程序。
2. 枚举成员名是全工程唯一的，用 `Idle` / `Run` / `Stop` 这类通用词容易和已有变量或结构体成员撞。
3. 改 IP 要四处同步，只改界面那处会导致运行时连不上。
4. 改符号后必须删构建缓存（`NexBuildResults` / `NexBuildVerifierGroup`），改缓存里的名字无效。
5. `VAR_OUTPUT` 要写在 `VAR_INPUT` 组头下、行内标 `G=VAR_OUTPUT`。
6. FB / Function 的输入输出必须带 `Ord`，否则实参顺序会乱。
7. ARRAY 类型写小写 `byte` / `bool`。
8. 新建 POU 会一并生成四个 xml（含 `DebugProgramSetting`），但**不写 `NextTransferInformation`**，需在 Sysmac 里编译后做一次全量传送配置。
9. 全局标题的 `NTP=PublicationOnly` 只有上位机接口变量需要，普通变量别加（`--ntp` 才加）。
10. `--task` 的任务名各工程不同，照抄示例会报「未找到任务实体」。

## 目录

```
scripts/smc2kit.py       工具本体
scripts/smc_crypto.py    工程文件密码解密
references/使用说明.md   完整用法
SKILL.md                 给 AI 助手用的技能描述（可选）
CHANGELOG.md             版本记录
```

## 许可

MIT
