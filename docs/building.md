# Building from source

## Requirements

- Node.js 22 or newer
- npm
- Git
- macOS or Windows for a native installer. The interface can be built on other systems, but the packaged desktop app is produced for macOS and Windows.

## Install and run

```bash
git clone https://github.com/hlembo/emberlore.git
cd emberlore
npm install
npm start
```

Useful scripts:

| Command                  | What it does                                    |
| ------------------------ | ----------------------------------------------- |
| `npm run dev`            | Starts the Vite renderer                        |
| `npm start`              | Builds the renderer and opens Electron          |
| `npm run lint`           | Runs ESLint and checks Prettier                 |
| `npm run format`         | Formats the repository with Prettier            |
| `npm test`               | Runs the unit tests                             |
| `npm run typecheck`      | Runs the TypeScript checker                     |
| `npm run build:renderer` | Builds the play window and the prompt viewer    |
| `npm run dist:mac`       | Builds the Apple Silicon Mac disk image and zip |
| `npm run dist:mac:x64`   | Builds the Intel Mac disk image and zip         |
| `npm run dist:win`       | Builds the Windows installer                    |

Live development uses two terminals:

```bash
npm run dev
```

```bash
EMBERLORE_DEV_URL=http://127.0.0.1:5173 npx electron .
```

## Installers

Mac Apple Silicon:

```bash
npm run dist:mac
```

Mac Intel:

```bash
npm run dist:mac:x64
```

Windows, from a Windows machine:

```bash
npm run dist:win
```

Artifacts land in `release/`. The dist scripts pass `--publish never`, so electron-builder does not try to upload a release by itself. The GitHub release workflow attaches the installers after the builds finish.

## Code signing

Public builds are unsigned by default. `CSC_IDENTITY_AUTO_DISCOVERY` is disabled in CI so a missing certificate does not fail the release.

Signing is optional. If you have certificates, you can sign locally or in a private workflow:

- macOS: set `CSC_LINK` to a base64 `.p12` or a path to the certificate, and set `CSC_KEY_PASSWORD`. Notarization also needs Apple credentials. See the electron-builder code signing guide.
- Windows: set the Windows certificate variables electron-builder expects, such as `CSC_LINK` and `CSC_KEY_PASSWORD`.

Do not commit certificates, passwords, or Apple ID secrets. This repository does not contain them.

An unsigned Mac app is opened with right-click, then **Open**. An unsigned Windows installer may show an unknown-publisher warning.

## Continuous integration

- `.github/workflows/ci.yml` runs lint, tests, typecheck, and the renderer build on pull requests and on pushes to `main`.
- `.github/workflows/release.yml` runs when a version tag such as `v1.1.1` is pushed. It builds macOS arm64, macOS x64, and Windows installers and attaches them to the GitHub Release.

## Mock narrator

```bash
npm run mock-llm
```

Set the provider to **Custom OpenAI-compatible**, the endpoint to `http://127.0.0.1:8787/v1`, and the model to `mock-narrator`. The mock is for development. It is not a storytelling model.
