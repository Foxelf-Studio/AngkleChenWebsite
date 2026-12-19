import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

const posts = defineCollection({
  loader: glob({ base: "./src/content/posts", pattern: "**/*.md" }),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    tags: z.array(z.string()).default([]),
    excerpt: z.string().default(""),
  }),
});

const apps = defineCollection({
  loader: glob({ base: "./src/content/apps", pattern: "**/*.md" }),
  schema: z.object({
    name: z.string(),
    /* 图标（emoji）：仅在没填 logo 时兜底显示 */
    icon: z.string().default("📦"),
    /* Logo 图片路径（public 下的绝对路径，例如 /uploads/apps/wraive-plus.png）。
       有值就显示图片，没值才退回 emoji 图标。 */
    logo: z.string().default(""),
    /* 卡片排序：数字小的排前面；相同则保持文件名顺序 */
    order: z.number().default(0),
    version: z.string().default(""),
    tag: z.string().default(""),
    platforms: z.array(z.string()).default([]),
    description: z.string().default(""),
    downloadUrl: z.string().default(""),
  }),
});

/* 资源页（/resource）的外链收藏：一条 = 一个站点 */
const resources = defineCollection({
  loader: glob({ base: "./src/content/resources", pattern: "**/*.md" }),
  schema: z.object({
    title: z.string(),
    description: z.string().default(""),
    url: z.string(),
    tag: z.string().default(""),
    order: z.number().default(0),
  }),
});

const about = defineCollection({
  loader: glob({ base: "./src/content/about", pattern: "**/*.md" }),
  schema: z.object({
    siteTitle: z.string().default("陈叔叔的奇幻空间"),
    siteSubtitle: z.string().default(""),
    heroName: z.string().default("陈叔叔"),
    heroCta: z.string().default("看看我做的软件 →"),
    heroCtaLink: z.string().default("/apps"),
    appsTitle: z.string().default("陈叔叔的软件"),
    appsIntro: z.string().default("这些年随手做的小工具，全部免费、无广告、本地优先。如果喜欢，欢迎来文章里留言告诉我。"),
    email: z.string().default(""),
    github: z.string().default(""),
    /* 页脚最底部那行浏览器提示（2026-10-24 新增）。
       默认值写成和 about.md 一致 —— 万一哪天 about.md 少了这个字段，
       页面仍然有这句提示，不会突然消失。想彻底隐藏就把它设成空字符串。 */
    footerNote: z
      .string()
      .default("建议使用 Edge、Chrome 浏览器访问，避免显示异常。"),
  }),
});

export const collections = { posts, apps, resources, about };
