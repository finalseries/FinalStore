# FinalStore

English · [正體中文](README.zh-TW.md)

Start from an app you use now and find open-source software that can take over. Browse by platform or purpose, look up a commercial product, or go through apps one at a time in Explore. Each app page shows who recommended it, its license, versions, and downloads. Download links go straight to GitHub. The site does not store, proxy, or mirror installers.

**[Open FinalStore](https://finalseries.github.io/FinalStore/)** · [中文版](https://finalseries.github.io/FinalStore/zh/)

## Development

You need Node.js 24 or later and npm. If Windows PowerShell blocks npm scripts, use `npm.cmd`.

```sh
npm ci
npm run dev
```

The site runs at http://localhost:3000. `npm run build` exports a static site to `out/`, which any host that serves directory index pages can use. Set `NEXT_PUBLIC_SITE_URL` to the full site address before a production build. The build uses the committed catalog and needs no GitHub token.

### Two languages

English is the main language and has no prefix in its addresses. Traditional Chinese lives under `/zh/`. Both use the same pages in `components/pages/`, and the files in `app/(en)` and `app/(zh)` only choose the language. Write interface text as a pair in the component, `t("English", "中文")`. Shared names are in `lib/labels.ts`.

### Checks

```sh
npm run lint
npm run typecheck
npm test
npm run build
```

CI runs these on every push and pull request.

## Deployment

After a push to `main`, [deploy.yml](.github/workflows/deploy.yml) builds the site and publishes it to GitHub Pages. It also runs after each successful daily data update. The address and base path come from the repository's Pages settings, so run it again after you change the domain.

To host it yourself with Docker:

```sh
docker build --build-arg NEXT_PUBLIC_SITE_URL=https://store.example.com -t finalstore .
docker run -d -p 8080:8080 finalstore
```

Leave off the trailing slash, and rebuild if the address changes. The build needs access to npm and Google Fonts. The container only serves static files with nginx.

### Sign-in (optional)

Sign-in is off by default, and a copy of this site then never contacts another account server. The language a visitor picks and their favorites are saved in their own browser either way.

Set `NEXT_PUBLIC_ACCOUNT_URL` at build time to turn it on, as a build argument in Docker or a repository variable for `deploy.yml`. Forks do not inherit repository variables. The address must be a site that offers the `/app-login` page and `/api/app-login/` routes used in [lib/account.ts](lib/account.ts), and that site decides which addresses may use it. An account keeps only the language.

## Updating the data

The catalog updates every day at 21:17 UTC. To run it yourself, provide a GitHub token that can read public repositories:

```powershell
$env:GITHUB_TOKEN = gh auth token
try { npm.cmd run ingest } finally { Remove-Item Env:GITHUB_TOKEN }
```

Do not save the token in the project. [docs/data.md](docs/data.md) explains the files, both sets of descriptions, listing rules, and how updates handle errors.

## Contributing

[Suggest an app](https://github.com/finalseries/FinalStore/issues/new?template=submit-app.yml) or [report a problem](https://github.com/finalseries/FinalStore/issues/new?template=report-problem.yml). AI helped choose the apps and write the descriptions, so corrections are welcome.

## License

[GNU Affero General Public License v3.0](LICENSE) (AGPL-3.0-only). Third-party code and recommendation data have their own licenses, listed in [NOTICE.md](NOTICE.md).
