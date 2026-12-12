/**
 * 作品大类：和 F:\学校\个人作品集图片 下的文件夹一一对应。
 * status = 'open' 表示这一类已经能点进去看；'soon' 先占位，别做成死链。
 * 每个 open 的类都要在 src/pages/work/ 下有同名页面。
 */
export type Category = {
  no: string;
  slug: string;
  en: string;
  cn: string;
  count: number;
  status: 'open' | 'soon';
  /** true = 先不上站（数据留着，页面临时摘掉） */
  hidden?: boolean;
  blurb?: string;
  /** 目录行右侧的读数；不填就显示件数 */
  meta?: string;
};

export const categories: Category[] = [
  {
    no: '01',
    slug: 'tools',
    en: 'Tools',
    cn: '工具与插件',
    count: 2,
    status: 'open',
    blurb: '给 Orca 做的两样东西：侧栏素材库插件，和一套 Tupo-Neo-Brutal 拼贴皮肤。',
  },
  {
    no: '02',
    slug: 'social',
    en: 'Social',
    cn: '自媒体',
    count: 5,
    status: 'open',
    meta: 'Douyin · X',
    blurb: '抖音签约作者，4 万粉丝；另有一个 Build in Public 号和 X。',
  },
  {
    no: '03',
    slug: 'graphic',
    en: 'Graphic',
    cn: '平面设计',
    count: 21,
    status: 'open',
    blurb: '品牌字标与文创，加 18 张印刷海报，一页里分区跳着看。',
  },
  {
    no: '04',
    slug: 'film',
    en: 'AI Film',
    cn: 'AI 影像',
    count: 3,
    status: 'open',
    blurb: '王阳明、苏轼、一支 MV。竖着滚的片盘。',
  },
  {
    no: '05',
    slug: 'ui',
    en: 'Product UI',
    cn: '交互设计',
    count: 2,
    status: 'open',
    blurb: '双端联动与一条可以拖的对比线。',
  },
  {
    no: '06',
    slug: 'game',
    en: 'Game',
    cn: '游戏开发',
    count: 1,
    status: 'open',
    blurb: '一个能直接在浏览器里玩的小游戏。',
  },
  // 特效类先收起：页面临时在 src/_hidden/vfx.astro，数据和单件作品都还在。
  {
    no: '07',
    slug: 'vfx',
    en: '3D & VFX',
    cn: '特效',
    count: 3,
    status: 'open',
    hidden: true,
    blurb: '粒子、体积、角色渲染。会跟着鼠标歪的一面墙。',
  },
];
