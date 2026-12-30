# Changelog · 更新记录

## 1.0.0-rc.2

- Added bounded traffic sampling, an offline compatibility table, Wi-Fi and USB device groups, and a speed-test privacy preview. The installed CLI was checked on one F265.
- Added optional single-AP OpenWrt stations and counter checks using simulated data. ASUS and FRITZ!Box are recognition hints only.
- The installer can upgrade an unchanged rc.1 and keep its backup. No automatic Internet test, telemetry or configuration writes.
- 新增多段流量采样、离线兼容查询、Wi-Fi 与 USB 分组、外网测速风险预览和保留旧版的升级命令。安装后实测限一台 F265。
- OpenWrt 单 AP 清单与终端速率仅模拟验证。ASUS 和 FRITZ!Box 仅作识别提示。没有外网自动测速、遥测或配置写入。

## 1.0.0-rc.1

* Local CLI, single-gateway recognition, read-only F265 access, private reports, offline safety previews and a bilingual demo.
* Scoped public reads and simulated checks for additional profiles. No general support claim for any vendor.
* 首个候选版本，支持单网关识别、只读状态、连接清单、流量采样、诊断和本地报告。设置仅做离线风险预览，不向路由器写入配置。
