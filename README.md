**English**　|　[简体中文](README.zh-CN.md)

# Suilink · 随联

A free local Agent Skill and CLI for troubleshooting a pocket Wi-Fi hotspot or a supported home router. Check the signal, inspect connected clients and understand a dropout before changing anything. **1.0.0-rc.1** · MIT.

![Local interactive demo with fictional data](docs/cover-en.png)

[Download the standalone skill](docs/suilink-skill.zip) · [Mobile demo screenshot](docs/mobile.png) · [Command guide](skills/suilink/references/commands.md) · [Changelog](CHANGELOG.md) · [Community](docs/COMMUNITY.md)

## Try it offline

With Node.js 20 or newer, run these commands from the extracted project. No package downloads required. Open `docs/index.html` locally for the interactive demo, language switch and skill download.

```sh
node skills/suilink/scripts/suilink.mjs diagnose --demo --lang en
node skills/suilink/scripts/suilink.mjs devices --demo --lang en
node skills/suilink/scripts/suilink.mjs preview switch --lang en
```

| Ask | What you get |
| --- | --- |
| Why is Wi-Fi slow with full bars? | Separate gateway response time, cellular reception and actual traffic. The simulated hotspot has one cellular bar. Move it near a window and compare. |
| Who is connected? | F265 client slots, link type and durations. Names require an explicit local terminal option. A label cannot identify a person. |
| Can I switch networks? | An offline risk preview covering interruption and roaming. Review any real action yourself in the vendor console. |

## Install or remove

From the full project, run `node install.mjs` and `node install.mjs check`. Restart Codex or open a fresh session and ask “$suilink explain slow Wi-Fi with an offline example.” The installer copies the skill into `~/.agents/skills/suilink` and refuses to overwrite existing work. Run `node install.mjs uninstall` from the same release to remove an unchanged copy. Keep any edits before updating.

For the standalone ZIP, place its extracted `suilink` folder under `~/.agents/skills`. Run `node scripts/suilink.mjs --help` inside that folder. To uninstall a manual copy, remove just that folder. Reports remain under your control.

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

## Compatibility

| Family | Evidence | Scope |
| --- | --- | --- |
| MiFi-F265 | Live tested | One unit. Login, signal, battery, carrier, uptime, clients, gateway response, observed rates and report. |
| ZTE, Huawei HiLink | Simulated | Public status and counter fields on compatible firmware. |
| OpenWrt / LuCI | Simulated | WAN, uptime and counters with trusted HTTPS, ubus and read permissions. |
| Tozed ZLT, Xiaomi, TP-Link | Recognition only | Public model presence on Tozed, page hints on Xiaomi and TP-Link. Confirm with the vendor. |
| Other firmware or configuration writes | Unsupported | No scanning, password attempts, restarts, rate limiting or blocking. |

## FAQ and privacy

**Does it measure broadband capacity?** Rates reflect approximately two seconds of interface traffic, possibly across multiple clients. Idle counters cannot prove an outage. Three local HTTP requests measure median management response time, including router processing. External connectivity remains unverified.

**Where do my credentials go?** The CLI talks only to a single selected private address on a connected subnet, refuses redirects, stores no credentials and sends no telemetry. F265 uses legacy HTTP Digest. Use a trusted LAN. Output shown to an external agent can enter that agent’s context. Run private checks in your own terminal and never paste credentials, device names or raw responses into chat.

**Where is my report?** The report command creates a new local JSON in the current directory. Names and addresses are excluded. Carrier, durations and readings are still private. Store reports outside the repository. The demo remembers only your language preference when storage is available.

## Development

[Contributing and privacy](CONTRIBUTING.md) · [References and notices](NOTICE.md) · [MIT](LICENSE). Do not submit real device dumps or screenshots. Independent project, unaffiliated with router vendors.
