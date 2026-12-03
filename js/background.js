/* ==========================================================================
   拾书巷 · 动态背景层 background.js
   Shishuxiang · The Dynamic Background Layer
   --------------------------------------------------------------------------
   一片会流动的夜空：闪烁的星星、偶尔划过的流星、
   还有缓缓飘浮的字母和数字。

   A night sky that moves: twinkling stars, the occasional meteor, and
   letters and numbers drifting slowly.

   这个文件只负责画背景，不碰任何业务逻辑。
   它不改数据、不改名、不删除任何已有功能，
   只是在画布上画星星、流星和漂浮的字符。

   This file paints the background and touches no business logic.
   It changes no data, renames nothing and removes nothing. It only draws
   stars, meteors and floating characters on a canvas.

   它是独立的 IIFE，不依赖 js/main.js 和 js/motion.js，
   就算那两个文件出错，背景也不会把页面带崩。

   It is a self-contained IIFE. It does not depend on js/main.js or
   js/motion.js, so even if those two were broken the background would not
   take the page down with it.
   ========================================================================== */

(function () {
    "use strict";

    /* ==========================================================================
       第 1 部分：找到背景层的零件
       PART 1: FINDING THE PARTS OF THE BACKGROUND LAYER
       --------------------------------------------------------------------------
       找不到就安静地走开。背景只是装饰，页面本身必须照常工作。

       If they are not there, walk away quietly. The background is only
       decoration, the page itself has to keep working.
       ========================================================================== */

    var scene = document.getElementById("bg-scene");
    var canvas = document.getElementById("bg-canvas");

    if (!scene || !canvas) {
        return;
    }

    /* ---- 画布拿不到就退出，背景消失，页面照旧 ---- */
    var ctx = null;

    try {
        ctx = canvas.getContext("2d");
    } catch (err) {
        ctx = null;
    }

    if (!ctx) {
        return;
    }

    /* ==========================================================================
       第 2 部分：读环境和配色
       PART 2: READING THE ENVIRONMENT AND THE COLOURS
       ========================================================================== */

    /* ---- 系统要求减少动效，就只画一张静止的画面 ----
       ---- When the system asks for less motion, only one still picture ----
       这个偏好可以在页面开着的时候被改掉（系统设置里改一下就行），
       所以它跟着变，改完立刻生效。

       The preference can be changed while the page is open, by changing it
       in the system settings, so it is watched and takes effect at once. */
    var reducedQuery = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
    var reduceMotion = reducedQuery ? reducedQuery.matches : false;

    if (reducedQuery && typeof reducedQuery.addEventListener === "function") {
        reducedQuery.addEventListener("change", function (event) {
            reduceMotion = event.matches;

            /* 重新开始或停下动画
               Start the animation again, or stop it */
            if (reduceMotion) {
                stop();
                drawScene(0);
            } else {
                start();
            }
        });
    }

    /* ---- 移动端自动降级：窄屏或者手指操作的设备 ----
       ---- The phone quiets the background down: a narrow screen or a
       ---- finger-driven device ----
       这个判断用的是一个函数而不是一个固定的开关，
       所以窗口尺寸变了、或者手机转了方向，强度会跟着重新算，
       而不是一直停在打开页面时的那一档。

       This is a function and not a fixed switch, so when the window is
       resized, or the phone is turned, the intensity is worked out again
       instead of staying at whatever it was when the page opened. */
    var narrowScreen = window.matchMedia ? window.matchMedia("(max-width: 768px)") : null;
    var coarsePointer = window.matchMedia ? window.matchMedia("(pointer: coarse)") : null;

    function isLowPower() {
        var narrow = narrowScreen ? narrowScreen.matches : false;
        var coarse = coarsePointer ? coarsePointer.matches : false;

        return narrow || coarse;
    }

    /* 当前这一档的强度，resize 的时候会用它重新算
       The intensity of the current tier, used again when the page resizes */
    var lowPower = isLowPower();

    /* ---- 配色直接从现有 CSS 变量里读，不写死 RGB ----
       ---- The colours are read from the CSS variables, never hard-coded ----
       这样以后在 css/style.css 里换了主色，背景自动跟着变，
       不需要再来改这个文件。

       Change the main colour in css/style.css and the background follows
       along by itself. This file never has to be touched.

       CSS 变量里写的是十六进制，这里要的是 "r, g, b" 的形式，
       所以要把 #2a7fd4 变成 42, 127, 212。

       The variables hold hex values, but rgba() wants "r, g, b", so
       #2a7fd4 has to become 42, 127, 212. */
    function readColor(varName, fallback) {
        var raw = "";

        try {
            raw = (window.getComputedStyle(document.documentElement)
                .getPropertyValue(varName) || "").trim();
        } catch (err) {
            raw = "";
        }

        if (!raw) {
            return fallback;
        }

        /* 已经是 "r, g, b" 的形式，直接用 */
        /* Already in "r, g, b" form, use it as it is */
        if (raw.indexOf(",") !== -1) {
            return raw;
        }

        /* 十六进制，转成三段数字 */
        /* Hexadecimal, turned into three numbers */
        var hex = raw.replace("#", "");

        if (hex.length === 3) {
            hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
        }

        if (hex.length !== 6 || !/^[0-9a-fA-F]{6}$/.test(hex)) {
            return fallback;
        }

        var r = parseInt(hex.substr(0, 2), 16);
        var g = parseInt(hex.substr(2, 2), 16);
        var b = parseInt(hex.substr(4, 2), 16);

        return r + ", " + g + ", " + b;
    }

    /* 夜空的三档深蓝，和 hero 区一模一样
       The three deep blues of the night sky, the same as the hero's */
    var COL = {
        star:  readColor("--sky-star", "255, 255, 255"),
        gold:  readColor("--sky-gold", "245, 166, 35"),
        blue:  readColor("--sky-blue", "120, 180, 245"),
        ink:   readColor("--color-primary", "42, 127, 212")
    };

    /* ==========================================================================
       第 3 部分：小工具
       PART 3: LITTLE TOOLS
       ========================================================================== */

    function clamp(value, low, high) {
        if (value < low) {
            return low;
        }

        if (value > high) {
            return high;
        }

        return value;
    }

    function between(low, high) {
        return low + Math.random() * (high - low);
    }

    function pick(list) {
        return list[Math.floor(Math.random() * list.length)];
    }

    /* ==========================================================================
       第 4 部分：漂浮的字母和数字
       PART 4: THE FLOATING LETTERS AND NUMBERS
       --------------------------------------------------------------------------
       这些是背景里最"抢眼"的一层，所以要做得鲜明一点：
       白色和奶黄交替，衬线体，带一点点发亮的边缘。
       它们飘得很慢很轻，不会挡到正文。

       These are the liveliest layer of the background, so they are made a
       little brighter: white and cream gold in turn, a serif face, with a
       faint lit edge. They drift slowly and lightly, never over the text.
       ========================================================================== */

    /* 校园书香感的一组字符：字母、数字、少量符号
       A set of characters with a campus and bookish feel: letters,
       numbers and a few signs */
    var GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789".split("");

    /* 标点符号：书名号、引号、书香符号，各种都有
       Punctuation: book marks, quotes and bookish signs, a good spread of them */
    var PUNCTUATION = "《》「」『』【】（）〈〉·…—～~、，,。.；;：:？！?!＆&＃#％%＊*＋+－-＝=／/＼\\｜|‖“”‘’".split("");

    /* 偶尔来一个特别一点的书香符号
       Every now and then a slightly more bookish sign */
    var RARE_GLYPHS = "&*+·§¶†‡★☆✧✦❋❖◈◇◆▲▼◀▶※◇✦".split("");

    /* ==========================================================================
       第 4 部分之二：飘浮的书名
       PART 4B: THE FLOATING BOOK TITLES
       --------------------------------------------------------------------------
       这个网站有 13 本书，每一本都有中文名和英文名。
       这里把它们拆成一个个独立的词，各自漂在夜空里，
       像那些字母和标点一样。

       中文名和英文名不是绑在一起的，
       "活着" 和 "To Live" 会各自漂，各自出现，各自消失。

       This site has thirteen books, and every one of them has a Chinese
       name and an English one. Here they are split into separate words,
       each one drifting in the night sky on its own, like the letters and
       the punctuation do.

       The Chinese name and the English name are not tied together.
       "活着" and "To Live" drift apart, each appearing on its own.
       ========================================================================== */

    /* ---- 中文书名 ---- */
    var BOOK_TITLES_CN = [
        "活着", "小王子", "人类简史", "平凡的世界", "人间失格",
        "追风筝的人", "乡土中国", "消费社会", "国家与社会",
        "高等数学", "数据结构", "计算机网络", "普通物理"
    ];

    /* ---- 英文书名 ---- */
    var BOOK_TITLES_EN = [
        "To Live", "The Little Prince", "Sapiens", "The Ordinary World",
        "No Longer Human", "The Kite Runner", "From the Soil",
        "The Consumer Society", "The Nation and Society", "Advanced Mathematics",
        "Data Structures", "Computer Networks", "General Physics"
    ];

    /* 每一本书的字体：中文用宋体一类的衬线，英文用 Georgia
       The face of each book: a serif for the Chinese, Georgia for the English */
    var CN_FONT = "'Songti SC', 'STSong', 'SimSun', 'Noto Serif SC', serif";
    var EN_FONT = "Georgia, 'Times New Roman', serif";

    /* 一本书名是中文还是英文，决定用哪套字体
       Whether a title is Chinese or English decides the face it uses */
    function newBookTitle(spread) {
        var isCn = Math.random() < 0.5;
        var text = isCn ? pick(BOOK_TITLES_CN) : pick(BOOK_TITLES_EN);

        return {
            x: Math.random() * W,
            y: spread ? Math.random() * H : H + 40,
            /* 字号：书名比字母大一些，但也不能大到挡住正文
               The size: bigger than a letter, but not so big that it covers
               the text */
            size: between(20, 40),
            /* 上升速度：比字母慢，书名要慢慢飘
               The speed of the rise: slower than the letters, a title drifts */
            vy: -between(2.4, 6.5),
            /* 左右摇曳的幅度
               How far it sways to either side */
            sway: between(14, 44),
            swaySpeed: between(0.08, 0.20),
            phase: Math.random() * Math.PI * 2,
            /* 颜色：奶黄为主，白色点缀，中文书名偏暖一点
               The colour: mostly cream gold with some white, and the
               Chinese titles lean a little warmer */
            color: isCn
                ? (Math.random() < 0.55 ? COL.gold : COL.star)
                : (Math.random() < 0.40 ? COL.star : COL.gold),
            /* 透明度：比字母淡一点，书名是背景里的主角配角
               The opacity: a little softer than the letters, a title is the
               supporting lead of the background */
            alpha: between(0.26, 0.58),
            text: text,
            isCn: isCn,
            /* 轻微倾斜：字排版有点斜，才像手写的样子
               A slight tilt, so the type looks a little handwritten */
            tilt: between(-0.10, 0.10)
        };
    }

    function newWord(spread) {
        /* 三种来路：普通字母数字、标点符号、特别的书香符号
           Three ways in: an ordinary letter or number, a punctuation mark,
           or one of the rarer bookish signs */
        var roll = Math.random();
        var text;

        if (roll < 0.52) {
            text = pick(GLYPHS);
        } else if (roll < 0.86) {
            text = pick(PUNCTUATION);
        } else {
            text = pick(RARE_GLYPHS);
        }

        return {
            x: Math.random() * W,
            y: spread ? Math.random() * H : H + 40,
            /* 字号够大，在夜空上一眼就看得见
               Big enough to be seen at once on the night sky */
            size: between(34, 88),
            /* 上升速度，很慢
               The speed of the rise, very slow */
            vy: -between(4, 13),
            /* 左右摇曳的幅度
               How far it sways to either side */
            sway: between(10, 34),
            swaySpeed: between(0.10, 0.26),
            phase: Math.random() * Math.PI * 2,
            /* 颜色：白为主，奶黄点缀
               The colour: mostly white, with cream gold for company */
            color: Math.random() < 0.30 ? COL.gold : COL.star,
            /* 透明度：鲜明，要看得很清楚
               The opacity: bright, so it is seen clearly */
            alpha: between(0.45, 0.85),
            text: text
        };
    }

    /* ==========================================================================
       第 5 部分：星星
       PART 5: THE STARS
       --------------------------------------------------------------------------
       星星是夜空的主角，所以要够亮。
       每一颗有自己的亮度底线和摆动幅度，闪动的节奏也不同，
       这样整片天看起来是活的，而不是一起一伏。

       The stars are the main act of the night sky, so they have to be
       bright. Each one has its own floor and its own depth of swing, and
       they twinkle at different speeds, so the whole sky looks alive
       instead of breathing in unison.
       ========================================================================== */

    function newStar() {
        return {
            x: Math.random() * W,
            y: Math.random() * H,
            /* 半径比之前大，星星才看得清
               A bigger radius than before, so the star is actually seen */
            r: between(0.9, 2.9),
            /* 亮度底线明显提高
               The floor of the brightness is clearly higher now */
            base: between(0.30, 0.85),
            /* 摆动幅度
               The depth of the swing */
            amp: between(0.10, 0.28),
            /* 闪动速度，每颗不一样
               The speed of the twinkle, different for every star */
            speed: between(0.35, 1.25),
            phase: Math.random() * Math.PI * 2,
            /* 大部分是白的，少量带一点蓝或金
               Mostly white, a few with a touch of blue or gold */
            color: Math.random() < 0.72 ? COL.star
                : (Math.random() < 0.5 ? COL.blue : COL.gold)
        };
    }

    /* ==========================================================================
       第 6 部分：流星
       PART 6: THE METEORS
       --------------------------------------------------------------------------
       流星从斜上方划向斜下方，尾巴越远越淡。
       出现的频率不高：平均几秒才有一颗，平时整片天是安静的。

       A meteor runs from the upper side down to the lower side, its tail
       fading as it goes. They do not come often: on average one every few
       seconds, and in between the sky is quiet.
       ========================================================================== */

    function newMeteor(spread) {
        /* 起点在上方偏左或偏右，斜着往下走
           The start is up above, to one side or the other, running
           diagonally down */
        var fromLeft = Math.random() < 0.5;

        /* 斜率：大部分接近 45 度，有的陡一些、有的缓一些
           The slope: mostly near forty five degrees, some steeper and
           some shallower */
        var slope = between(0.62, 1.15);

        var startX = fromLeft ? between(-0.12, 0.34) * W : between(0.66, 1.12) * W;
        var startY = between(-0.16, 0.16) * H;

        return {
            x: startX,
            y: startY,
            /* 速度：快，但是一条细线，不是很粗的棒子
               The speed: quick, but a thin line and not a fat bar */
            vx: (fromLeft ? 1 : -1) * between(230, 400),
            vy: (fromLeft ? 1 : -1) * between(230, 400) * slope,
            /* 尾巴有多长（像素）
               How long the tail is, in pixels */
            length: between(90, 230),
            /* 整条流星能活多久
               How long the meteor lives */
            life: between(0, 1),
            /* 每次活多久
               How long each run lasts */
            span: between(0.85, 1.9),
            /* 亮度：温和，不刺眼
               The brightness: gentle, not harsh */
            alpha: between(0.42, 0.80),
            color: Math.random() < 0.78 ? COL.star : COL.gold,
            width: between(0.8, 1.9)
        };
    }

    /* ==========================================================================
       第 6 部分之二：像雨一样往下落的书页
       PART 6B: THE PAGES FALLING LIKE RAIN
       --------------------------------------------------------------------------
       原来 hero 里那种"书页像雨一样往下落"的效果很好看，
       但是它只在那一个区块里。

       这里把同样的感觉搬到整片夜空上：一张张小小的书页，
       从上面慢慢飘下来，落到下面就重新从上面开始。
       每张的快慢、摇摆、翻转都不一样，所以看着像雨而不是像网格。

       画在 canvas 上，不用真的 HTML 元素，所以很轻。
       而且现在背景里也有星星、有流星、有书页，
       一整片夜空就完整了。

       The falling pages in the hero look good, but they only live in that
       one block. Here the same feeling is brought over to the whole night
       sky: little sheets of paper drifting down, and when one goes off
       the bottom it starts again at the top. Each one has its own speed,
       sway and turn, so it reads as rain and not as a grid.

       They are drawn on the canvas rather than as real HTML elements, so
       they cost very little. And now the sky has stars, meteors and pages
       in it, and the whole night sky is complete.
       ========================================================================== */

    function newRain() {
        /* 每张纸的大小：小小的，看得清但不会抢戏
           The size of each sheet: small enough to read, not enough to
           take over */
        var w = between(9, 22);

        return {
            x: Math.random() * (W + 120) - 60,
            y: Math.random() * (H + 200) - 200,
            w: w,
            h: w * between(1.18, 1.42),
            /* 飘落速度：慢，才是"雨"不是"雪崩"
               The falling speed: slow, so it reads as rain and not as an
               avalanche */
            vy: between(13, 34),
            /* 左右摇摆
               The sway to either side */
            swayAmp: between(8, 26),
            swaySpeed: between(0.16, 0.42),
            phase: Math.random() * Math.PI * 2,
            /* 自转角度和翻滚速度
               The angle it is turned at, and how fast it tumbles */
            spin: between(-0.22, 0.22),
            tumble: between(-0.5, 0.5),
            angle: Math.random() * Math.PI * 2,
            /* 透明度：很低，是背景，不是主角
               The opacity: very low, it is background and not the main
               act */
            alpha: between(0.10, 0.30),
            /* 颜色：奶黄的多一点，像书页被灯光照着
               The colour: a little more cream gold, like a page lit by
               a lamp */
            color: Math.random() < 0.34 ? COL.gold : COL.star,
            /* 有几成带卷边
               How many have a turned-up corner */
            curl: Math.random() < 0.5
        };
    }

    /* ---- 画一张飘落的纸 ---- */
    /* ---- Draw one falling sheet ---- */
    function drawRain(p) {
        var sway = Math.sin(time * p.swaySpeed + p.phase) * p.swayAmp;

        ctx.save();
        ctx.translate(p.x + sway, p.y);

        /* 翻滚：把纸按纵轴转一下，看起来才像纸在翻。
           老的浏览器可能没有 transform()，那就用 translate 加 scale 代替，
           没有也不会把整个动画弄坏。
           The tumble: turn the sheet on its vertical axis, so it looks
           like paper turning over. Older browsers may not have
           transform(), so a translate and a scale stand in, and if even
           that is missing the animation still runs. */
        var cosA = Math.cos(p.angle);

        if (typeof ctx.transform === "function") {
            ctx.transform(cosA, 0, p.spin, 1, 0, 0);
        } else {
            ctx.scale(cosA > 0 ? cosA : 0.1, 1);
        }

        var a = p.alpha;

        /* ---- 纸面 ---- */
        ctx.fillStyle = "rgba(" + p.color + "," + (a * 0.30).toFixed(3) + ")";
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);

        /* ---- 左边的一条装订线，纸才认得出来 ---- */
        /* The binding line down the left, so it reads as a sheet */
        ctx.fillStyle = "rgba(" + p.color + "," + (a * 0.95).toFixed(3) + ")";
        ctx.fillRect(-p.w / 2, -p.h / 2, Math.max(1, p.w * 0.10), p.h);

        /* ---- 纸上的几行淡淡的字 ---- */
        /* A few faint lines of text on the paper */
        ctx.fillStyle = "rgba(" + p.color + "," + (a * 0.55).toFixed(3) + ")";

        var rows = 3;

        for (var r = 1; r <= rows; r++) {
            var ly = -p.h / 2 + (p.h / (rows + 1)) * r;
            var lw = p.w * (r === rows ? 0.40 : 0.66);

            ctx.fillRect(-p.w / 2 + p.w * 0.22, ly, lw, Math.max(0.6, p.h * 0.022));
        }

        /* ---- 卷边：右下角多一小块 ---- */
        /* The turned-up corner: a little extra at the bottom right */
        if (p.curl) {
            ctx.fillStyle = "rgba(" + p.color + "," + (a * 0.70).toFixed(3) + ")";
            ctx.fillRect(p.w / 2 - p.w * 0.28, p.h / 2 - p.h * 0.10,
                p.w * 0.28, p.h * 0.10);
        }

        /* ---- 纸边：一圈很淡的亮边 ---- */
        /* The edge of the sheet: a very faint bright line */
        ctx.strokeStyle = "rgba(" + p.color + "," + (a * 0.65).toFixed(3) + ")";
        ctx.lineWidth = 0.7;
        ctx.strokeRect(-p.w / 2, -p.h / 2, p.w, p.h);

        ctx.restore();
    }

    /* ==========================================================================
       第 7 部分：画出那些东西
       PART 7: BUILDING THE SCENE
       ========================================================================== */

    var stars = [];
    var words = [];
    var titles = [];
    var meteors = [];
    var rain = [];

    var W = 0;
    var H = 0;
    var dpr = 1;
    var time = 0;

    /* 流星的出场节奏：安静的时候很长，来一颗的时候很热闹
       The rhythm of the meteors: long stretches of quiet, then a
       short burst of excitement */
    var meteorCooldown = 2.5;

    function build() {
        var factor = lowPower ? 0.45 : 1;

        /* ---- 星星：数量按面积算，屏幕大小不同疏密看着一样 ---- */
        /* The stars: the count follows the area, so it looks the same on
           any screen */
        var starCount = clamp(Math.round((W * H) / 5200 * factor), 60, 340);

        stars = [];

        for (var i = 0; i < starCount; i++) {
            stars.push(newStar());
        }

        /* ---- 漂浮的字母、数字和标点符号 ---- */
        var wordCount = Math.max(14, Math.round(34 * factor));

        words = [];

        for (var w = 0; w < wordCount; w++) {
            words.push(newWord(true));
        }

        /* ---- 飘浮的书名：中文和英文各自单独漂 ---- */
        /* The floating titles: the Chinese and the English drift on their own */
        var titleCount = Math.max(6, Math.round(14 * factor));

        titles = [];

        for (var t = 0; t < titleCount; t++) {
            titles.push(newBookTitle(true));
        }

        /* ---- 像雨一样飘落的书页 ---- */
        /* The pages falling like rain */
        var rainCount = Math.max(8, Math.round(22 * factor));

        rain = [];

        for (var r = 0; r < rainCount; r++) {
            rain.push(newRain());
        }

        /* ---- 流星：一次只放几颗在飞 ---- */
        meteors = [];

        time = 0;
        meteorCooldown = between(1.6, 4.2);
    }

    /* ==========================================================================
       第 8 部分：量好画布
       PART 8: MEASURING THE CANVAS
       ========================================================================== */

    function resize() {
        /* 先把强度这一档重新算一遍：窗口尺寸变了，
           手机和电脑之间来回切换，这一档也要跟着变。

           Work out the tier again first: when the window changes, or the
           page moves between a phone and a computer, the tier changes too. */
        lowPower = isLowPower();

        var rect = scene.getBoundingClientRect();

        W = Math.max(1, Math.round(rect.width || window.innerWidth));
        H = Math.max(1, Math.round(rect.height || window.innerHeight));

        /* 像素比：手机上封顶 1.5，桌面上封顶 2，
           省得在高分屏上画太多像素。
           The pixel ratio: capped at 1.5 on a phone and at 2 on a
           desktop, so a high density screen is not asked for too many
           pixels. */
        var wanted = window.devicePixelRatio || 1;

        dpr = lowPower ? Math.min(wanted, 1.5) : Math.min(wanted, 2);

        canvas.width = Math.round(W * dpr);
        canvas.height = Math.round(H * dpr);

        canvas.style.width = W + "px";
        canvas.style.height = H + "px";

        try {
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        } catch (err) {
            /* 有些旧浏览器没有 setTransform，忽略即可
               Some older browsers have no setTransform, never mind */
        }

        build();
    }

    /* ==========================================================================
       第 9 部分：一帧一帧地画
       PART 9: DRAWING IT FRAME BY FRAME
       ========================================================================== */

    function drawScene(dt) {
        ctx.clearRect(0, 0, W, H);

        /* ---- 星星：每颗按自己的节奏闪 ---- */
        /* The stars: each one twinkles at its own speed */
        for (var i = 0; i < stars.length; i++) {
            var star = stars[i];

            var starAlpha = star.base + Math.sin(time * star.speed + star.phase) * star.amp;

            if (starAlpha <= 0.02) {
                continue;
            }

            ctx.beginPath();
            ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
            ctx.fillStyle = "rgba(" + star.color + "," + Math.min(starAlpha, 1).toFixed(3) + ")";
            ctx.fill();

            /* 亮星带一点点光晕，看起来更像星星
               The brighter ones get a little halo, so they look like
               stars and not like dots */
            if (starAlpha > 0.62) {
                ctx.beginPath();
                ctx.arc(star.x, star.y, star.r * 2.9, 0, Math.PI * 2);
                ctx.fillStyle = "rgba(" + star.color + "," + (starAlpha * 0.16).toFixed(3) + ")";
                ctx.fill();
            }
        }

        /* ---- 流星：线段加一条渐淡的尾巴 ---- */
        /* The meteors: a line and a tail that fades away */
        for (var m = 0; m < meteors.length; m++) {
            var meteor = meteors[m];

            /* 流星走过的方向，就是拖尾的方向
               The way the meteor travels is the way the tail points */
            var speed = Math.sqrt(meteor.vx * meteor.vx + meteor.vy * meteor.vy) || 1;

            var tailX = meteor.x - (meteor.vx / speed) * meteor.length;
            var tailY = meteor.y - (meteor.vy / speed) * meteor.length;

            /* 整条流星的亮度：出场时快速亮起，然后慢慢暗下去
               The brightness of the whole meteor: it comes up quickly
               and then fades away slowly */
            var fade = Math.sin(Math.min(meteor.life, 1) * Math.PI);

            var headAlpha = meteor.alpha * fade;

            if (headAlpha <= 0.02) {
                continue;
            }

            /* 尾巴：从头到尾越来越淡
               The tail: fainter and fainter from the head to the end */
            var steps = 9;

            for (var s = 1; s <= steps; s++) {
                var t = s / steps;

                var px = meteor.x + (tailX - meteor.x) * t;
                var py = meteor.y + (tailY - meteor.y) * t;

                var tailAlpha = headAlpha * (1 - t) * 0.62;

                if (tailAlpha <= 0.01) {
                    continue;
                }

                ctx.beginPath();
                ctx.arc(px, py, meteor.width * (1 - t * 0.55), 0, Math.PI * 2);
                ctx.fillStyle = "rgba(" + meteor.color + "," + tailAlpha.toFixed(3) + ")";
                ctx.fill();
            }

            /* 星星的那一头最亮
               The head of the meteor is the brightest part */
            ctx.beginPath();
            ctx.arc(meteor.x, meteor.y, meteor.width * 1.35, 0, Math.PI * 2);
            ctx.fillStyle = "rgba(" + meteor.color + "," + headAlpha.toFixed(3) + ")";
            ctx.fill();
        }

        /* ---- 像雨一样飘落的书页 ---- */
        /* The pages falling like rain */
        for (var rn = 0; rn < rain.length; rn++) {
            drawRain(rain[rn]);
        }

        /* ---- 漂浮的字母、数字和标点符号 ---- */
        /* The floating letters, numbers and punctuation */
        for (var w = 0; w < words.length; w++) {
            var word = words[w];

            /* 上下飘，左右摇
               Up and down, and swaying to either side */
            var offsetX = Math.sin(time * word.swaySpeed + word.phase) * word.sway;

            ctx.save();
            ctx.translate(word.x + offsetX, word.y);
            ctx.font = "italic " + word.size.toFixed(0) + "px Georgia, 'Times New Roman', serif";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";

            /* 一层淡淡的光晕，让字在深蓝的夜空上很立得住
               A soft halo, so the characters hold their own on the deep
               blue night sky */
            ctx.shadowColor = "rgba(" + word.color + "," + (word.alpha * 0.75).toFixed(3) + ")";
            ctx.shadowBlur = word.size * 0.42;

            /* 一层淡淡的描边，让字更清楚
               A faint outline, so the characters are clearer */
            ctx.fillStyle = "rgba(" + word.color + "," + (word.alpha * 0.30).toFixed(3) + ")";
            ctx.fillText(word.text, 1.8, 1.8);

            ctx.fillStyle = "rgba(" + word.color + "," + word.alpha.toFixed(3) + ")";
            ctx.fillText(word.text, 0, 0);

            ctx.restore();
        }

        /* ---- 飘浮的书名：中文和英文各自一个，独立漂动 ---- */
        /* The floating book titles: the Chinese and the English drift apart */
        for (var ti = 0; ti < titles.length; ti++) {
            var title = titles[ti];

            var titleOffsetX = Math.sin(time * title.swaySpeed + title.phase) * title.sway;

            ctx.save();
            ctx.translate(title.x + titleOffsetX, title.y);

            /* 轻微倾斜，像手写排的
               A slight tilt, as if it were set by hand */
            ctx.rotate(title.tilt);

            ctx.font = title.isCn
                ? title.size.toFixed(0) + "px " + CN_FONT
                : "italic " + title.size.toFixed(0) + "px " + EN_FONT;
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";

            /* 一层柔光，书名在夜空上也立得住
               A soft glow, so the title holds its own on the night sky */
            ctx.shadowColor = "rgba(" + title.color + "," + (title.alpha * 0.70).toFixed(3) + ")";
            ctx.shadowBlur = title.size * 0.55;

            /* 一层淡淡的描边，让字更清楚
               A faint outline, so the characters are clearer */
            ctx.fillStyle = "rgba(" + title.color + "," + (title.alpha * 0.28).toFixed(3) + ")";
            ctx.fillText(title.text, 1.4, 1.4);

            ctx.fillStyle = "rgba(" + title.color + "," + title.alpha.toFixed(3) + ")";
            ctx.fillText(title.text, 0, 0);

            ctx.restore();
        }
    }

    /* ==========================================================================
       第 10 部分：走一步
       PART 10: TAKING A STEP
       ========================================================================== */

    function step(dt) {
        time += dt;

        /* ---- 星星停在原地，只闪 ---- */
        /* The stars stay where they are and only twinkle */
        for (var i = 0; i < stars.length; i++) {
            /* nothing to move, the twinkle is worked out in drawScene */
        }

        /* ---- 字母数字慢慢往上飘，飘出画面就从底下回来 ---- */
        /* The letters and numbers drift up, and come back from the bottom
           once they have left the screen */
        for (var w = 0; w < words.length; w++) {
            var word = words[w];

            word.y += word.vy * dt;

            if (word.y < -60) {
                word.y = H + 60;
                word.x = Math.random() * W;

                /* 重新挑一个字符出来：字母、数字、标点，都可能
                   Pick a new character: a letter, a number, a sign */
                var roll = Math.random();
                var nextText;

                if (roll < 0.52) {
                    nextText = pick(GLYPHS);
                } else if (roll < 0.86) {
                    nextText = pick(PUNCTUATION);
                } else {
                    nextText = pick(RARE_GLYPHS);
                }

                word.text = nextText;
            }
        }

        /* ---- 书名也慢慢往上飘，飘出画面就从底下回来 ---- */
        /* The titles drift up as well, and come back from the bottom once
           they have left the screen */
        for (var ti = 0; ti < titles.length; ti++) {
            var title = titles[ti];

            title.y += title.vy * dt;

            if (title.y < -60) {
                title.y = H + 60;
                title.x = Math.random() * W;

                /* 中文名和英文名各自重新挑一个，中英文不绑定
                   Pick a new title, Chinese or English, never both at once */
                var isCn = Math.random() < 0.5;

                title.isCn = isCn;
                title.text = isCn ? pick(BOOK_TITLES_CN) : pick(BOOK_TITLES_EN);
                title.tilt = between(-0.10, 0.10);
            }
        }

        /* ---- 飘落的书页：慢慢往下掉，掉出画面就从上面回来 ---- */
        /* The falling pages: they drift down, and come back from the top
           once they have left the screen */
        for (var rn = 0; rn < rain.length; rn++) {
            var page = rain[rn];

            page.y += page.vy * dt;
            page.angle += page.tumble * dt;

            if (page.y > H + 40) {
                page.y = -page.h - 40;
                page.x = Math.random() * (W + 120) - 60;
            }
        }

        /* ---- 流星往前走，走完就消失 ---- */
        /* The meteors travel on, and vanish when they are done */
        var alive = [];

        for (var m = 0; m < meteors.length; m++) {
            var meteor = meteors[m];

            meteor.x += meteor.vx * dt;
            meteor.y += meteor.vy * dt;
            meteor.life += dt / meteor.span;

            if (meteor.life < 1 && meteor.y < H + 200 && meteor.x > -400 && meteor.x < W + 400) {
                alive.push(meteor);
            }
        }

        meteors = alive;

        /* ---- 该来一颗新的流星了吗 ---- */
        /* Is it time for a new meteor */
        meteorCooldown -= dt;

        if (meteorCooldown <= 0) {
            /* 一次来一颗，安静为主，偶尔两颗一起
               One at a time, mostly quiet, now and then two together */
            meteors.push(newMeteor(false));

            if (Math.random() < 0.18) {
                meteors.push(newMeteor(false));
            }

            /* 下一颗等多久：安静的时间长一点
               How long until the next one: the quiet stretches are longer */
            meteorCooldown = between(2.4, 7.5) * (lowPower ? 1.6 : 1);
        }
    }

    /* ==========================================================================
       第 11 部分：动画的开关
       PART 11: THE SWITCHES OF THE ANIMATION
       ========================================================================== */

    var rafId = null;
    var running = false;
    var lastStamp = 0;

    function frame(stamp) {
        if (!running) {
            return;
        }

        /* 每帧的步长最长 0.05 秒。
           从别的标签页切回来的时候，画面不会一下子跳过去。
           The step is at most 0.05 seconds, so coming back from another tab
           does not make the picture jump. */
        var dt = lastStamp ? Math.min((stamp - lastStamp) / 1000, 0.05) : 0.016;

        lastStamp = stamp;

        if (!reduceMotion) {
            step(dt);
        }

        /* 画的时候万一出了错，就安静地停下这一帧，
           不能让一个错误把整个动画弄死，页面还在就行。
           If something goes wrong while drawing, quietly skip this frame.
           One error must never kill the whole animation, the page has to
           carry on. */
        try {
            drawScene(dt);
        } catch (err) {
            stop();
            return;
        }

        if (!reduceMotion) {
            rafId = window.requestAnimationFrame(frame);
        }
    }

    function start() {
        if (running || reduceMotion) {
            return;
        }

        running = true;
        lastStamp = 0;
        rafId = window.requestAnimationFrame(frame);
    }

    function stop() {
        running = false;

        /* rafId 用 null 表示"没有在跑"，不用数字 0，
           因为 0 在有的浏览器里也是合法的句柄。
           rafId is null when nothing is running, never the number 0,
           because 0 is a legal handle in some browsers. */
        if (rafId !== null) {
            window.cancelAnimationFrame(rafId);
            rafId = null;
        }
    }

    /* ==========================================================================
       第 12 部分：事件
       PART 12: THE EVENTS
       ========================================================================== */

    /* ---- 窗口大小变了，过一会儿再重新量 ---- */
    var resizeTimer = null;

    window.addEventListener("resize", function () {
        window.clearTimeout(resizeTimer);
        resizeTimer = window.setTimeout(resize, 180);
    });

    window.addEventListener("orientationchange", function () {
        window.setTimeout(resize, 260);
    });

    /* ---- 切到后台就停下来，省电省 CPU ---- */
    document.addEventListener("visibilitychange", function () {
        if (document.hidden) {
            stop();
        } else {
            start();
        }
    });

    /* ==========================================================================
       第 13 部分：启动
       PART 13: STARTING UP
       ========================================================================== */

    resize();

    if (reduceMotion) {
        /* 只画一张静止的画面，然后不再动
           Draw one still picture, and then nothing moves any more */
        drawScene(0);
    } else {
        /* 先画一帧。
           浏览器在标签页看不见的时候不会执行 requestAnimationFrame，
           所以如果是在后台打开的页面，一开始会是空的。
           先画一帧，页面一打开就有星星和书页，不会闪一下空白。
           动画本身还是要等标签页可见了才会动。

           Draw one frame first. A browser does not run requestAnimationFrame
           while the tab is hidden, so a page opened in the background would
           start out empty. One frame up front means the stars and the pages
           are there the moment the page opens, with no flash of empty sky.
           The animation itself still waits until the tab is visible. */
        drawScene(0);

        start();
    }
})();
