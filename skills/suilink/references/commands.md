# Commands · 命令

Run from the skill folder. The examples assume a POSIX shell. Only set GATEWAY to the private IPv4 of your own router, taken from Wi-Fi settings. In the examples it is a shell variable, never a secret. One command contacts only one host. Select a network interface with `--via` if multiple local subnets overlap. No configuration file is needed.

在技能目录运行。先在系统 Wi-Fi 详情核对自己的路由器，再输入网关地址。重叠网段用 `--via` 指定本机网卡。不接受网址、域名、端口、多个地址或重定向。默认中文，英文加 `--lang en`。

```sh
node scripts/suilink.mjs diagnose --demo
node scripts/suilink.mjs devices --demo --lang en
node scripts/suilink.mjs preview switch
printf 'Gateway > '
read -r GATEWAY
node scripts/suilink.mjs identify --gateway "$GATEWAY" --authorized
node scripts/suilink.mjs latency --gateway "$GATEWAY" --authorized
```

After confirming F265 / 确认是自有 F265 后，在本人交互式终端运行其中一条。

```sh
node scripts/suilink.mjs status --profile f265 --gateway "$GATEWAY" --authorized
node scripts/suilink.mjs devices --profile f265 --gateway "$GATEWAY" --authorized
node scripts/suilink.mjs speed --profile f265 --gateway "$GATEWAY" --authorized
node scripts/suilink.mjs diagnose --profile f265 --gateway "$GATEWAY" --authorized
node scripts/suilink.mjs report --profile f265 --gateway "$GATEWAY" --authorized
```

* `devices --names` is optional and terminal-only. Do not run it in an agent transcript. Wi-Fi count and a USB connection may differ. Entries without a state flag are unverified. Never identify a person from a device label.
* `speed` samples interface counters for about two seconds. Multiple clients can contribute. `latency` takes three HTTP management page timings, including server work. A refusal or redirect can prevent measurement. These tests cannot verify external Internet reachability.
* `report` writes suilink-local.json or suilink-demo.json in the working directory with exclusive creation and owner permissions on POSIX. No client names or IP addresses. It still contains network metrics, carrier and durations. Delete it manually when finished. `--json` prints structured data.
* Profiles: f265 (owner-tested), huawei and zte (public read endpoints only), wrt (trusted HTTPS /ubus and authorized read access), tozed (model presence), mi and tplink (title suggestion only). Never send OpenWrt credentials over HTTP. F265 uses the vendor's legacy HTTP Digest protocol. Use only a trusted private LAN. No stored credentials.
* `preview wifi|reboot|switch|block|limit` has no network transport. Exit status 0 indicates completion, 1 refusal/error, 2 an unreachable probe. Do not retry authentication automatically.

设备名称仅限本人在终端加 `--names` 查看。报告保留运营商和网络统计，请勿公开。诊断只测本地管理响应和实际流量。固件拒绝访问时停止，禁止反复试密或关闭证书校验。修改设置需本人在原厂后台另行确认。

Protocol reference: [mifi-app](https://github.com/hebronmimam/mifi-app). Its [MIT notice](MIT-mifi-app.txt) is retained.

