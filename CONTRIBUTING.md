# Contributing · 贡献

Run `node --test tests/offline.mjs` from the full project. All fixtures must be fictional. Use documentation address ranges for display. Never submit a router export, local report, personal contact details, credentials or session material. Cite the public interface, firmware family and evidence level. Keep writes disabled. Include failure cases, unknown fields, redirects and unsupported profiles. Changes to the installed skill require rebuilding the standalone ZIP from the reviewed skill folder.

在完整目录运行离线测试，贡献新设备时请提供可核验的接口依据和完全虚构的样例，分清实测、模拟、仅识别和不支持。禁止提交真实网络记录、私钥、账号或设备信息。请使用匿名的 GitHub noreply 提交身份。发布前核查两个压缩包及所有图片元数据。

Build the standalone ZIP from the root with `python3 tools/package.py`. It uses an exact manifest, fixed timestamps, no host paths and no extra dependencies. Compare its SHA-256 with your release checksum. Open `docs/index.html` offline to check both languages and the download before release.

使用 `python3 tools/package.py` 重建独立包。脚本仅接受审核过的文件清单，固定时间戳。发布前核对 SHA-256，并离线确认双语页面与下载入口。
