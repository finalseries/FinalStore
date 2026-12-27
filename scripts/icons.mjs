// Editorial helper, separate from daily ingest. Run with an owner/repo
// to find candidates. Inspect the artwork before copying a URL to curated.json.
// Use --check to verify every resolved icon in the published catalog.
import { readFileSync } from "node:fs";
import sharp from "sharp";

const headers = { "User-Agent": "open-software-catalog" };
const maxBytes = 1024 * 1024;
const requestOptions = () => ({
  redirect: "error",
  signal: AbortSignal.timeout(15000),
  headers,
});

async function verify(url) {
  const { origin } = new URL(url);
  if (
    ![
      "https://raw.githubusercontent.com",
      "https://avatars.githubusercontent.com",
    ].includes(origin)
  )
    throw Error("Unexpected image host");
  const response = await fetch(url, requestOptions());
  if (!response.ok) throw Error("HTTP " + response.status);
  const chunks = [];
  let size = 0;
  for await (const chunk of response.body) {
    size += chunk.length;
    if (size > maxBytes) throw Error("Icon exceeds 1 MiB");
    chunks.push(chunk);
  }
  let image = Buffer.concat(chunks);
  // Windows ICO can contain a full PNG, as in PhotoDemon.
  if (url.endsWith(".ico")) {
    if (image.readUInt32LE(0) !== 65536) throw Error("Invalid icon header");
    const count = image.readUInt16LE(4);
    let png;
    for (let i = 0; i < count; i++) {
      const entry = 6 + 16 * i;
      if (image[entry] !== image[entry + 1]) throw Error("Non-square ICO");
      const length = image.readUInt32LE(entry + 8);
      const offset = image.readUInt32LE(entry + 12);
      if (image[offset] === 137) png = image.subarray(offset, offset + length);
    }
    if (!png) throw Error("No embedded PNG");
    image = png;
  }
  const { width, height, format } = await sharp(image, {
    limitInputPixels: 16000000,
  }).metadata();
  if (!width || width !== height || width < (format === "svg" ? 12 : 32))
    throw Error("Not a square app icon");
  return width;
}

function score(path, repo) {
  const p = path.toLowerCase();
  if (
    /(^|\/)(tests?|examples?|vendor|samples?|third_party|dev|beta|node_modules|plugins?)\/|symbolic|foreground|background|notification|tray|screenshot|wordmark|banner/.test(
      p,
    )
  )
    return 0;
  const file = p
    .split("/")
    .pop()
    .replace(/\.\w+$/, "");
  let rank =
    file === repo || file.endsWith("." + repo)
      ? 100
      : /^(?:app[-_]?icon|icon|app[-_]?logo|logo|ic_launcher|launcher_icon|favicon|apple-touch-icon)(?:[-_.@]?\d+x?\d*)?$/.test(
            file,
          )
        ? 80
        : /icon|logo|launcher|favicon/.test(file)
          ? 45
          : 0;
  if (
    /appiconset|\/apps\/|src-tauri\/icons|fastlane|mipmap-xxxhdpi|build\/icon/.test(
      p,
    )
  )
    rank += 30;
  if (!rank) return 0;
  if (/512|256|192|128|1024|xxxhdpi|\.svg$/.test(p)) rank += 15;
  return rank;
}

async function find(id) {
  if (!/^[\w-]+\/[\w.-]+$/.test(id) || /\/\.{1,2}$/.test(id))
    throw Error("Usage: node scripts/icons.mjs owner/repo | --check");
  const options = requestOptions();
  if (process.env.GITHUB_TOKEN)
    options.headers = {
      ...headers,
      Authorization: "Bearer " + process.env.GITHUB_TOKEN,
    };
  const response = await fetch(
    "https://api.github.com/repos/" + id + "/git/trees/HEAD?recursive=1",
    options,
  );
  if (!response.ok) throw Error("Repository tree HTTP " + response.status);
  const { tree, truncated } = await response.json();
  if (truncated) console.warn("GitHub truncated this tree");
  const repo = id.split("/")[1].toLowerCase();
  const candidates = tree
    .filter(
      (f) =>
        f.size > 0 &&
        f.size <= maxBytes &&
        /\.(png|svg|webp|jpe?g|ico)$/i.test(f.path),
    )
    .map(({ path }) => ({ path, rank: score(path, repo) }))
    .filter((f) => f.rank)
    .sort((a, b) => b.rank - a.rank || a.path.length - b.path.length);
  for (const { path } of candidates.slice(0, 12)) {
    const url =
      "https://raw.githubusercontent.com/" +
      id +
      "/HEAD/" +
      path.split("/").map(encodeURIComponent).join("/");
    try {
      console.log(await verify(url), url);
    } catch (error) {
      console.warn(path, error.message);
    }
  }
}

async function check() {
  const { apps } = JSON.parse(readFileSync("data/catalog.json", "utf8"));
  const urls = [...new Set(apps.map((app) => app.icon).filter(Boolean))];
  const total = urls.length;
  let failures = 0;
  async function worker() {
    while (urls.length) {
      const url = urls.pop();
      try {
        await verify(url);
      } catch (error) {
        console.error(url, error.message);
        failures++;
      }
    }
  }
  await Promise.all([worker(), worker(), worker()]);
  console.log("Checked", total, "unique icons. Failed", failures);
  if (failures) process.exitCode = 1;
}

if (process.argv[2] === "--check") await check();
else await find(process.argv[2] ?? "");
