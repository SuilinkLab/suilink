**简体中文**　|　[English](README.md)

# 随联 Suilink

免费、本地运行的 Wi-Fi 诊断 Skill 和命令行工具。适合想弄清随身 Wi-Fi 为什么慢、有哪些设备在线、切换网络会有什么影响的人。支持部分家用路由器。当前版本 **1.0.0-rc.1**，采用 MIT 许可。

![本地演示截图，数据全部虚构](docs/cover.png)

[下载独立技能包](docs/suilink-skill.zip) · [手机布局截图（模拟）](docs/mobile.png) · [命令与配置](skills/suilink/references/commands.md) · [更新记录](CHANGELOG.md) · [用户交流群](docs/COMMUNITY.md#中文)

## 先试一次

需要 Node.js 20 或更新版本，无需 npm 安装依赖。完整项目解压后，双击 `docs/index.html`，可切换中英文、查看示例并下载独立技能包。也可在项目根目录运行以下命令，全程离线。

```sh
node skills/suilink/scripts/suilink.mjs diagnose --demo
node skills/suilink/scripts/suilink.mjs devices --demo
node skills/suilink/scripts/suilink.mjs preview switch
```

| 你可以问 | 随联怎么做 |
| --- | --- |
| Wi-Fi 满格为什么还慢？ | 分开看本地管理页响应、热点的蜂窝信号和当前实际流量。演示中蜂窝信号只有一格，建议先把热点放到窗边复测。 |
| 谁在用我的网络？ | F265 返回设备清单，区分 USB 与 Wi-Fi。默认只列编号、连接方式和时长。真实名称仅限本人终端选看，不能据此确认使用者身份。 |
| 能帮我切换网络吗？ | 先说明掉线和漫游风险。所有配置动作都只支持离线预览，实际操作须本人在原厂后台核实和确认。 |

## 安装与卸载

完整项目在根目录运行 `node install.mjs`，再执行 `node install.mjs check`。重启 Codex 或开启新会话，输入「$suilink 用离线示例讲讲 Wi-Fi 为什么慢」。安装器仅复制技能文件至个人技能目录 `~/.agents/skills/suilink`，不覆盖已有版本。使用同一份项目执行 `node install.mjs uninstall` 卸载。文件有变动时会停止，请先保留自己的改动。

仅下载独立技能包时，把解压出来的 `suilink` 文件夹放进 `~/.agents/skills`。可在该文件夹里直接运行 `node scripts/suilink.mjs --help`。手动卸载只移除这个文件夹。报告由本人另行删除。

## 连接自有设备

在系统 Wi-Fi 详情里确认网关。以下示例适用于 macOS、Linux 的 shell。在本人终端执行，型号未确认前只运行识别命令。没有账号配置文件。网段重叠时加 `--via` 指定本机网卡。只有获得授权才使用 `--authorized`。

```sh
printf '网关 > '
read -r GATEWAY
node skills/suilink/scripts/suilink.mjs identify --gateway "$GATEWAY" --authorized
```

确认是自己的 F265 后，运行这条命令。管理账号和密码均隐藏输入。其他型号的命令、报告和单位见[详细指南](skills/suilink/references/commands.md)。

```sh
node skills/suilink/scripts/suilink.mjs diagnose --gateway "$GATEWAY" --authorized --profile f265
```

## 兼容矩阵

| 设备 | 证据等级 | 可用范围 |
| --- | --- | --- |
| MiFi-F265 | 实机验证 | 一台设备的正常登录、信号、电量、运营商、运行时间、清单、网关响应、流量速率及报告。 |
| 中兴 ZTE、华为 HiLink | 模拟验证 | 部分固件公开的状态和流量字段，受限接口不读取。 |
| OpenWrt / LuCI | 模拟验证 | 可信 HTTPS、ubus 和相应权限下的 WAN、运行时间、流量。 |
| Tozed ZLT、小米、TP-Link | 仅识别 | Tozed 读取公开型号是否存在，后两者只按网页特征提示。请在原厂后台进一步核实。 |
| 其他固件、直接写配置 | 不支持 | 无自动试密、扫描、重启、限速或拉黑操作。 |

## 常见问题与隐私

**能测宽带上限吗？** 速率来自相隔约两秒的路由器计数器，包含其他终端的活动。空闲时读到零不能证明断网。延迟取三次本地 HTTP 管理请求的响应中位数，包含路由器处理时间，无法单独证明外网可用。

**会把信息发出去吗？** CLI 只连接指定的同网段私有地址，不跟随重定向，不上传遥测，不保存凭据。F265 使用原厂 HTTP Digest，务必只在可信网络上使用。命令行输出交给外部代理时，内容可能进入代理上下文。真实查询请在本人终端完成，切勿把凭据、设备名或原始响应发进聊天。

**报告在哪里？** `report` 在当前目录独占新建本地 JSON，隐藏设备名和地址，仍含运营商、时长和状态。请放在项目之外，勿上传。演示页仅保存语言偏好。如果浏览器禁用本地存储，切换仅当次有效。

## 参与开发

[贡献与隐私检查](CONTRIBUTING.md) · [来源与第三方许可](NOTICE.md) · [MIT](LICENSE)。请勿提交真实设备转储或截图。此项目与设备厂商没有隶属关系。
