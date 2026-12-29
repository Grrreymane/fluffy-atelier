# 绒绒时装屋 · Fluffy Atelier

开一家给动物人（furry）做衣服的店：客人进门，从衣杆上挑衣服给他试。嘴上说的不一定是真话，耳朵和尾巴才是。单文件 HTML，手机和电脑都能玩。

- **店里**：现在有两天、六位客人（狼、猫、熊、兔、鹿、虎），每种动物的身体语言不一样：狼摇尾巴是高兴，猫甩尾巴是烦。每人有说出口的和没说出口的心愿，搭法不止一种；照完镜子会告诉你后来怎么样了，照片挂上墙，随时能请回来再搭一次。
- **自由搭配**：7 种动物、40 种毛色、148 件单品，男装偏美式复古工装、经典男装和 Ivy 风格，也有中式单品和可爱女装；前发 / 后发、3 种体型、5 个姿势、8 种表情、13 个场景、主题挑战（3 位动物评委打分）和拍照导出。

博萨诺瓦背景音乐由代码实时合成，没有音频文件。

**在线试玩：** https://grrreymane.github.io/fluffy-atelier/

也可以下载 `dist/绒绒时装屋.html` 直接打开（不需要服务器，手机和电脑都能用）。

## 构建

```sh
node tools/i18n.cjs  # 抽出中文 → i18n/zh.json，把 i18n/*.json 打包成 src/lang.js
node tools/font.mjs check   # 对白字体里缺不缺字（缺了就重新生成，见「字体」）
node build.js        # src/ → dist/core.js、dist/game.html、dist/绒绒时装屋.html 和 index.html（GitHub Pages）
```

打开先进店；网址加 `?mode=free` 直接进自由搭配（测试和宣传视频用）。

## 店里

| 文件 | 内容 |
| --- | --- |
| `src/guests.js` | 客人：开场白、衣杆和架子上摆什么、对每件衣服的反应、心愿、后来怎么样了。加客人只改这里，改完跑 `node test/guests.js` |
| `src/shop.js` | 一次接客的流程、衣杆排版、照片墙、存档（`fluffy-atelier-v1-shop`，和自由搭配的存档分开） |
| `src/shop.css` | 界面，以及每类动物的身体语言动画 |
| `src/shop_scene.js` | 店面，白天和打烊后两套灯光；衣柜的木纹（`woodTile`） |
| `src/wares.js` | 把单品画成挂着的 / 摆着的货：就是角色身上那件，只是不画动物。尺寸量好存在 `src/ware_boxes.js`，改过衣服要重跑 `python3 tools/ware_boxes.py` |

身体语言按真实动物来：狼摇尾巴是高兴，夹尾巴是紧张；猫和虎竖起尾巴是喜欢，甩尾巴是不耐烦，虎高兴时鼻子里会喷气；兔子折一只耳朵是拿不定主意，跺脚是不行；鹿翘起尾巴露出白色是受惊；熊看耳朵。系统开了「减少动态效果」时只停装饰，耳朵和尾巴照常动，因为那是玩法。

## 背景

13 个背景和店面用同一套画具（`src/scene_kit.js`）：砖、木板、石板路、云、枞树、羽状叶、花、灯光。

| 文件 | 背景 |
| --- | --- |
| `src/scenes_park.js` | 樱花公园、常春藤校园、夏日海滩、魔法森林、冬日雪景 |
| `src/scenes_night.js` | 星空之夜、霓虹都市、新春庙会 |
| `src/scenes_home.js` | 温馨卧室、复古工坊、时装T台 |
| `src/scenes_dream.js` | 梦幻粉、糖果乐园 |

- 分三层景深：远处淡、不描线；中间描线、画细节；近处只在画面边缘放一两样。人物站在正中，所以中间要安静、要亮。
- 每个背景交出两份：`done(静止的, 会动的)`。静止的只画一次，存在画布上（`src/pics.js`）；落花、萤火虫、雪、霓虹闪烁在上面单独一层。
- 加背景：写一个 `sceneDef(id, 名字, 标签, P => …)`，把 id 加进 `scenes.js` 的 `SCENE_ORDER`，补译文，跑 `python3 test/shadow_iso.py`。

## 字体

店里的对白用[霞鹜文楷](https://github.com/lxgw/LxgwWenKai)（SIL OFL 1.1，许可证在 `fonts/`），只嵌入游戏用到的字（约 130 KB），所以不依赖网络。文案加了新字时：

```sh
npm install subset-font   # 装在哪个目录都行，下面这条在那个目录里跑
FONT=LXGWWenKai-Medium.ttf node <仓库>/tools/font.mjs
```

## 多语言

中文、English、日本語、한국어、Español。打开时先看网址的 `?lang=`（AIWANNA 会带上），没有就看浏览器语言，都不匹配用英文。页面右上角的地球按钮随时能换，选过就记住。

- 界面文字写中文原文，用 `L('换上了「{0}」', 名字)` 显示；数据表里的 `name` / `n` / `sub` / `desc` 在启动时整体换成当前语言（`src/i18n.js`，`ui.js` 的 `localizeAll`）。
- 改了中文就跑 `node tools/i18n.cjs check`：新句子会列成缺翻译，补进 `i18n/en.json` 等文件（键是原文的短哈希，所有语言键名一致）。
- 译文打包进游戏；作者在 AIWANNA 上改过的译文会在线覆盖（拉 `/i18n/<slug>/<lang>.json`，失败就用自带的）。

角色全部由纯 JS 生成 SVG，没有图片素材。`src/` 里按部位分文件：身体和姿势（body.js）、各物种的头（toon.js、species.js）、五官（face.js）、画笔（ink.js：线条的粗细、贴边的亮边）、背景音乐（music.js）、头发（hair.js，发片数据在 hair_data.js，由 `python3 tools/hair/locks.py` 写出）、衣服鞋帽（wear_*.js）、背景和店面（见上面）、自由搭配的界面（ui.js、style.css、template.html）。

## 画法约定

- 光源在左上方，硬边阴影，迎光的边有一条窄亮边。
- 线条颜色取底色自己的深色（`lineOf`），两头细中间粗，像用笔画的；轮廓粗，衣服里面的缝和褶皱细。
- 衣服要画出它是怎么做的：领子、门襟、口袋、袖口、收边、缝线。布料的样子（灯芯绒、罗纹、绞花、皮、丹宁水洗）在 `wear_parts.js`。
- 选衣服的小图用 `renderCharacter(st, { lite: true })`：不画缝线和亮边，缩小了看不见，画起来快一半。
- 阴影用「正片叠底」叠浅紫色 `#D9C8E0`，深浅由 `SHADOW_GAIN` 控制。正片叠底的阴影必须和它下面的底色放在同一个组里，否则会露出一块浅紫。
- 衣服阴影分三种：贴着轮廓的侧影、压在别的部件上的投影、褶皱。

## 测试

需要 Node、Python 3、Playwright 和 Chrome。

| 命令 | 检查什么 |
| --- | --- |
| `node test/scan.js` | 每件单品 × 每个物种 / 体型 / 姿势全部渲染一遍，没有 NaN 或报错 |
| `node test/guests.js` | 每位客人都读得懂、哄得好：每件衣服都有反应，每个心愿都有线索，一杯茶之内有十几种以上搭法能全部满足 |
| `python3 test/shop.py` | 从第一位客人玩到最后一位：反应、心愿、犹豫、茶喝完、脱衣服、打烊、照片墙、中途刷新、坏存档、切到自由搭配再回来，最后随机乱点（加 `--quick` 跳过乱点） |
| `python3 test/shop_layout.py` | 五种语言 × 11 种屏幕 × 6 位客人：气泡不挡耳朵、便签不挡脸和茶杯、货架上的名字不打架 |
| `python3 test/shadow_iso.py` | 正片叠底阴影没有和底色隔开（角色、挂着的衣服、店面、13 个背景、六位客人） |
| `node test/shapes.js` | 裙子收腰整齐、连身裙腰上没有台阶、亮片不掉出裙摆、握东西的手轮廓不断 |
| `python3 test/held.py` | 手里拿的东西在每种体型上都露出一半以上，认得出是什么 |
| `node test/front_arms.js` | 捧手 / 捧花时手肘离开身体、两只手碰到一起 |
| `node test/tongue.js` | 吐舌头不冒到嘴线上面 |
| `python3 test/stress.py` | 界面里连续点击 600 多次不报错 |
| `python3 test/migrate.py` | 旧存档能正确迁移 |
| `python3 test/score.py` | 主题挑战评分 |
| `python3 test/music_start.py` | 按 Chrome 真实的自动播放限制，点「开门」或第一次点击 / 触摸 / 按键后音乐就开始播 |
| `python3 test/music.py` | 背景音乐离线渲染一分钟：有声音、不爆音、没有断档（顺便输出 test/out/music.wav 可以听） |

`test/` 里其余脚本是出对照图用的。`tools/hair/grid.py` 给参考发型图打上格子，方便照着描点（图用环境变量 `SHEET` 指定），`ref/` 是画风参考图。
