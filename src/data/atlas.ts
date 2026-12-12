// 创作星图的唯一数据源：加作品就在这儿加一行。
//
// 字段：
//   title  完整标题（图例第一行）
//   short  canvas 上写的短名
//   date   完成日期 YYYY-MM-DD —— 星点按这一天落在一年那一圈上
//          没有确切日期就填月份 15 号（YYYY-MM-15），别编具体日子
//   href   点星星去的地方
//   cat    类目短名（图例第二行）
//   ann    是否在图例里写出来（默认 true）。作品多了以后，只给代表作留 true
//   year   年份（图例里的 2026）
export type AtlasWork = {
  title: string;
  short: string;
  date: string;
  href: string;
  cat: string;
  year?: string;
  ann?: boolean;
};

// 日期取自素材文件的最后修改时间，不是编的
// AI 影像三条（苏轼 / 此心光明 / 再等冬天）在星图上合成一颗「Vibe 视频」，取最后完成那条的日子；
// 只是星图上合并，作品分类里还叫 AI Film / AI 影像
export const atlasWorks: AtlasWork[] = [
  { title: '不偏书签', short: '不偏书签', date: '2026-10-24', href: '/work/graphic/#bupian', cat: 'Graphic' },
  { title: '定风波 · 琵琶行 · 古诗海报', short: '古诗海报', date: '2026-10-28', href: '/work/graphic/#posters', cat: 'Graphic' },
  { title: '明序工作室 LUMIN', short: '明序 LUMIN', date: '2026-11-13', href: '/work/graphic/#identity', cat: 'Graphic' },
  { title: '枕边气象站', short: '枕边气象站', date: '2026-11-13', href: '/work/ui-weather-station/', cat: 'Product UI' },
  { title: '无声桥', short: '无声桥', date: '2026-11-17', href: '/work/ui/', cat: 'Product UI' },
  { title: '摸鱼接接乐', short: '摸鱼接接乐', date: '2026-11-18', href: '/work/game/', cat: 'Game' },
  // 竹林古寺先隐藏
  // { title: '竹林古寺', short: '竹林古寺', date: '2026-11-19', href: '/work/game/', cat: 'Game' },
  { title: 'Vibe 视频 · 苏轼 / 此心光明 / 再等冬天', short: 'Vibe 视频', date: '2026-11-22', href: '/work/film/', cat: 'AI Film' },
  { title: 'Grok Bot Meetup · 南京', short: 'Meetup 南京', date: '2026-12-05', href: '/work/social/', cat: 'Social' },
  { title: 'Assets Gallery · 侧栏素材库', short: '素材库', date: '2026-12-07', href: '/work/tools/#assets-gallery', cat: 'Tools' },
  { title: 'Tupo-Neo-Brutal · Orca 皮肤', short: 'Neo-Brutal', date: '2026-12-10', href: '/work/tools/#neo-brutal', cat: 'Tools' },
];
