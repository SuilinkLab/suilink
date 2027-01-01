# 随联兼容性反馈 / Suilink compatibility feedback

通过 [GitHub Issues 反馈入口 / Feedback forms](https://github.com/SuilinkLab/suilink/issues/new/choose) 选择设备兼容、问题反馈或功能建议。All submissions are public; review your text before publishing.

## 中文
- 第一次尝试：先用 rc.2 的离线演示，无需账号或连接真实设备。
- 如果想让随联适配你的路由器，只提交包装或官网可查的品牌与销售型号、公开固件系列（可选）、设备类别、使用平台、证据等级及检查结果。
- 不知道的字段留空或选未知。没有实测就选「仅希望增加支持」。不必提供管理员密码，也不要为了提供反馈尝试新接口、扫描、抓包或修改路由器设置。
- 只读测试仅限自己拥有或获准管理的设备。当前正式公开的 rc.2 对一台 MiFi-F265 有实际只读验证；ZTE、Huawei HiLink 和 OpenWrt 只有模拟；Tozed ZLT、小米、TP-Link、ASUS、FRITZ!Box 仅识别范围。不能承诺其他硬件或固件。
- 设备数不是人数；总流量不是宽带上限；示例数据均为虚构。不要提交真实设备截图、终端输出、完整报告或私密数据。
- 使用上方 GitHub 反馈入口，填写公开的品牌及型号等字段；先人工检查，确认型号或版本未夹带序列号再提交。

## English
- Try the offline demo before connecting equipment. No account or router needed.
- To request support, provide only the public marketed model, public firmware family if known, device class, platform, evidence level and outcome categories.
- Choose “request only” if you have not tested anything. Never scan networks, experiment with unverified endpoints or change router settings to provide feedback.
- Test only your own or authorized equipment. rc.2 was tested on one MiFi-F265. ZTE, Huawei HiLink and OpenWrt are simulated; other listed families provide recognition hints only. Hardware and firmware coverage does not transfer automatically.
- Client count is not human count; aggregate traffic is not broadband capacity. No screenshots, raw logs, reports, credentials or private network information.
- Use the GitHub feedback forms linked above. Review every field for accidental private identifiers before submitting. No automated check can guarantee redaction.

## Maintainer / 维护者
1. 将反馈区分为需求、仅识别、模拟、用户报告实机、维护者复验实机；单个报告不得升级整系列兼容性。
2. 优先处理多人重复需求且能获得公开接口依据的型号；没有公开依据或授权设备时只登记需求。
3. 仅使用虚构样本复现。新适配先覆盖未知字段、计数器回退、拒绝重定向、未支持操作等测试；只读验证通过后注明具体型号、固件系列及通过功能。
4. 发现疑似隐私内容时不要引用或转发，提醒投稿者删除；不要要求补交真机日志。手工核对是否公开暴露。
5. 不自动收集联系方式、遥测、截图、报告，不建立外部数据表。

## References / 依据
- [Suilink public repository](https://github.com/SuilinkLab/suilink)
- [rc.2 release](https://github.com/SuilinkLab/suilink/releases/tag/v1.0.0-rc.2)
- [Existing contribution rules](https://github.com/SuilinkLab/suilink/blob/main/CONTRIBUTING.md)
- [GitHub issue form syntax](https://docs.github.com/en/communities/using-templates-to-encourage-useful-issues-and-pull-requests/syntax-for-issue-forms)
