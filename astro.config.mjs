import { defineConfig } from 'astro/config';

// 目标：GitHub Pages，仓库名 Tupo-Xiaoman.github.io（= 用户主页仓库）
// 这种情况下站点直接挂在根路径，不需要 base。
// 如果以后改成普通仓库 <user>/<repo>，再加 base: '/<repo>'，并把站内链接套 BASE_URL。
export default defineConfig({
  site: 'https://tupo-xiaoman.github.io',
  // 品牌设计和海报并进了「平面设计」；旧链接（收藏、外链）跳到新页对应分区
  redirects: {
    '/work/identity': '/work/graphic/#identity',
    '/work/poster': '/work/graphic/#posters',
    '/work/tiktok': '/work/social/',
  },
  build: {
    // 把 CSS 直接内联进 HTML：消除「部署窗口期 HTML 引用了已被删除的哈希 CSS」导致的裸页
    inlineStylesheets: 'always',
  },
  // 开发工具条会挡住页脚，关掉
  devToolbar: { enabled: false },
  // 让手机通过临时隧道（trycloudflare）访问本地预览时不被 Vite 拒掉
  vite: {
    server: { host: true, allowedHosts: ['.trycloudflare.com'] },
    preview: { host: true, allowedHosts: ['.trycloudflare.com'] },
  },
});
