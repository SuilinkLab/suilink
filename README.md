**English**　|　[简体中文](README.zh-CN.md)

# Suilink · 随联

A free local Agent Skill and CLI for troubleshooting a pocket Wi-Fi hotspot or a supported home router. Check the signal, inspect connected clients and understand a dropout before changing anything. **1.0.0-rc.2** · MIT.

![Local interactive demo with fictional data](docs/cover-en.png)

[Download the standalone skill](docs/suilink-skill.zip) · [Mobile demo screenshot](docs/mobile.png) · [Command guide](skills/suilink/references/commands.md) · [Changelog](CHANGELOG.md) · [Community](docs/COMMUNITY.md)

## Try it offline

With Node.js 20 or newer, run these commands from the extracted project. No package downloads required. Open `docs/index.html` locally for the interactive demo, language switch and skill download.

```sh
node skills/suilink/scripts/suilink.mjs diagnose --demo --lang en
node skills/suilink/scripts/suilink.mjs devices --demo --lang en
node skills/suilink/scripts/suilink.mjs traffic --demo --samples 3 --lang en
node skills/suilink/scripts/suilink.mjs devices --demo --profile wrt --lang en
node skills/suilink/scripts/suilink.mjs capabilities --lang en
node skills/suilink/scripts/suilink.mjs preview speedtest --lang en
node skills/suilink/scripts/suilink.mjs preview switch --lang en
```

| Ask | What you get |
| --- | --- |
| Why is Wi-Fi slow with full bars? | Separate gateway response time, cellular reception and actual traffic. The simulated hotspot has one cellular bar. Move it near a window and compare. |
| How many devices are connected? | F265 client slots, link type and durations. Names require an explicit local terminal option. Device counts cannot tell you how many people are online. USB is listed separately. |
| What is using bandwidth? | Three sample intervals show average aggregate traffic and variation. No user rankings. Only simulated OpenWrt AP data demonstrates station rates. |
| Can I switch networks? | An offline risk preview covering interruption and roaming. Review any real action yourself in the vendor console. |

## Install, upgrade or remove

Use Node.js 20+ from the full project directory. The standalone ZIP contains the skill folder only.

| Task | Command |
| --- | --- |
| Fresh install | `node install.mjs` copies the skill into `~/.agents/skills/suilink` without overwriting a copy. |
| Upgrade from rc.1 | `node install.mjs update` accepts only either unchanged official rc.1 tree. It moves the old folder under `~/.agents/suilink-backups/` first. A custom copy is left untouched. |
| Verify | `node install.mjs check` compares all skill files with this project. |
| Remove | `node install.mjs uninstall` removes an unchanged matching install. Backups and reports are preserved. |

Restart Codex or open a fresh session and try “$suilink show a three-sample offline traffic example.” For the manual ZIP, extract the single `suilink` folder under `~/.agents/skills`. Move any old copy outside the skills directory before installing. From inside the extracted folder run `node scripts/suilink.mjs --version` and expect `Suilink 1.0.0-rc.2`. Remove only this folder to uninstall manually. To restore a backup, move the current folder aside first.

## Connect your own router

Check your gateway in system Wi-Fi settings. In a private POSIX terminal set the gateway interactively. Use `--authorized` only for a device you own or have permission to manage. With overlapping subnets specify the local interface with `--via`.

```sh
printf 'Gateway > '
read -r GATEWAY
node skills/suilink/scripts/suilink.mjs identify --gateway "$GATEWAY" --authorized --lang en
```

Only after confirming your own F265, run the following. Both username and password prompts are hidden. See the [command guide](skills/suilink/references/commands.md) for modes, units and local reports.

```sh
node skills/suilink/scripts/suilink.mjs diagnose --gateway "$GATEWAY" --authorized --profile f265 --lang en
```

For a trend use `traffic --samples 3` in place of `diagnose`. In the offline example, the three intervals average 360000 B/s down and 31000 B/s up. This is fictional usage. See the [OpenWrt AP and reporting guide](skills/suilink/references/commands.md) before running additional checks.

## Compatibility

| Family | Evidence | Scope |
| --- | --- | --- |
| MiFi-F265 | One unit tested | rc.2 installed CLI verified identification, login, management response, Wi-Fi device count, link list and three traffic intervals. No per-device rates. |
| ZTE, Huawei HiLink | Simulated | Public status and counter fields on compatible firmware. |
| OpenWrt / LuCI | Simulated | Trusted HTTPS ubus, WAN and uptime. Optional iwinfo reads one owner-specified AP in Master mode. Reliable station deltas only, including LAN traffic. |
| Tozed ZLT, Xiaomi, TP-Link, ASUS, FRITZ!Box | Recognition only | Public model presence on Tozed, page hints on the other four. Confirm with the vendor. |
| Other firmware or configuration writes | Unsupported | No scanning, password attempts, restarts, rate limiting or blocking. |

## FAQ and privacy

**Does it measure broadband capacity?** `traffic` and its older alias `speed` read local interface counters in 1–5 intervals of about 2.1 seconds. The aggregate covers all traffic on that interface. `preview speedtest` explains the cost and privacy impact offline. No external speed test runs. Idle counters cannot prove an outage. Three local HTTP requests measure median management response time, including router processing. External connectivity remains unverified.

**Where do my credentials go?** The CLI talks only to a single selected private address on a connected subnet, refuses redirects, stores no credentials and sends no telemetry. F265 uses legacy HTTP Digest. Use a trusted LAN. Output shown to an external agent can enter that agent’s context. Run private checks in your own terminal and never paste credentials, device names or raw responses into chat.

**Where is my report?** The report command creates a new local JSON in the current directory. Names and addresses are excluded. Carrier, durations and readings are still private. Store reports outside the repository. The demo remembers only your language preference when storage is available.

## Development

[Device compatibility and feedback](docs/FEEDBACK-GUIDE.md) · [Contributing and privacy](CONTRIBUTING.md) · [References and notices](NOTICE.md) · [MIT](LICENSE). Do not submit real device dumps or screenshots. Independent project, unaffiliated with router vendors.
