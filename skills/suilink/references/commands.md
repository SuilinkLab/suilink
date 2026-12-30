# Commands · 命令指南

Run inside the installed or extracted `suilink` folder with Node.js 20+. No config file is needed. 以下命令在安装或解压出的 `suilink` 目录下运行。默认中文，加 `--lang en` 切换英文。`--json` 输出结构化结果。

## Offline · 不接触路由器

```sh
node scripts/suilink.mjs --version
node scripts/suilink.mjs capabilities
node scripts/suilink.mjs capabilities --profile wrt --lang en
node scripts/suilink.mjs diagnose --demo
node scripts/suilink.mjs devices --demo --profile wrt
node scripts/suilink.mjs traffic --demo --samples 3 --json
node scripts/suilink.mjs preview speedtest
node scripts/suilink.mjs preview switch
```

`--demo` uses fictional F265 or OpenWrt data. The three traffic samples above average 360000 B/s down and 31000 B/s up. `preview wifi|reboot|switch|block|limit|speedtest` never contacts a device or a speed test service.

演示值全部虚构。上例三个区间的平均下行为 360000 B/s，上行为 31000 B/s。切换网络等预览只解释风险。外网测速会消耗流量并向服务商暴露公网地址，此工具不发起外网测速。

## One owned gateway · 仅限经授权的单个网关

Use the gateway shown by system Wi-Fi settings. POSIX shell examples follow. Choose the correct local interface with `--via` when subnets overlap. The CLI refuses URLs, public addresses, ranges, redirects and self-addresses. Identify is a hint. Stop on ambiguous ownership or unsupported firmware.

在系统 Wi-Fi 详情核对网关。以下为 POSIX 终端命令。多网卡同网段时用 `--via` 指定本机网卡。识别只读所选网关的 HTTP 首页。重定向、HTTPS 专用管理页或标题不明都可能导致识别失败。禁止试密码或遍历网段。

```sh
printf 'Gateway > '
read -r GATEWAY
node scripts/suilink.mjs identify --gateway "$GATEWAY" --authorized
node scripts/suilink.mjs latency --gateway "$GATEWAY" --authorized
```

Only after confirming an owned F265, choose a command in your private terminal. 仅在已核对自有 F265 后按需选一条。账号和密码在交互终端中隐藏输入。不要把凭据写入命令行、配置、聊天或脚本。

```sh
node scripts/suilink.mjs status --profile f265 --gateway "$GATEWAY" --authorized
node scripts/suilink.mjs devices --profile f265 --gateway "$GATEWAY" --authorized
node scripts/suilink.mjs traffic --samples 3 --profile f265 --gateway "$GATEWAY" --authorized
node scripts/suilink.mjs diagnose --profile f265 --gateway "$GATEWAY" --authorized
```

For an owned OpenWrt AP, confirm trusted HTTPS on `/ubus`, read permissions and the exact Wi-Fi AP interface in LuCI. This adapter never discovers AP names. 对 OpenWrt 只填写已核对的 AP 接口名，最多 15 个英文字母、数字、下划线或连字符，不能填 Wi-Fi 名称。需要 WAN 读取权限和 iwinfo 的 info、assoclist 权限。请勿关闭证书校验。

```sh
printf 'AP interface > '
read -r AP
node scripts/suilink.mjs devices --profile wrt --ap "$AP" --gateway "$GATEWAY" --authorized
```

## Read the output · 如何理解读数

| Field | Meaning · 含义 |
| --- | --- |
| `clients`, `clientScope` | Wi-Fi device count or authorized stations on one AP. Counts cannot identify people. 设备数不能换算成人数。 |
| `listed` | Separate Wi-Fi, USB and unknown links. Never add this to `clients`. 清单分组与状态计数分开读取，不能相加。F265 只保留标为在线的记录，最多 100 条。 |
| `devices` | Anonymous entries. F265 labels require `devices --names` in an owner's terminal, never in JSON or reports. 默认只列临时编号。设备名仅供本人本地查看。 |
| `devices[].down/up` | Optional OpenWrt station B/s over one AP, including LAN traffic. Omitted if counters are absent or inconsistent. 无可靠计数时省略，绝不平摊总流量。 |
| `down/up`, `samples` | Interface B/s across clients. `traffic` and its alias `speed` use 1–5 intervals of about 2.1 s. 每段约 2.1 秒，默认一段，按总字节差与实际时长求平均。空闲不等于掉线，回退或失效不显示旧速率。 |
| `ms`, `failed` | Median of successful HTTP management timings and failures over three requests. 包含路由器处理时间，不能判断互联网延迟或宽带上限。 |

## Local report · 本地报告

Only on request, run `report` from a private folder outside the repository, using the script's absolute path. In a POSIX shell start in the skill folder. 先在技能目录保存脚本路径，再切到私人目录。下面只生成模拟报告。

```sh
CLI="$PWD/scripts/suilink.mjs"
WORK=$(mktemp -d) && (cd "$WORK" && node "$CLI" report --demo)
```

For a real report replace `--demo` with the same authorization and profile flags used for status. OpenWrt accepts optional `--ap`. `suilink-demo.json` or `suilink-local.json` is created exclusively in the working directory, mode 0600 on POSIX. Output omits names, station keys, credentials and addresses. Carrier, durations and readings remain private. 请勿公开报告。已有同名文件时停止，不覆盖。退出码 0 表示完成，1 表示拒绝或错误，2 表示网关探测失败或指定 AP 的清单不可用。

**Evidence · 证据范围**　One F265 unit tested, legacy HTTP Digest on a trusted private network only. ZTE goform, Huawei HiLink and OpenWrt are simulation-tested. Tozed checks for model presence. Xiaomi, TP-Link, ASUS and FRITZ!Box provide recognition hints only. Other firmware and writes are unsupported. 实机范围仅一台 F265，其余按 `capabilities` 的模拟或仅识别标识理解。没有自动重试登录或写配置功能。

[OpenWrt rpcd iwinfo](https://lxr.openwrt.org/source/rpcd/iwinfo.c) · [mifi-app](https://github.com/hebronmimam/mifi-app) · [MIT attribution](MIT-mifi-app.txt)
