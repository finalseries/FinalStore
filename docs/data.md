# Catalog data

English | [繁體中文](data.zh-TW.md)

FinalStore is a static site. GitHub Actions updates `data/catalog.json` daily. The site builds every page from that file. Download links go directly to each project's GitHub release. FinalStore never hosts or proxies installers.

## Files

| File | Contents | How to update it |
|---|---|---|
| `data/curated/<category>.json` | Apps, categories, platforms, descriptions in both languages, and products each app can replace | Edit the category file |
| `data/products.json` | Products, search aliases, and a short description of each product in both languages | Edit by hand |
| `data/catalog.json` | Complete catalog for the site | Run `npm run ingest` |
| `data/stars.json` | Daily star counts for the seven-day change | Run `npm run ingest` |
| `data/aliases.json` | Old repository names, including names used by recommendation sources, mapped to current names | Ingest follows GitHub redirects |
| `data/first-listed.json` | Date each app first appeared, even if later removed | Ingest fills in missing dates |
| `data/tags.json` | Tag IDs, labels in both languages, and GitHub topic aliases | Edit by hand |
| `data/tag-supplements.json` | Extra tag IDs for features missing from a project's topics | Verify features and edit by hand |
| `data/guides.json` | hiwiki article titles, links, and related repositories | Check each link by hand |
| `data/hellogithub.json`, `data/ruanyifeng.json` | Repositories featured in each issue, keyed by issue number | Ingest adds new issues |
| `data/openalternative.json` | OpenAlternative names that differ from ours, or `null` for unrelated products with the same name | Verify each match by hand |

## Write both versions

English (`en`) is the default. Traditional Chinese (`zh`) uses the original field names. Include both languages in the same record.

| Field | Traditional Chinese | English | English guidelines |
|---|---|---|---|
| Name | `name` | `nameEn` | Add only if the name is in Chinese. Use the English name or a transliteration. |
| Tagline | `tagline` | `taglineEn` | Write one unique line of 12 to 70 characters about what people can do. Leave off the final punctuation. |
| Summary | `summary` | `summaryEn` | Use 110 to 360 characters. Name the app in the first sentence. Use `nameEn` if there is one. |
| Product type | `kind` | `kindEn` | Use a few lowercase words, such as `cloud photo library`. Keep names and acronyms capitalized. |
| Tag label | `label` | `labelEn` | Use sentence case, as in `Note-taking` or `Markdown`. |

Use plain American English. Avoid sales language, long dashes, and Han characters in the English fields.

The [stored types](../lib/catalog/types.ts) keep both versions in `data/catalog.json`. Pages read the [catalog](../lib/catalog/index.ts) with the language first, as in `getApp("en", "immich-app", "immich")`. Only the selected copy goes to the browser. English pages omit product aliases and GitHub descriptions containing Han characters, along with Chinese hiwiki articles. Each language uses its own label for a periodical and keeps the same issue number and link.

## Add or edit an app

1. Pick one [primary category](../lib/catalog/types.ts). Edit its JSON array, such as `data/curated/ai.json`. The app's `category` must match the filename without its extension. When moving an app, remove the old entry.
2. Check the name, license, platforms, and features against the project's website or README. Treat suggestions about categories and platforms as starting points. If the app replaces a new product, add that product to `data/products.json` with a unique `slug` first.
3. Run `npm test`. After combining changes across categories, have one person set the `GITHUB_TOKEN` environment variable to a token with read access to public repositories and run `npm run ingest`. Keep the token out of the data and the repository. Run the tests again and review the generated changes.

## How recommendations match apps

- Awesome Selfhosted supplies a source code URL for each project. For OpenAlternative, the importer reads its GitHub list and compares names without regard to case, spaces, periods, underscores, or hyphens. Check possible mismatches against the project's website or repository before updating the name map.
- HelloGitHub uses redirect links for featured projects. For Ruan Yifeng's Weekly, the importer checks numbered items under tools, software, or resources. The title must link to a GitHub repository. If it links only to the project's website, verify the match before adding the repository to that issue by hand. Skip news, contributor links, and passing mentions.
- Each day, the importer checks both publications' file lists and downloads only new issues. It updates each cache after all new issues for that source pass validation. For a correction to an older issue, check the original and edit the cached entry. Store only issue numbers and lowercase `owner/repo` IDs. The importer builds links from filenames.
- Matching includes past and current repository names. Duplicate links count once. An app can appear in several issues, but each publication counts as one source.

## How updates work

- The first group of apps uses the date of the first Git commit that listed each app. Later entries use the date of first import in Taiwan. Renames and merges keep the earliest date.
- GitHub supplies the main programming language. Each app gets up to six tags from known topics and manual additions. Combine synonyms and skip platform names, programming languages, and generic terms. Leave the list empty if no tag fits.
- The importer requests up to 25 repositories at a time. It keeps up to ten releases, newest first, including GitHub's designated latest release. It skips drafts and records each tag, publication date, link, and prerelease status. Only the latest release gets a list of downloads.
- If a source or a request fails, the importer keeps the previous records when available. If more than 10% of apps lack valid data, it stops before writing.
- The importer follows renames, combines duplicates, and logs the removal of archived repositories.
- Treat all fetched text as untrusted. Use HTTPS links only. Downloads must point to releases on `github.com`.
- Leave unknown values empty. Never estimate them.

## What qualifies

- Projects must have an open-source license and active maintainers.
- List an app as an alternative only if it can do the main job of the product it replaces.
- Write both descriptions in your own words using the project README. Explain what the app is, what it does, and any limits.
- Exclude piracy tools and software primarily intended for illegal activity.
- HelloGitHub's license prohibits adaptations. Record only the issue number and link. Do not copy or rephrase its descriptions.
