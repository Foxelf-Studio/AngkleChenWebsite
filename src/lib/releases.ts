/**
 * 构建时从 GitHub Releases 取最新版本号 —— /apps 卡片上的版本号不再手填。
 *
 * 【为什么是「构建时」而不是「浏览器端」】
 *   浏览器端抓取会在页面上先显示旧值、再跳变成新值 —— 一帧可见的闪烁。
 *   本项目对这类视觉瑕疵零容忍（历史上为一帧模糊跳出修过三轮），
 *   所以宁可让数据有「构建周期」的延迟，也不让页面闪。
 *   代价：版本号的新鲜度取决于**重建频率**，由
 *   `.github/workflows/refresh-releases.yml` 定时打 Cloudflare Deploy Hook 触发。
 *
 * 【为什么不新增 frontmatter 字段】
 *   直接从既有的 `downloadUrl` 解析 `github.com/<owner>/<repo>`。
 *   好处：内容文件一个字不用改，TinaCMS 的 schema 也不用动，
 *   以后加软件只要把 downloadUrl 填成 releases 页地址就自动生效。
 *
 * 【失败策略：绝不阻塞构建】
 *   GitHub 挂了 / 限流 / 超时 / 不是 GitHub 链接 → 一律回退到
 *   markdown 里手填的 `version`。构建永远成功，最坏情况就是版本号旧一点。
 *   这就是保留 `version` 字段的唯一作用 —— 它是兜底值，不是主数据源。
 *
 * 【限流】
 *   未认证：60 次/小时/IP。本站目前 4 个指向 GitHub 的软件 = 4 次请求
 *   （FeDrop 还没发版、downloadUrl 留空，不请求），构建频率极低，够用。
 *   若将来软件变多或构建频繁，在 Cloudflare 环境变量里加 `GITHUB_TOKEN`
 *   （只需 public_repo 读权限）即可提到 5000 次/小时。代码已支持。
 */

const TIMEOUT_MS = 6000;

/**
 * 版本号统一成 `v` 前缀。
 * 各仓库的 tag 写法不统一（WraivePlus 用 `1.3.2`，其余用 `v1.0.3`），
 * 而卡片上既有软件都是 `v` 开头 —— 不做归一就会新旧两种风格混排。
 * 只给「纯数字开头」的 tag 补前缀，非版本形态的 tag 原样保留。
 */
export function normalizeTag(tag: string): string {
  const t = tag.trim();
  return /^\d/.test(t) ? `v${t}` : t;
}

/** 同一仓库在一次构建里只请求一次（多个软件可能指向同一 repo） */
const cache = new Map<string, Promise<string | null>>();

/**
 * 从 downloadUrl 解析 owner/repo。
 * 支持这些形态：
 *   https://github.com/Owner/Repo
 *   https://github.com/Owner/Repo/releases
 *   https://github.com/Owner/Repo/releases/tag/v1.0.0
 *   https://github.com/Owner/Repo.git
 * 非 github.com 的链接返回 null。
 */
export function parseRepo(url: string): { owner: string; repo: string } | null {
  if (!url) return null;
  const m = url.match(/github\.com\/([^/?#]+)\/([^/?#]+)/i);
  if (!m) return null;
  const owner = m[1];
  const repo = m[2].replace(/\.git$/i, "");
  if (!owner || !repo) return null;
  return { owner, repo };
}

async function fetchLatestTag(owner: string, repo: string): Promise<string | null> {
  const key = `${owner}/${repo}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const task = (async (): Promise<string | null> => {
    const url = `https://api.github.com/repos/${owner}/${repo}/releases/latest`;
    const headers: Record<string, string> = {
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "AngkleChenWebsite-build",
    };
    // 可选：配置后把限额从 60/h 提到 5000/h。没配也能跑。
    // 用可选链是因为 `import.meta.env` 只在 Vite/Astro 构建里存在；
    // 直接用裸 node 跑本文件（写测试时）它是 undefined。
    const token = import.meta.env?.GITHUB_TOKEN || process.env.GITHUB_TOKEN;
    if (token) headers.Authorization = `Bearer ${token}`;

    const ac = new AbortController();
    const timer = setTimeout(() => ac.abort(), TIMEOUT_MS);
    try {
      const res = await fetch(url, { headers, signal: ac.signal });
      if (!res.ok) {
        // 404 = 该仓库还没有正式发行版；403/429 = 限流。都属正常回退场景，不报错。
        console.warn(
          `[releases] ${key} → HTTP ${res.status}，回退到 markdown 里的 version`
        );
        return null;
      }
      const data = (await res.json()) as { tag_name?: string; prerelease?: boolean; draft?: boolean };
      if (data.draft || data.prerelease) {
        console.warn(`[releases] ${key} → 最新一条是 draft/prerelease，回退`);
        return null;
      }
      const tag = typeof data.tag_name === "string" ? data.tag_name.trim() : "";
      return tag || null;
    } catch (err) {
      const reason = err instanceof Error ? err.message : String(err);
      console.warn(`[releases] ${key} → 请求失败（${reason}），回退到 markdown 里的 version`);
      return null;
    } finally {
      clearTimeout(timer);
    }
  })();

  cache.set(key, task);
  return task;
}

/**
 * 给一批 app 补上「线上真实版本号」。
 * 返回新的数组，不修改入参；`version` 字段取到的值优先，取不到保持原值。
 * `versionSource` 仅供构建日志排查用，不进页面。
 */
export async function withLatestVersions<
  T extends { data: { version: string; downloadUrl: string } }
>(apps: T[]): Promise<Array<T & { versionSource: "github" | "fallback" }>> {
  return Promise.all(
    apps.map(async (app) => {
      const parsed = parseRepo(app.data.downloadUrl);
      if (!parsed) {
        return { ...app, versionSource: "fallback" as const };
      }
      const tag = await fetchLatestTag(parsed.owner, parsed.repo);
      if (!tag) {
        return { ...app, versionSource: "fallback" as const };
      }
      return {
        ...app,
        data: { ...app.data, version: normalizeTag(tag) },
        versionSource: "github" as const,
      };
    })
  );
}
