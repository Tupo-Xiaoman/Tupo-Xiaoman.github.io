// Work 页「总览」：每行一件，在四列里跳着放（参考 ansyn.me/work 的方格纸排法）。
// 加作品 = 加一行；顺序就是从上到下的顺序，别让同一类连着出现。
//
// 字段：
//   title  名字（标签条左边，大写等宽）
//   kind   类型（标签条右边，英文，如 'TOOLS / ORCA PLUGIN'）
//   cat    所属大类 slug（决定拼贴风下垫纸的颜色）
//   cover  封面编号：public/images/overview/<cover>-tech.webp（黑蓝）和 <cover>-collage.webp（拼贴）
//          两套封面是用同一个模板出的（模板在仓库外的 shots/tmp/ov-cover/cover.html），
//          黑蓝 = 技术风取景框 + 读数；拼贴 = 牛皮纸 + 拍立得 + 胶带 + 贴纸。加作品要两张都出。
//   href   点进去的地方
export type OverviewWork = {
  title: string;
  kind: string;
  cat: string;
  cover: string;
  href: string;
};

export const overviewWorks: OverviewWork[] = [
  { title: 'Assets Gallery', kind: 'Tools / Orca plugin', cat: 'tools', cover: '01', href: '/work/tools/#assets-gallery' },
  { title: '0 → 4 万粉丝', kind: 'Social / Douyin', cat: 'social', cover: '02', href: '/work/social/' },
  { title: '再等冬天', kind: 'AI Film / MV', cat: 'film', cover: '03', href: '/work/film/' },
  { title: '枕边气象站', kind: 'Product UI / Desk + watch', cat: 'ui', cover: '04', href: '/work/ui-weather-station/' },
  { title: '明序工作室 LUMIN', kind: 'Graphic / Identity', cat: 'graphic', cover: '05', href: '/work/graphic/#identity' },
  { title: '摸鱼接接乐', kind: 'Game / Browser', cat: 'game', cover: '06', href: '/work/game/' },
  { title: 'Tupo-Neo-Brutal', kind: 'Tools / Orca skin', cat: 'tools', cover: '07', href: '/work/orca-skin/' },
  { title: 'Build in Public', kind: 'Social / Daily log', cat: 'social', cover: '08', href: '/work/social/' },
  { title: '此心光明 · 王阳明', kind: 'AI Film / Short', cat: 'film', cover: '09', href: '/work/ai-film-wangyangming/' },
  { title: '定风波', kind: 'Graphic / Poster', cat: 'graphic', cover: '10', href: '/work/graphic/#posters' },
  { title: '无声桥', kind: 'Product UI / Interaction', cat: 'ui', cover: '11', href: '/work/ui/' },
  { title: '招商银行 × Mastercard', kind: 'Social / Brand film', cat: 'social', cover: '12', href: '/work/social/' },
  { title: '不偏书签', kind: 'Graphic / Product', cat: 'graphic', cover: '13', href: '/work/graphic/#bupian' },
  { title: '苏轼', kind: 'AI Film / Short', cat: 'film', cover: '14', href: '/work/film/' },
];
