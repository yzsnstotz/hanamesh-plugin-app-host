# HanaMesh App Host

HanaMesh App Host lets you browse a catalog and open local apps inside DeepSeek Harness (DSH). It manages the views you open and tracks the app processes it starts.

## Install

Install App Host separately if you want its application library in DSH 0.2.x. The HanaMesh npm suite includes Core, Usage, Market and Theme. It does not include App Host.

Use the published npm package. Replace `web` with your DSH profile name in both commands.

```sh
dsh plugin --profile web add @hanamesh/dsh-app-host
```

## Find and open an app

1. Reopen the same profile. Choose **Library** in the sidebar. In layouts with a sidebar footer, look for **Market**.
2. Search for an app and open its details. Check the source and version before choosing **Install**. If prompted for Node.js, open **Settings → Installation environment** and review the download before confirming.
3. Choose **Open** for an installed app that supports it. If DSH asks for a restart, quit and reopen it first.

## Remove

To remove an individual app, use **Uninstall** on its entry when available. To remove App Host itself, close your app views and run the following command in the same profile.

```sh
dsh plugin --profile web remove @hanamesh/dsh-app-host
```

## Compatibility and limits

App Host declares DSH peers from 0.2.0-rc.2 up to, but excluding, 0.3.0-0. This excludes DSH 0.3 prereleases. Use Node.js 24.13.1 or later in the 24.x line. A fresh profile can report missing host peers. Check the DSH version if the library does not appear.

Only one plugin can provide the **Market** tab in **Extension Management**. If DSH Market (`dshmarket`) already provides it, App Host leaves that tab in place.

## Network access

The default catalog is hosted at `market.hanamesh.com`. You can review sources in **Settings → Market catalog sources**. The selected catalog receives your search terms, category and pagination parameters. Opening a HanaMesh listing can send its item ID to the catalog site to retrieve details and popularity figures. Installing software can also contact package registries or download hosts.

<details>
<summary>Installation compatibility for maintainers</summary>

The mandatory release check (不可关闭) in `@hanamesh/release-platform-gate` 0.1.13 covers installer risks including pnpm 11.7.0. For `UNSUPPORTED_DEPENDENCY_SHAPE`, inspect the reported `shape`, `why`, `action` and `contract` fields.

Release candidate notes are in [DSH integration](docs/DSH_INTEGRATION.md#release-candidate-0632).

</details>

## Links and license

[HanaMesh setup guide](https://market.hanamesh.com/en/connect) · [App Host npm manifest](https://registry.npmjs.org/@hanamesh%2Fdsh-app-host/latest) · [License](LICENSE)

App Host code and documentation use the MIT license. Dependencies, including the bundled provision library, retain their own licenses.
