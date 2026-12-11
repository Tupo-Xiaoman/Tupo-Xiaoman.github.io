/**
 * 首页「PRACTICE / 在做什么」区。一行一个方向：大字英文 + 小字中文 + 一句说明。
 * 文案按「它是什么」写，不写具体作品名。
 * `img` 用于悬停时在右侧浮现的代表图。
 */
export type Practice = {
  no: string;
  en: string;
  cn: string;
  note: string;
  href: string;
  img: string;
};

// 顺序和 Work 目录保持一致：工具、自媒体、平面、影像、交互、游戏
export const practice: Practice[] = [
  {
    no: '01',
    en: 'Tools',
    cn: '工具与插件',
    note: '给自己天天用的软件做插件和皮肤',
    href: '/work/tools/',
    img: '/images/tools/assets-gallery-design.webp',
  },
  {
    no: '02',
    en: 'Social',
    cn: '自媒体',
    note: '抖音签约作者 · 4 万粉丝 · Build in Public',
    href: '/work/social/',
    img: '/images/social/creator.webp',
  },
  {
    no: '03',
    en: 'Graphic',
    cn: '平面设计',
    note: '字标 · 文创 · 18 张印刷稿',
    href: '/work/graphic/',
    img: '/images/identity/lumin.webp',
  },
  {
    no: '04',
    en: 'AI Film',
    cn: 'AI 影像',
    note: '生成 → 分镜 → 剪辑 → 调色',
    href: '/work/film/',
    img: '/images/film/mv-winter.webp',
  },
  {
    no: '05',
    en: 'Product UI',
    cn: '交互设计',
    note: '双端联动 · 手势与反馈分开设计',
    href: '/work/ui/',
    img: '/images/ui/weather.webp',
  },
  {
    no: '06',
    en: 'Game',
    cn: '游戏开发',
    note: '浏览器里就能玩的小游戏',
    href: '/work/game/',
    img: '/images/game/moyu.webp',
  },
];
