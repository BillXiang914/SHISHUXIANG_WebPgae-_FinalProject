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

    /* 偶尔来一个特别一点的书香符号
       Every now and then a slightly more bookish sign */
    var RARE_GLYPHS = "&*+·§¶†‡".split("");

    function newWord(spread) {
        var isRare = Math.random() < 0.16;

        var text = isRare ? pick(RARE_GLYPHS) : pick(GLYPHS);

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
       第 7 部分：画出那些东西
       PART 7: BUILDING THE SCENE
       ========================================================================== */

    var stars = [];
    var words = [];
    var meteors = [];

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

        /* ---- 漂浮的字母和数字 ---- */
        var wordCount = Math.max(7, Math.round(16 * factor));

        words = [];

        for (var w = 0; w < wordCount; w++) {
            words.push(newWord(true));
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

        /* ---- 漂浮的字母和数字 ---- */
        /* The floating letters and numbers */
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
                word.text = Math.random() < 0.16 ? pick(RARE_GLYPHS) : pick(GLYPHS);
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

        drawScene(dt);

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
        start();
    }
})();
