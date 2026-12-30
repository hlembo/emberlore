# Security Policy

## Supported versions

Security fixes are made on the latest release of Emberlore.

| Version | Supported |
| ------- | --------- |
| 1.1.x   | Yes       |
| < 1.1   | No        |

## Reporting a vulnerability

Please do not open a public issue for a security problem.

Report it privately through GitHub:

1. Open the [Security](https://github.com/hlembo/emberlore/security) tab of this repository.
2. Choose **Report a vulnerability**.
3. Include the affected version, the platform, and the steps needed to reproduce the issue.

If private reporting is not available, contact the maintainer through [https://github.com/hlembo](https://github.com/hlembo) and ask for a private channel before sending details.

You should receive an acknowledgement within a few days. Please give the maintainer time to investigate before any public disclosure.

## Scope

This policy covers the Emberlore desktop app, its local storage, and the way it talks to Ollama and cloud model providers.

Emberlore stores API keys with Electron safe storage, which uses the operating system keychain when it is available. Keys are never committed to this repository. A report is in scope if the app writes a key, adventure, or prompt somewhere it should not, or if a crafted adventure file or model response can escape the intended sandbox.

Problems in Ollama, a cloud provider, or another dependency should also be reported to that project. Tell Emberlore as well if the app's use of that dependency makes the issue worse.

## What to expect

Confirmed issues are fixed in a patch release when the risk warrants it. The advisory and changelog will describe the impact without publishing an exploit before users can update.
