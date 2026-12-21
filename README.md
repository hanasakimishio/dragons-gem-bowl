# 恶龙的宝石碗 · 竜のダイヤボウル · Dragon’s Gem Bowl

**[点这里玩 · ブラウザで遊ぶ · Play in your browser](https://hanasakimishio.github.io/dragons-gem-bowl/)**

把手指伸进一碗白钻，慢慢拨一圈。再转一转光，看看哪一颗会先闪出彩虹。

![龙翼碗里的白钻与配色手帖](./preview.jpg)

## 怎么玩

初次打开是简体中文，碗里全是白钻。想试试原来的彩钻，去「配方本」里选「恶龙私藏」。下次打开会接着用你上次的配色。点左上角的地球可以切换到日本語或 English。

- 单指或鼠标拨动钻石，听钻石相碰的声音。双指张开最多放大到 3 倍，平移两指看细节，捏合就能缩小。
- 拖动菱形滑块改变视角。点两端的小碗都能回到全景，左边是 10°，右边是 42°。
- 点小喇叭可以静音。重新打开时会响一声，方便试听。切回页面后，再拨一下钻石就能继续听。
- 点下方的研钵打开手帖。顶端有五款碗，试试看冰川纹和冰裂纹有什么不同。
- 在「配色」里点颜色名可以换色和切工，拖动滑块改变颗粒大小或各色比例。想碰运气就掷骰子。
- 在「光线」里选光源、转动光线，点「寻找火彩」试试。在「配方本」里给喜欢的配方起名、保存或删除。

语言、选碗和配方只保存在当前浏览器的本地存储里。清除网站数据会清空这些记录。

## 遊び方

左上の地球マークで「日本語」を選べます。最初はホワイトダイヤの器です。以前の配色は「調合帳」の「竜のとっておき」から選べます。
指1本かマウスでダイヤをかき混ぜてみてください。指2本で最大3倍まで拡大でき、そのまま見たい場所に移動できます。菱形のつまみで角度を変え、左右どちらかの器を押すと全体が見えます。
スピーカーのマークで音を消せます。音をオンに戻すと、カチッと一度鳴ります。ページに戻ったら、もう一度ダイヤに触れてみてください。
乳鉢を押すと手帖が開きます。色やカットを選び、灯りを回して、お気に入りの組み合わせを「調合帳」に残しましょう。

## How to play

Select **English** from the globe at the top left. Your first bowl is full of white diamonds. For the original colors, choose **Dragon’s Hoard** in **Recipes**. Drag with one finger or a mouse to hear the diamonds click. Use two fingers to zoom up to 3× and pan. Move the diamond slider to change the angle, or tap either bowl beside it to return to the full view.

The mortar opens the workshop, where you can switch bowls, mix colors, choose cuts and rotate the light. Try **Find fire** to catch a flash. Recipes stay in this browser.

Tap the speaker to mute. Turn it back on to hear a single click. When you return to the page, touch the diamonds to resume.

## 本地运行和部署

使用支持 WebGL 2 的浏览器。下载并解压仓库，在包含 `index.html` 的目录运行以下命令。

```sh
python3 -m http.server 8080 --bind 127.0.0.1
```

然后打开 [本地宝石碗](http://127.0.0.1:8080/)。浏览器通过 HTTP 加载 JavaScript 模块和用于排列钻石的 Worker。Three.js 和声音文件已经随附，无需安装依赖或构建。

部署到自己的前端时，保留文件的相对路径，把完整目录放到静态站点即可。举例来说，文件放在站点的 `/dragons-gem-bowl/` 下时，可以这样嵌入。

```html
<iframe src="/dragons-gem-bowl/" title="恶龙的宝石碗"
        style="width:100%;height:85dvh;border:0" loading="lazy"></iframe>
```

三种界面语言的文案见 [language.js](./jeweller/language.js)，授权页的说明见 [credits.html](./credits.html)。想动手改一改，可以从 [配色、大小和比例](./gem-mix.js)、[预设配方](./jeweller/workshop.js) 或 [窗光与烛光](./lighting.js) 开始。

可以用 Node.js 24 运行 `node --test tests/*.test.mjs`，检查翻译、比例、存档、碗的边界、双指手势和声音恢复逻辑。

## 许可与致谢

© 2026 hanasakimishio · 原创部分采用 [GNU GPL 第 3 版](./LICENSE)（GPL-3.0-only），不提供担保。
可以自行修改、部署。向别人分发改版时，请保留版权与许可声明，标明改动和日期，并按 GPLv3 向接收者提供对应版本的完整源代码。公开部署改版时，请将页面里的源码链接指向你的对应版本。

- [Three.js r170](https://github.com/mrdoob/three.js/tree/r170) 按 [MIT 许可证](./vendor/LICENSE-three.txt) 使用。
- 石子录音来自 Freesound 的 Turtlemandan（CC0 1.0）和 dhi67540（CC BY 4.0）。[录音出处与剪辑说明](./sounds/pebbles.txt) 和 [素材授权页](./credits.html) 随项目提供。
