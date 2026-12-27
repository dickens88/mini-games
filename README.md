# Mini Games — 小游戏站

一个纯静态网站，不需要构建工具、不需要 npm、不需要服务器。
直接把这个文件夹推到 GitHub，连上 Cloudflare Pages 就能上线。

## 目录

```
index.html                     首页（游戏墙）
privacy.html                   隐私说明（面向家长，AdSense 以后也要用）
404.html                       找不到页面时显示
robots.txt / sitemap.xml       给搜索引擎看的
sw.js                          离线缓存（Service Worker）：访问过一次后，断网也能打开所有游戏
manifest.webmanifest           应用清单：手机上可以「添加到主屏幕」，像 App 一样打开
assets/favicon.png             网站图标
assets/og-cover.png            首页分享到社交平台时的预览图
games/crystal-sweeper/
  ├── index.html               扫雷游戏（自包含，单文件）
  └── cover.png                首页卡片 + 分享预览用的封面
games/sudoku/
  ├── index.html               数独游戏（自包含，单文件；四个难度，题目在浏览器里现生成）
  └── cover.png                首页卡片 + 分享预览用的封面
games/freecell/
  ├── index.html               空当接龙（自包含，单文件；随机发牌、整叠搬运、无限撤销）
  └── cover.png                首页卡片 + 分享预览用的封面
games/starfall-blocks/
  ├── index.html               俄罗斯方块（自包含，单文件；三档速度、暂存、影子落点、键盘/触屏/手势）
  └── cover.png                首页卡片 + 分享预览用的封面
games/potion-sort/
  ├── index.html               倒水排序（自包含，单文件；200 关按关卡号固定生成且保证有解、星级、提示、撤销、神秘关）
  └── cover.png                首页卡片 + 分享预览用的封面
games/pop-pals-2048/
  ├── index.html               2048（自包含，单文件；萌系小伙伴方块、合成特效/连击/彩带、小伙伴图鉴、无限撤销、自动存档）
  └── cover.png                首页卡片 + 分享预览用的封面
games/dice-quest/
  ├── index.html               骰子大冒险（2–4 人同屏；同一起点赛跑到终点，五张地图：丛林 / 海盗海 / 太空 / 蘑菇森林 / 圣诞夜；多文件 ES 模块，无需构建）
  ├── style.css
  ├── js/core/                 规则：路线、梯子/滑道/传送门/陷阱等格子、撞人、道具、回合（不碰页面，可在 node 里跑）
  ├── js/data/maps/            每张地图的数据：路线形状、每个格子是什么（加新地图从这里开始）
  ├── js/data/items.js         道具清单
  ├── js/render/themes/        每张地图各自的画风
  ├── js/render/ js/ui/        画布绘制、动画、骰子、玩家面板、开局/结算界面
  ├── img/avatars/             小动物头像（来自 https://ipaslogo.com/ ，可免费商用；项目 MIT 许可）
  └── cover.png                首页卡片 + 分享预览用的封面
games/garden-guard/
  ├── index.html               花园守卫（塔防；两章 8 关（春天 / 秋天主题），5 种塔、9 种虫子含蚁后 Boss、雨云 / 蜂群两个技能，选关和星级；多文件 ES 模块，无需构建）
  ├── style.css
  ├── js/core/                 规则：路径、波次、塔、索敌、战斗（不碰页面，可在 node 里跑）
  ├── js/data/                 关卡 / 虫子 / 塔 / 技能的数据（加新关卡从 levels/ 开始，加新塔从 towers/ 开始）
  ├── js/render/ js/ui/        画布绘制、精灵、粒子、建造/升级面板、弹窗
  └── cover.png                首页卡片 + 分享预览用的封面
games/bubble-buddies/
  ├── index.html               泡泡伙伴（泡泡龙；150 关按关卡号固定生成（101–150 为专家章节「Ember Peaks」：石头泡泡、短瞄准线）+ 无尽模式，彩虹/炸弹/闪电道具、礼物泡泡、连击；多文件 ES 模块，无需构建）
  ├── style.css
  ├── js/core/                 规则：蜂窝网格、弹墙轨迹、三消、掉落、天花板下压、计分（不碰页面，可在 node 里跑）
  ├── js/data/levels.js        关卡生成：形状（爱心、吊链、小岛……）+ 上色方式（加新形状从这里开始）
  ├── js/render/               晶莹剔透的玻璃泡泡和表情、发射器、小龙 Dino 的分层动画、粒子/横幅特效、四套背景
  ├── img/dragon/              小龙 Dino 拆成的 7 个图层（身体、眼睛、爪子、脚），原图 "Cute dragon" by lzubiaur (Voodoo Cactus)，
  │                            https://opengameart.org/content/cute-dragon-0 ，CC-BY 3.0（可商用，需署名；署名写在游戏的帮助页里）
  ├── js/ui/                   顶部分数栏、菜单/选关/结算卡片
  └── cover.png                首页卡片 + 分享预览用的封面
games/rally-pals/
  ├── index.html               网球小伙伴（双人同屏网球；正手/挑高球/跳起扣杀、头球、6 种道具泡泡、4 个球场：花园 / 刮风的海滩 / 打滑的冰场 / 低重力月球；也能打电脑；多文件 ES 模块，无需构建）
  ├── style.css
  ├── js/core/                 规则：球的飞行和弹跳、挥拍出球、计分（快速赛 / 真网球计分）、道具、电脑对手（不碰页面，可在 node 里跑）
  ├── js/data/                 球场 / 小伙伴 / 道具的数据（加新球场从 courts.js 开始，画风在 render/courts.js）
  ├── js/render/               小伙伴、球场、观众、道具图标、特效，全部用代码画
  ├── js/ui/                   键盘 / 触屏按钮 / 手柄、记分牌、选人选场 / 暂停 / 结算卡片
  └── cover.png                首页卡片 + 分享预览用的封面
games/meteor-math/
  ├── index.html               陨石算术（乘法口诀 1–12 的乘除练习；陨石带着算式往下掉，输入答案让小英雄打掉（小龙 Dino、小兔、小熊开局就能选，熊猫/狐狸/小猫/青蛙攒星星解锁）；4 个世界 24 关含 Boss、
  │                            UFO 道具、流星雨、分裂陨石，无尽模式、薄弱口诀专练、开局小测、给家长看的口诀掌握图；多文件 ES 模块，无需构建）
  ├── style.css
  ├── js/core/                 规则：78 条口诀的熟练度（答得快升级、答错降级、弱的多出）、一局的陨石/输入/护盾/连击/道具/Boss、开局小测（不碰页面，可在 node 里跑）
  ├── js/data/                 4 个世界每关的题型和节奏（调难度从 worlds.js 开始）、道具清单、小英雄（加角色从 heroes.js 开始）
  ├── js/render/               四个世界的背景和陨石画风、UFO 和四个 Boss、小英雄（Dino 用图层，小动物照网球小伙伴的画法用代码画）、激光和特效
  ├── js/ui/                   数字键盘（触屏 + 键盘）、菜单/选关/结算/口诀图/小测卡片
  ├── img/dragon/              小龙 Dino 的图层，和泡泡伙伴同一份（CC-BY 3.0，署名在游戏帮助页）
  └── cover.png                首页卡片 + 分享预览用的封面
games/gomoku-party/
  ├── index.html               五子棋派对（双人同屏五子棋 + 派对玩法：踩礼物盒拿道具（炸弹 / 石头 / 油漆 / 护盾 / 冰冻），每隔几步一次派对事件（陨石、闪电劈最长的一排、
  │                            落石、礼物雨……）；四张棋盘：花园 / 会滑的冰湖 / 会喷发的火山 / 有传送门的空间站；可关掉派对玩法下普通五子棋；悔棋、危险提示、计时、三局两胜；多文件 ES 模块，无需构建）
  ├── style.css
  ├── js/core/                 规则：落子、冰面滑行、传送门分身、连五判断、道具、派对事件、回合（不碰页面，可在 node 里跑）
  ├── js/data/                 四张棋盘（特殊格子的摆法和各自的事件，加新棋盘从 boards.js 开始）、道具清单、小动物
  ├── js/render/               棋盘画风、小动物棋子、道具和事件图标、特效，全部用代码画
  ├── js/ui/                   左右两边的玩家面板（道具、悔棋、计时）、鼠标/触屏/键盘、开局/菜单/帮助/结算卡片
  └── cover.png                首页卡片 + 分享预览用的封面
games/peekaboo-pals/
  ├── index.html               翻翻乐小伙伴（翻牌记忆；1–3 人同屏，单人按失误次数给星；四副牌：森林 / 海洋 / 农场 / 甜点，三种大小 16 / 24 / 36 张；
  │                            惊喜玩法：金星对子 3 分、道具对子、礼物牌、会把所有暗牌打乱的猴子，连对 3 次送道具；道具：手电筒 / 磁铁 / 四叶草 / 双倍 / 浣熊偷对子 / 瞌睡粉；
  │                            可关掉惊喜玩法玩普通翻牌；多文件 ES 模块，无需构建）
  ├── style.css
  ├── js/core/                 规则：发牌、翻牌、配对、猴子洗牌、礼物、连对奖励、道具、轮流和跳过回合（不碰页面，可在 node 里跑）
  ├── js/data/                 四副牌的图案（emoji）和配色（加新牌组从 decks.js 开始）、道具清单、小动物
  ├── js/render/               小动物头像（和五子棋派对同一套画法）、粒子 / 彩带 / 飘字 / 飞牌特效
  ├── js/ui/                   牌桌（CSS 3D 翻牌、猴子洗牌动画）、玩家面板、开局 / 菜单 / 帮助 / 结算卡片
  └── cover.png                首页卡片 + 分享预览用的封面
tools/dice-quest-sim.mjs       骰子大冒险自检：node tools/dice-quest-sim.mjs 每张地图随机下上万局，检查地图布置、不卡死、存档能还原、离线缓存没漏文件
tools/garden-guard-sim.mjs     花园守卫自检：node tools/garden-guard-sim.mjs 用自动玩家打每一关，检查能通关、波次难度合理、关卡数据、存档能还原、离线缓存没漏文件
tools/rally-pals-sim.mjs       网球小伙伴自检：node tools/rally-pals-sim.mjs 两个电脑在每个球场、每个难度打完整比赛，检查计分（平分/占先）、好球都能落在界内、比赛一定能打完、离线缓存没漏文件
tools/bubble-buddies-sim.mjs   泡泡伙伴自检：node tools/bubble-buddies-sim.mjs 机器人把 150 关各打几遍（FROM=101 只测专家章节），检查关卡布置、不会卡死、存档能还原、离线缓存没漏文件，并打印每关用了几发 / 三星线
tools/meteor-math-sim.mjs     陨石算术自检：node tools/meteor-math-sim.mjs 每道题答案对不对、每关只出自己的口诀、「1 还是 12」的等待、熟练度升降、弱口诀多出、小测和存档，再让两种机器人小孩把 24 关各打几遍，打印通关率和每关时长
tools/gomoku-party-sim.mjs     五子棋派对自检：node tools/gomoku-party-sim.mjs 两个机器人在每张棋盘、每种大小下几十局，检查特殊格子中心对称（公平）、棋子不会落在石头/火山口/黑洞上、
                               派对事件和油漆不会直接造出五连、复制的棋局走法完全一样（悔棋靠这个）、每局都能下完、离线缓存没漏文件，并打印每局步数和道具/事件出现次数
tools/peekaboo-pals-sim.mjs    翻翻乐小伙伴自检：node tools/peekaboo-pals-sim.mjs 记性好和记性差的机器人在每种大小、每副牌、1–3 人下几百局，检查发牌（每对正好两张）、
                               每局都能结束、分数不会凭空多出或丢失（浣熊只是搬走）、同一个种子结果完全一样、离线缓存没漏文件，并打印单人失误次数对应的星级分布、先手胜率、道具出现次数
```

## 上线前必须替换的三处

用编辑器全局搜索替换（VS Code：Ctrl/Cmd + Shift + H）：

| 搜索 | 替换为 | 出现在 |
|---|---|---|
| `games.dearcharles.cn` | 你的真实域名 | index.html、games/、privacy.html、robots.txt、sitemap.xml |
| `dearcharles.liu@gmail.com` | 你要公开的邮箱 | index.html、privacy.html |
| `Mini Games` | 你想好的站名 | index.html、404.html、privacy.html、各游戏页 title、manifest.webmanifest |

改完在本地起个小服务器自测（别直接双击 index.html，绝对路径会失效）：

```bash
cd 这个文件夹
python3 -m http.server 8000
# 浏览器打开 http://localhost:8000
```

## 部署到 Cloudflare Pages

1. GitHub 新建仓库 → 把这个文件夹的内容推上去
2. Cloudflare → Workers & Pages → Create → Pages → Connect to Git → 选中仓库
3. 构建设置：
   - Framework preset: **None**
   - Build command: **留空**
   - Build output directory: **/**
4. Deploy，拿到 `xxx.pages.dev` 先自测
5. Custom domains → 绑定你的域名（Cloudflare 自动签 HTTPS 证书）

以后更新：改文件 → `git add . && git commit -m "..." && git push`，一分钟后自动上线。

## 加一个新游戏

1. 新建 `games/游戏英文名/index.html`（把游戏 HTML 整个放进去，`<head>` 里照抄扫雷那份，改标题和描述）
2. 放一张 `cover.png`（16:9，直接截游戏画面就行）
3. 在 `index.html` 里复制一整块 `<a class="game" ...>...</a>` 卡片，改链接、标题、简介、标签
4. 在 `sitemap.xml` 里加一条 `<url>`
5. 在 `sw.js` 的 `PRECACHE` 里加上 `'/games/游戏英文名/'` 和它的 `cover.png`，并把 `VERSION` 加一（比如 `v1` → `v2`）
6. 新游戏的 `<head>` 和 `</body>` 前照抄其它游戏里的 manifest 链接和 Service Worker 注册那一行
7. push

## 离线游玩

- 联网访问过一次任意页面后，整站（所有游戏、封面、字体）都会存进浏览器，之后断网也能打开、能玩
- 页面优先走网络，有网时总是拿最新版；断网时才用存下来的那份
- **改了任何文件都要把 `sw.js` 里的 `VERSION` 加一**，老玩家下次联网打开时才会更新离线副本
- 手机浏览器菜单里选「添加到主屏幕」，就能像 App 一样从桌面启动
- 本地测试离线：用 `python3 -m http.server` 打开一次，再在浏览器开发者工具 Network 面板勾选 Offline 刷新

## 注意

- 游戏页里的最佳成绩用的是浏览器 localStorage，换设备不会同步，这是有意为之（不收集任何个人数据）
- 图片、字体不要热链别人的服务器；字体用的是 Google Fonts，免费可商用
- 想开访问统计：Cloudflare Pages 项目里一键打开 Web Analytics，无 cookie、不用弹隐私框
