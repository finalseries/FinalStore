import { z } from "zod";

export const repoPattern = /^[a-z0-9][a-z0-9-]*\/(?!\.{1,2}$)[\w.-]+$/i;
const count = z.number().int().nonnegative();
const asset = z.object({
  name: z.string(),
  size: count,
  downloadUrl: z.string(),
  downloadCount: count,
  digest: z.string().nullable(),
});
const assetPage = z.object({
  nodes: z.array(asset),
  pageInfo: z.object({
    hasNextPage: z.boolean(),
    endCursor: z.string().nullable(),
  }),
});
const facts = z.object({
  nameWithOwner: z.string().regex(repoPattern),
  isArchived: z.boolean(),
  description: z.string().nullable(),
  homepageUrl: z.string().nullable(),
  pushedAt: z.iso.datetime(),
  stargazerCount: count,
  licenseInfo: z.object({ spdxId: z.string().nullable() }).nullable(),
  owner: z.object({ __typename: z.string(), avatarUrl: z.string() }),
  primaryLanguage: z.object({ name: z.string() }).nullable(),
  repositoryTopics: z.object({
    nodes: z.array(z.object({ topic: z.object({ name: z.string() }) })),
  }),
  releases: z.object({
    nodes: z.array(
      z.object({
        tagName: z.string(),
        publishedAt: z.iso.datetime().nullable(),
        url: z.string(),
        isDraft: z.boolean(),
        isPrerelease: z.boolean(),
      }),
    ),
  }),
  latestRelease: z
    .object({
      id: z.string(),
      tagName: z.string(),
      publishedAt: z.iso.datetime(),
      url: z.string(),
      isPrerelease: z.boolean(),
      releaseAssets: assetPage,
    })
    .nullable(),
});
export type Facts = z.infer<typeof facts>;
export type FileInfo = z.infer<typeof asset>;

const pageFields =
  "nodes { name size downloadUrl downloadCount digest } pageInfo { hasNextPage endCursor }";
const fragment = `fragment Facts on Repository {
  nameWithOwner isArchived description homepageUrl pushedAt stargazerCount
  licenseInfo { spdxId } owner { __typename avatarUrl } primaryLanguage { name }
  repositoryTopics(first:15) { nodes { topic { name } } }
  releases(first:10, orderBy:{field:CREATED_AT,direction:DESC}) {
    nodes { tagName publishedAt url isDraft isPrerelease }
  }
  latestRelease {
    id tagName publishedAt url isPrerelease
    releaseAssets(first:100) { ${pageFields} }
  }
}`;

interface ResponseData {
  data?: Record<string, unknown>;
  errors?: { type?: string; path?: string[] }[];
}

async function request(query: string): Promise<ResponseData> {
  const response = await fetch("https://api.github.com/graphql", {
    method: "POST",
    redirect: "error",
    signal: AbortSignal.timeout(25000),
    headers: {
      "User-Agent": "open-software-catalog",
      Authorization: "Bearer " + process.env.GITHUB_TOKEN,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ query }),
  });
  if (!response.ok) throw Error("GraphQL HTTP " + response.status);
  return response.json();
}

export async function fetchFacts(repos: string[], send = request) {
  const result = new Map<string, Facts>();
  async function batch(names: string[]): Promise<void> {
    const fields = names.map((repo, i) => {
      if (!repoPattern.test(repo)) throw Error("Invalid repo " + repo);
      const [owner, name] = repo.split("/");
      return `r${i}:repository(owner:"${owner}",name:"${name}",followRenames:true){...Facts}`;
    });
    let response;
    try {
      response = await send("query {" + fields.join(" ") + "} " + fragment);
    } catch (error) {
      console.warn(
        "Batch failed",
        names,
        error instanceof Error ? error.message : "request failed",
      );
      return;
    }
    const { data, errors = [] } = response;
    if (
      errors.some((e) => e.type === "RESOURCE_LIMITS_EXCEEDED") &&
      names.length > 1
    ) {
      const half = Math.ceil(names.length / 2);
      await batch(names.slice(0, half));
      await batch(names.slice(half));
      return;
    }
    for (const [i, repo] of names.entries()) {
      const alias = "r" + i;
      const parsed = facts.safeParse(data?.[alias]);
      if (
        !parsed.success ||
        errors.some((e) => !e.path?.length || e.path[0] === alias)
      ) {
        console.warn(
          "Missing data",
          repo,
          errors[0]?.type ?? parsed.error?.issues[0]?.path,
        );
        continue;
      }
      const release = parsed.data.latestRelease;
      if (release) {
        const files = release.releaseAssets;
        const seen = new Set<string>();
        try {
          while (files.pageInfo.hasNextPage) {
            const cursor = files.pageInfo.endCursor;
            if (!cursor || seen.has(cursor))
              throw Error("Invalid asset cursor");
            seen.add(cursor);
            const page =
              await send(`query { node(id:${JSON.stringify(release.id)}) {
              ... on Release { releaseAssets(first:100,after:${JSON.stringify(cursor)}) { ${pageFields} } }
            }}`);
            if (page.errors?.length) throw Error("Missing asset page");
            const next = z
              .object({ releaseAssets: assetPage })
              .parse(page.data?.node).releaseAssets;
            files.nodes.push(...next.nodes);
            files.pageInfo = next.pageInfo;
          }
        } catch {
          console.warn("Incomplete asset list", repo);
          continue;
        }
      }
      result.set(repo.toLowerCase(), parsed.data);
    }
  }
  for (let i = 0; i < repos.length; i += 25)
    await batch(repos.slice(i, i + 25));
  return result;
}
