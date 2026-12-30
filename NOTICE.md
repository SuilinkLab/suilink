# Sources and license notices · 来源与许可

The Suilink code and original artwork use the [MIT license](LICENSE). The project does not bundle vendor firmware, credentials or proprietary images. 随联独立实现，不代表厂商。

* [hebronmimam/mifi-app protocol notes](https://github.com/hebronmimam/mifi-app/blob/2a577a48ca4a806971cbb5501907036c7bc8ed7f/docs/PROTOCOL.md) informed the separation of router families, status reads and counters. The original [MIT notice and attribution](skills/suilink/references/MIT-mifi-app.txt) are included in both distributions.
* Read interfaces were compared with [OpenWrt ubus](https://github.com/openwrt/uhttpd/blob/master/ubus.c), [rpcd sessions](https://github.com/openwrt/rpcd/blob/master/session.c) and [HiLink monitoring routes](https://github.com/Salamek/huawei-lte-api/blob/master/huawei_lte_api/api/Monitoring.py). Their source code is not bundled.
* Vendor administration guidance for [Xiaomi](https://www.mi.com/my/support/faq/details/KA-226613/) and [TP-Link](https://www.tp-link.com/us/support/faq/87/) provides context only. These are recognition hints.
* Structure and presentation references include the [Agent Skills specification](https://agentskills.io/specification), [Anthropic examples](https://github.com/anthropics/skills), [Vercel examples](https://github.com/vercel-labs/agent-skills) and [GitHub README guidance](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-readmes). No example skill, brand or artwork is redistributed.

* [OpenWrt rpcd iwinfo](https://lxr.openwrt.org/source/rpcd/iwinfo.c) documents the AP mode, station list, connection time and byte counters used by the optional OpenWrt adapter. No firmware code is included.
