# AGENTS.md — 给 AI 协作者的上下文

这是一个**个人作品集站点**（Astro 5，纯静态，无框架运行时）。设计语言是「暗场仪器」：近黑底、单一强调色、五层叠加的仪器感。**先读这一页，再动代码。**

主人：**Tupo_小满**（网名，站上只用这个；不要写成真名）。签名句：**何须多虑盈亏事，终归小满胜完全**。

---

## 1. 技术栈与运行

- Astro 5（`astro.config.mjs`，静态输出），部署到 GitHub Pages：<https://tupo-xiaoman.github.io>
- 依赖只有 `astro` 和 `lenis`。**不要引新依赖**（GSAP / three / tailwind 一律不加）
- 字体走 Google Fonts：`Inter Tight` + `Inter` + `JetBrains Mono` + `Noto Sans SC` + `Noto Serif SC`(900) + `Archivo Black`
- `astro.config.mjs` 里 `build.inlineStylesheets: 'always'` —— **别改回 auto**：GitHub Pages 换哈希时会有几十秒「HTML 还在、CSS 404」的裸页窗口

```pwsh
$env:PATH = "F:\deepseek\test2\.tooling;" + $env:PATH
& "F:\deepseek\test2\.tooling\node.exe" "<pnpm 路径>" run dev     # http://localhost:4321
& "F:\deepseek\test2\.tooling\node.exe" "<pnpm 路径>" run build   # 产物在 dist/
```

> **编辑前必须先停 dev server**，否则 Windows 上会报 `ReplaceFileW EIO (Win32 32)`：
> `Get-Process -Name node | Where-Object { $_.Path -like "*test2*" } | ForEach-Object { Stop-Process -Id $_.Id -Force }`

---

## 2. 目录结构

```
src/
  layouts/Base.astro        全站外壳：head、五层仪器（grain / field / veil / HUD / cursor）、
                            唯一的 rAF 循环、所有 init*()（含开场 preloader、毛片模式、控制台留言）
  components/
    Header.astro  Footer.astro  Cursor.astro  Hud.astro
    Dial.astro               首屏的「节气盘」：24 节气 canvas 表盘，小满钉在正上方，
                             指针指今天，可拖拽/惯性/点小满那盏灯去 About
    Globe.astro              （旧）点阵地球，已从首页移除，留着备用，别再挂回去
    Field.astro              背景等宽乱码数据场（每列独立速度向下流动）
    GhostWord.astro          背景幽灵大字（fitGhost() 按字数估宽）
    WorkRows.astro           旧版作品行，保留备用
  pages/
    index.astro             首页：hero（TUPO_ + 小满 + 签名句）+ PRACTICE 列表 + PIPELINE
    about.astro             自我介绍 + 工具图标墙（public/logos/*.svg）
    contact.astro
    secrets.astro           彩蛋目录（6 个隐藏交互的清单，只给提示不给答案）
    work/index.astro        七个大类的目录
    work/{tiktok,film,game,vfx,ui,identity,poster,tools}.astro   每类一套独立陈列
    work/tiktok/gallery.astro   全屏画布页（滚轮上下平移、移动视差、按住缩小拖拽）
  data/
    categories.ts           大类目录（slug / 中英名 / 件数 / open|soon）
    practice.ts             首页五个方向（含悬停预览图 img）
    tiktok.json             47 条抖音作品
  content/works/*.md        8 件单件作品（详情页 /work/<slug>/）
  styles/global.css         全站样式（≈2600 行，分层写在末尾注释里）
public/
  images/...                webp 图片
  videos/*.mp4              AI Film 三个可播放的视频（960×540，CRF31）
  logos/*.svg               工具与 AI 品牌图标（官方矢量）
```

---

## 3. 设计约定（改动前必须遵守）

> **默认是黑蓝（下面这些约定照旧）；页头那枚旋转印章一键切到第二套「拼贴风」（Tupo-Neo-Brutal）**，存 `tupo.skin`，样式在 `src/styles/skin-brutal.css`（文件头写了规矩和被否过的方向）。
> 拼贴风（底子是新粗野主义）：牛皮纸底 + 点阵、粗墨边、无模糊硬投影、黄胶带，卡片下垫一张歪着的彩纸；它自己也有明暗（共用 `tupo.theme`）。
> **配色只有：墨 + 纸 + 黄（主）+ 天蓝（副），砖红只给印章 / 危险操作**。粉、薄荷、木头棕被真人否了（「颜色太多」），`--sk-blush` / `--sk-mint` 只是指回黄 / 蓝的别名，别再加色。
> 页面里写拼贴风相关颜色一律用 `var(--sk-xxx, 黑蓝下的值)`：黑蓝下回落到细线 `--line`、强调蓝 `--accent`、无硬投影（`transparent`），不能出现黄色。
> 真人否过：拼贴风里首页名字做成歪纸条 + 四色便利贴（太花）；收成黑白或只留黄色（不够风格）。改风格前先问。
> 只在拼贴风里出现的玩法：切页「拍纸」（`route-transition.js` 的 `slap`，颜色见 `PAPER_OF`）、首页拍立得预览（`--tilt`，在 `frame()` 里算）、空白处盖「小满」红印（`Base.astro` 的 `initStamp()`）。
> 拼贴风左下角「文具盒」（`src/scripts/desk.js`）：贴纸 / 胶带 / 笔 / 印章 / 橡皮，按页面存 `tupo.desk:<path>`；拖拽走 `holdPointer()`，挂在 `frame()` 里。
> `src/components/DeskHome.astro`（拼贴风首页「小满的桌面」：相机 / 灯箱 / 抽屉 / 印章）**先没挂上首页**：平面版真人觉得丑，想要真 3D，还没定要不要加 three.js。
> 两套都有：首屏「小满贴纸」（`index.astro` 的 `.xm`，图在 `public/images/ip/`）、Work 页「总览」、自媒体页站内查看弹层。
> 网站目的（真人定的）：**让人关注帐号**。首屏只放关注入口（X、抖音），**不要写「找我合作」**——还没有能拿出来合作的作品。

1. **底色近黑** `--bg #0c0c0c`；**只有一个强调色** `--accent #2b52ff`（蓝）。`--pin #ff3b1f` 只留给时间码红点。
2. **花活只能进已有的五层**（`.grain` 颗粒 / `.field` 数据场 / `.ghost-word` 幽灵大字 / `.hud` 读数 / `.veil` 切页）。想加新效果，先问它属于哪一层；不属于任何一层就别加。
3. **字体分工**：英文大字用 `var(--font-black)`（Archivo Black）；中文大字用 `var(--font-serif)`（Noto Serif SC 900，首屏名字是**空心描边** `-webkit-text-stroke`）；读数/标签用等宽。
4. **文案分工**：英文是主语气（标题/导航/按钮/读数标签），中文只做第二行解释（`.cn`）。内容层（作品正文、summary）保持中文。
5. **动效纪律**：只动 `transform` / `opacity` / `filter`；缓动统一 `var(--ease)`；`prefers-reduced-motion` 下必须全部关闭；不要 scroll-jacking；入场 ≤ 700ms。
6. **帧循环别再加新的**：`Base.astro` 的 `frame()` 负责光标、预览框、HUD、视差；Lenis、`Dial.astro`、首屏名字各有自己的循环。**新效果请挂进已有循环**，不要再开 `requestAnimationFrame` 或新的 `pointermove` 监听（会叠加泄漏）。
7. **Astro scoped style 只能写在 `<style>` 内**；写在 `</style>` 之后会被当文本解析，报 `Expected "}" but found ":"`。
8. **绝对定位元素量不出文字宽度**：幽灵大字用 `fitGhost()` 按字数估，别用 `scrollWidth`。
9. **首屏入场要等开场黑场散场**：`initHero()` 会等 `ds:preloaded` 事件再起播，别绕开它，否则动画在黑层背后演完。

---

## 4. 反模式（都被真人否过）

- ❌ 卡片网格放大缩略图当"作品集"（例外：Work 页底部「总览」是真人点名要的，照 ansyn.me/work 的方格纸排法——每行一件、四列里跳着放、留空格；数据在 `src/data/overview.ts`。别把它改成密排网格）
- ❌ 把平铺画布和列表做成同一页的视图切换（要独立页面）
- ❌ 滚轮缩放画布（滚轮 = 上下平移）
- ❌ 首屏 sticky 钉住 + 内容全淡出（留一整屏空场）
- ❌ 字母色块代替品牌图标（要官方 SVG）
- ❌ 再画一个"地球 / 大洲 / 城市灯"（那是参考别人的东西，已经换掉了）
- ❌ 自我介绍写"AI 是我的方向"，或写出学校全名

---

## 5. 验证方式

改完必须自己截图核对，不要凭感觉：

```pwsh
& "F:\deepseek\test2\.tooling\node.exe" F:\deepseek\test2\shots\shot.mjs 1440 950 "http://localhost:4321/" out.png viewport
& "F:\deepseek\test2\.tooling\node.exe" F:\deepseek\test2\shots\shot.mjs 1440 950 "http://localhost:4321/" out.png full
```

- 每页看 1440 与 390 两个宽度
- `F:\deepseek\test2\shots\audit.mjs` 跑九个路由，查横向溢出与控制台报错
- 交互类改动用 CDP 派发真实事件再断言 DOM（注意：第一次 `mouseMoved` 不触发 handler，要先发一次"进入"；CDP 鼠标事件有时受焦点影响，可改用 `element.dispatchEvent(new PointerEvent(...))` 验证逻辑）
- 线上核对一律加 `?v=<随机>` 破缓存

---

## 6. 隐藏层（改代码时别踩坏）

六个彩蛋，记录在 `localStorage` 的 `tupo.found`，由 `Base.astro` 的 `markFound()` / `window.dsFound()` 记账，`/secrets` 负责展示进度：

| id | 触发 | 实现位置 |
| --- | --- | --- |
| `console` | 打开控制台 | `initConsoleNote()` |
| `raw` | 连打 `t u p o` | `initRawMode()` → `html.is-raw` |
| `pin` | 点节气盘上小满那盏灯 | `Dial.astro` 的 `hitsPin()` |
| `note` | 点页脚跑马灯 | `initTickerNote()` |
| `tc` | 点 REC 时间码 | `initTimecode()` |
| `full` | 按住信条末尾空心「全」直到灌到 92%（首页） | `initPlay()` 的 `[data-void]` |

改名字、改快捷键时，`/secrets` 里的提示文案也要同步改。

---

## 7. Orca 多 Agent 自动交接与发布规则（Codex → DeepSeek）

当你在 **Orca** 中使用 **Codex** 完成本站代码修改并通过本地构建/验证后，**不要停下来等用户手动去喊 DeepSeek**，按以下流程自动交接（除非用户明确说“先别发布”或“只改本地”）：

1. **动态查找同项目的 DeepSeek 会话 ID**（不要写死 UUID）：
   使用环境变量 `$env:ORCA_CLI_COMMAND`（或 `orca`）执行：
   ```pwsh
   orca agent list --json
   ```
   筛选 `repo == "portfolio"` 且 `agent == "dsh"` 的 `orcaSessionId`。
2. **发送交接指令并立即结束本轮（不要 `agent wait` 干等，省 Codex 额度）**：
   ```pwsh
   orca agent send "orca_session_id:<DeepSeek会话ID>" "Codex 已完成本地修改并验证：<简要列出修改文件与改动点>。请按 AGENTS.md 第 7 节自动检查 git status/diff、确认无隐私泄露与多余临时文件、核验构建，确认无误后直接 commit 并 push 发布到 GitHub Pages。" --json
   ```
   若当前未打开任何 `portfolio` 的 DeepSeek 聊天，则在回复中提醒用户即可。
3. **DeepSeek 收到交接消息后的自动动作**：
   - 检查 `git status` 与 `git diff`，确认只包含本次合理改动（严禁误提交隐私信息、真实姓名/学校、未脱敏旧账号素材或临时测试脚本）；
   - 如尚未构建或有疑问，跑一次 `pnpm run build` 核验无报错；
   - 确认无误后，只暂存相关文件并 `git commit` + `git push` 发布到 GitHub Pages，完成后向用户简短汇报结果；若发现问题则暂停发布并列出原因。
