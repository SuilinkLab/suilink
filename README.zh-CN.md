**简体中文**　|　[English](README.md)

# 随联 Suilink

免费、本地运行的 Wi-Fi 诊断 Skill 和命令行工具。适合想弄清随身 Wi-Fi 为什么慢、有哪些设备在线、切换网络会有什么影响的人。支持部分家用路由器。当前版本 **1.0.0-rc.2**，采用 MIT 许可。

![本地演示截图，数据全部虚构](docs/cover.png)

[下载独立技能包](docs/suilink-skill.zip) · [手机布局截图（模拟）](docs/mobile.png) · [命令与配置](skills/suilink/references/commands.md) · [更新记录](CHANGELOG.md) · [用户交流群](docs/COMMUNITY.md#中文)

## 先试一次

需要 Node.js 20 或更新版本，无需 npm 安装依赖。完整项目解压后，双击 `docs/index.html`，可切换中英文、查看示例并下载独立技能包。也可在项目根目录运行以下命令，全程离线。

```sh
node skills/suilink/scripts/suilink.mjs diagnose --demo
node skills/suilink/scripts/suilink.mjs devices --demo
node skills/suilink/scripts/suilink.mjs traffic --demo --samples 3
node skills/suilink/scripts/suilink.mjs devices --demo --profile wrt
node skills/suilink/scripts/suilink.mjs capabilities
node skills/suilink/scripts/suilink.mjs preview speedtest
node skills/suilink/scripts/suilink.mjs preview switch
```

| 你可以问 | 随联怎么做 |
| --- | --- |
| Wi-Fi 满格为什么还慢？ | 分开看本地管理页响应、热点的蜂窝信号和当前实际流量。演示中蜂窝信号只有一格，建议先把热点放到窗边复测。 |
| 连接了多少台设备？ | F265 返回设备清单，区分 USB 与 Wi-Fi。默认只列编号、连接方式和时长。设备数不能推断人数。清单与状态可能不同步，不要相加。 |
| 哪台设备占用流量最多？ | F265 只能看到接口总流量。OpenWrt 单台设备速率目前仅做过模拟验证，无法凭总流量推算。 |
| 能帮我切换网络吗？ | 先说明掉线和漫游风险。所有配置动作都只支持离线预览，实际操作须本人在原厂后台核实和确认。 |

## 安装、更新与卸载

下列安装命令在完整项目根目录运行。独立 ZIP 只包含技能目录。

| 操作 | 命令与结果 |
| --- | --- |
| 首次安装 | `node install.mjs` 将技能复制到 `~/.agents/skills/suilink`，不覆盖已有目录。 |
| 从 rc.1 更新 | `node install.mjs update` 只接受未改动的两种官方 rc.1 文件集。先把旧目录移到 `~/.agents/suilink-backups/`，再写入新版。检测到个人改动会停止。 |
| 检查 | `node install.mjs check` 逐项核对安装目录与当前项目。 |
| 卸载 | `node install.mjs uninstall` 只卸载一致的版本，保留备份和报告。 |

重启 Codex 或开启新会话，输入「$suilink 用离线示例解释三段流量」。手动安装时，先把旧目录移出技能目录，再将独立 ZIP 解压出的 `suilink` 文件夹放到 `~/.agents/skills`。进入该文件夹，运行 `node scripts/suilink.mjs --version` 应显示 `Suilink 1.0.0-rc.2`。手动卸载时仅移除这个文件夹。如需回退，先移开当前副本，再把备份放回原位置。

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

如需连续观察，把上条命令中的 `diagnose` 换成 `traffic --samples 3`。离线演示三段平均下行 360000 B/s、上行 31000 B/s，均为虚构值。指定 OpenWrt 无线接入点和生成报告的步骤见[命令指南](skills/suilink/references/commands.md)。

## 兼容矩阵

| 设备 | 证据等级 | 可用范围 |
| --- | --- | --- |
| MiFi-F265 | 实机验证 | rc.2 安装后在一台设备上验证了识别、登录、管理页响应、Wi-Fi 设备数、清单及三段流量。无单台设备速率。 |
| 中兴 ZTE、华为 HiLink | 模拟验证 | 部分固件公开的状态和流量字段，受限接口不读取。 |
| OpenWrt / LuCI | 模拟验证 | 通过可信 HTTPS 和 ubus 读取 WAN 与运行时间。可选 iwinfo 仅读取一个指定的 Master 模式 AP。终端速率可能含局域网传输。 |
| Tozed ZLT、小米、TP-Link、ASUS、FRITZ!Box | 仅识别 | Tozed 读取公开型号是否存在，其余四种只按网页特征提示。请在原厂后台进一步核实。 |
| 其他固件、直接写配置 | 不支持 | 无自动试密、扫描、重启、限速或拉黑操作。 |

## 常见问题与隐私

**能测宽带上限吗？** `traffic` 和兼容命令 `speed` 读取路由器接口总流量，每段约 2.1 秒，可观察 1 至 5 段。`preview speedtest` 只离线说明测速的流量消耗和隐私风险，不执行外网测速。空闲时读到零不能证明断网。延迟取三次本地 HTTP 管理请求的响应中位数，包含路由器处理时间，无法单独证明外网可用。

**会把信息发出去吗？** CLI 只连接指定的同网段私有地址，不跟随重定向，不上传遥测，不保存凭据。F265 使用原厂 HTTP Digest，务必只在可信网络上使用。命令行输出交给外部代理时，内容可能进入代理上下文。真实查询请在本人终端完成，切勿把凭据、设备名或原始响应发进聊天。

**报告在哪里？** `report` 在当前目录独占新建本地 JSON，隐藏设备名和地址，仍含运营商、时长和状态。请放在项目之外，勿上传。演示页仅保存语言偏好。如果浏览器禁用本地存储，切换仅当次有效。

## 参与开发

[设备兼容与问题反馈](docs/FEEDBACK-GUIDE.md) · [贡献与隐私检查](CONTRIBUTING.md) · [来源与第三方许可](NOTICE.md) · [MIT](LICENSE)。请勿提交真实设备转储或截图。此项目与设备厂商没有隶属关系。
