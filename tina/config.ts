import { defineConfig } from "tinacms";

// 部署到 Cloudflare Pages 时用 HEAD 环境变量确定分支
const branch =
  process.env.HEAD || process.env.VERCEL_GIT_COMMIT_REF || "main";

export default defineConfig({
  branch,
  // 留空 = local mode（本地可视化编辑，直接写回文件，无需 Tina Cloud）
  clientId: process.env.TINA_CLIENT_ID || null,
  token: process.env.TINA_TOKEN || null,
  build: {
    outputFolder: "admin",
    publicFolder: "public",
  },
  media: {
    tina: {
      mediaRoot: "uploads",
      publicFolder: "public",
    },
  },
  schema: {
    collections: [
      {
        name: "posts",
        label: "文章",
        path: "src/content/posts",
        format: "md",
        fields: [
          {
            type: "string",
            name: "title",
            label: "标题",
            isTitle: true,
            required: true,
          },
          {
            type: "datetime",
            name: "date",
            label: "发布日期",
            required: true,
          },
          {
            type: "string",
            name: "tags",
            label: "标签",
            list: true,
            ui: {
              component: "tags",
            },
          },
          {
            type: "string",
            name: "excerpt",
            label: "摘要",
            ui: {
              component: "textarea",
            },
          },
          {
            type: "rich-text",
            name: "body",
            label: "正文",
            isBody: true,
          },
        ],
      },
      {
        name: "apps",
        label: "陈叔叔的软件",
        path: "src/content/apps",
        format: "md",
        fields: [
          {
            type: "string",
            name: "name",
            label: "名称",
            isTitle: true,
            required: true,
          },
          {
            type: "string",
            name: "icon",
            label: "图标（emoji，没有 Logo 时兜底）",
            description: "有 Logo 图片时这个不显示；只在 Logo 留空时当占位图标用。",
          },
          {
            type: "image",
            name: "logo",
            label: "Logo 图片",
            description:
              "程序图标，建议 256×256 的 PNG。填了就显示图片；留空才退回上面的 emoji 图标。",
          },
          {
            type: "number",
            name: "order",
            label: "排序",
            description: "数字越小越靠前；相同则按文件名顺序。",
          },
          {
            type: "string",
            name: "version",
            label: "版本（兜底值）",
            description:
              "⚠️ 这里改的数字**通常不会显示**。/apps 的版本号在构建时自动从 GitHub Releases 抓取，以那边为准。这里只在抓取失败（网络/限流/仓库无发行版）时兜底。想让版本号更新，去 GitHub 发 Release。",
          },
          {
            type: "string",
            name: "tag",
            label: "分类",
          },
          {
            type: "string",
            name: "platforms",
            label: "适用平台",
            list: true,
            description: "可多选，例如 Windows、安卓",
            ui: {
              component: "tags",
            },
            options: ["Windows", "Wear OS", "安卓", "macOS", "Linux", "iOS", "Web"],
          },
          {
            type: "string",
            name: "description",
            label: "简介",
            ui: {
              component: "textarea",
            },
          },
          {
            type: "string",
            name: "downloadUrl",
            label: "下载链接",
            description: "填写后「下载」按钮会变成可点击的链接；留空则显示「敬请期待」",
          },
        ],
      },
      {
        name: "resources",
        label: "资源（外链）",
        path: "src/content/resources",
        format: "md",
        fields: [
          {
            type: "string",
            name: "title",
            label: "网站名称",
            isTitle: true,
            required: true,
          },
          {
            type: "string",
            name: "description",
            label: "简介",
            ui: {
              component: "textarea",
            },
          },
          {
            type: "string",
            name: "url",
            label: "网址",
            required: true,
            description: "点击卡片会新窗口打开这个地址",
          },
          {
            type: "string",
            name: "tag",
            label: "分类标签",
          },
          {
            type: "number",
            name: "order",
            label: "排序",
            description: "数字越小越靠前",
          },
        ],
      },
      {
        name: "about",
        label: "关于与站点",
        path: "src/content/about",
        format: "md",
        fields: [
          {
            type: "string",
            name: "siteTitle",
            label: "站点标题",
          },
          {
            type: "string",
            name: "siteSubtitle",
            label: "站点副标题",
            ui: {
              component: "textarea",
            },
          },
          {
            type: "string",
            name: "heroName",
            label: "主页大标题里的名字",
            description: "显示为「你好，我是 XXX。」，例如：陈叔叔",
          },
          {
            type: "string",
            name: "heroCta",
            label: "主页按钮文字",
            description: "例如：看看我做的软件 →",
          },
          {
            type: "string",
            name: "heroCtaLink",
            label: "主页按钮链接",
            description: "例如：/apps",
          },
          {
            type: "string",
            name: "appsTitle",
            label: "软件页标题",
            description: "/apps 页面顶部的大标题",
          },
          {
            type: "string",
            name: "appsIntro",
            label: "软件页介绍",
            description: "/apps 页面标题下方的说明文字",
            ui: {
              component: "textarea",
            },
          },
          {
            type: "string",
            name: "email",
            label: "邮箱",
          },
          {
            type: "string",
            name: "github",
            label: "GitHub",
          },
          {
            type: "string",
            name: "footerNote",
            label: "页脚底部提示",
            description:
              "全站页脚最底部、版权右侧那行小字。留空则不显示。",
          },
          {
            type: "rich-text",
            name: "body",
            label: "关于页正文",
            isBody: true,
          },
        ],
      },
    ],
  },
});
