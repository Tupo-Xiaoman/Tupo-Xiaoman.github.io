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
export const atlasWorks: AtlasWork[] = [
  { title: '枕边气象站', short: '枕边气象站', date: '2026-11-13', href: '/work/ui/', cat: 'Product UI' },
  { title: '此心光明 · 王阳明', short: '此心光明', date: '2026-11-14', href: '/work/film/', cat: 'AI Film' },
  // 竹林古寺先隐藏
  // { title: '竹林古寺', short: '竹林古寺', date: '2026-11-19', href: '/work/game/', cat: 'Game' },
  { title: '再等冬天', short: '再等冬天', date: '2026-11-22', href: '/work/film/', cat: 'AI Film' },
  { title: 'Assets Gallery · 侧栏素材库', short: '素材库', date: '2026-12-07', href: '/work/tools/', cat: 'Tools' },
  { title: 'Paper & Ink · 纸墨皮肤', short: '纸墨皮肤', date: '2026-12-08', href: '/work/tools/', cat: 'Tools' },
];
