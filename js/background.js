/* ==========================================================================
   拾书巷 · 动态背景层 background.js
   Shishuxiang · The Dynamic Background Layer
   --------------------------------------------------------------------------
   这个文件只负责画背景，不碰任何业务逻辑。
   它不改数据、不改名、不删除任何已有功能，
   只是在画布上画几个很淡的星点、粒子和漂浮的单词。

   This file paints the background and touches no business logic.
   It changes no data, renames nothing and removes nothing. It only draws a
   few very faint stars, particles and floating words on a canvas.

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

    var COL = {
        ink:   readColor("--color-primary", "42, 127, 212"),
        gold:  readColor("--color-secondary", "245, 166, 35"),
        slate: readColor("--color-text-muted", "123, 139, 156")
    };

    /* ==========================================================================
       第 3 部分：状态和小工具
       PART 3: THE STATE AND A FEW HELPERS
       ========================================================================== */

    var W = 0;             /* 舞台宽度  Stage width */
    var H = 0;             /* 舞台高度  Stage height */
    var DPR = 1;           /* 屏幕密度  Screen density */

    var stars = [];        /* 星光  The stars */
    var words = [];        /* 漂浮的单词  The floating words */
    var motes = [];        /* 知识粒子  The knowledge motes */

    var time = 0;          /* 走过的秒数  Seconds elapsed */
    var lastStamp = 0;     /* 上一帧的时刻  The stamp of the last frame */
    var rafId = null;      /* 动画的句柄  The handle of the animation */
    var running = false;   /* 动画在不在跑  Whether the animation runs */

    /* 漂浮的词，都是和书有关的小词
       The floating words, all small words to do with books */
    var WORD_POOL = [
        "book", "page", "read", "share", "note", "novel",
        "study", "text", "chapter", "A", "B", "C", "a", "b", "c"
    ];

    function clamp(value, low, high) {
        if (value < low) { return low; }
        if (value > high) { return high; }
        return value;
    }

    function between(low, high) {
        return low + Math.random() * (high - low);
    }

    function pick(list) {
        return list[(Math.random() * list.length) | 0];
    }

    /* ==========================================================================
       第 4 部分：造出背景里的东西
       PART 4: MAKING THE THINGS IN THE BACKGROUND
       ========================================================================== */

    /* ---- 一个漂浮的单词 ---- */
    function newWord(spread) {
        return {
            text: pick(WORD_POOL),
            x: Math.random() * W,
            /* 初次出场时铺满整个舞台，之后从底下慢慢升上来
               When it first appears it is spread over the whole stage,
               after that it rises slowly from below */
            y: spread ? Math.random() * H : H + between(40, 160),
            size: between(11, 31),
            /* 每秒只升 3 到 12 像素，非常慢
               It rises 3 to 12 pixels a second, very slowly */
            vy: -between(3, 12),
            vx: between(-1.5, 1.5),
            swayAmp: between(5, 19),      /* 左右摇的幅度  The width of the sway */
            swaySpeed: between(0.12, 0.34),
            phase: Math.random() * Math.PI * 2,
            rotation: between(-0.15, 0.15),
            vRotation: between(-0.008, 0.008),
            /* 极低的透明度，绝不抢正文
               A very low opacity, it never competes with the text */
            alpha: between(0.035, 0.09),
            color: Math.random() < 0.5 ? COL.ink : COL.slate
        };
    }

    /* ---- 一个知识粒子 ---- */
    function newMote(spread) {
        return {
            x: Math.random() * W,
            y: spread ? Math.random() * H : H + 20,
            r: between(0.8, 2.8),
            vy: -between(4, 16),
            vx: between(-3, 3),
            speed: between(0.4, 1.3),
            phase: Math.random() * Math.PI * 2,
            alpha: between(0.06, 0.16),
            color: Math.random() < 0.3 ? COL.gold : COL.ink
        };
    }

    /* ==========================================================================
       第 5 部分：布置整个舞台
       PART 5: SETTING UP THE WHOLE STAGE
       ========================================================================== */

    function build() {
        var factor = lowPower ? 0.45 : 1;

        /* ---- 微弱闪烁的星点 ---- */
        /* 数量按面积算，屏幕大小不同疏密看着一样
           The count follows the area, so it looks the same on any screen */
        var starCount = clamp(Math.round((W * H) / 26000 * factor), 14, 90);

        stars = [];

        for (var i = 0; i < starCount; i++) {
            stars.push({
                x: Math.random() * W,
                y: Math.random() * H,
                r: between(0.5, 1.7),
                /* 基础亮度和晃动的幅度，亮度始终很低
                   The base brightness and the depth of the swing, both low */
                base: between(0.07, 0.20),
                amp: between(0.04, 0.13),
                speed: between(0.25, 0.85),
                phase: Math.random() * Math.PI * 2,
                color: Math.random() < 0.35 ? COL.gold : COL.slate
            });
        }

        /* ---- 漂浮的单词和字母 ---- */
        var wordCount = Math.max(4, Math.round(14 * factor));

        words = [];

        for (var w = 0; w < wordCount; w++) {
            words.push(newWord(true));
        }

        /* ---- 柔和流动的知识粒子 ---- */
        var moteCount = Math.max(6, Math.round(24 * factor));

        motes = [];

        for (var m = 0; m < moteCount; m++) {
            motes.push(newMote(true));
        }

        time = 0;
    }

    /* ==========================================================================
       第 6 部分：量好画布
       PART 6: MEASURING THE CANVAS
       ========================================================================== */

    function resize() {
        /* 先把强度这一档重新算一遍：窗口尺寸变了，
           手机和电脑之间来回切换，这一档也要跟着变。
           Work out the tier again first: when the window changes, or the
           page moves between a phone and a computer, the tier changes too. */
        lowPower = isLowPower();

        var rect = scene.getBoundingClientRect();

        W = Math.max(1, Math.round(rect.width));
        H = Math.max(1, Math.round(rect.height));

        /* 高分屏上把画布放大，线条才不会被拉粗；
           手机上封顶 1.5，免得白白吃内存。
           On a high density screen the canvas is enlarged so the strokes do
           not come out thick; on a phone it stops at 1.5 to spare memory. */
        DPR = Math.min(window.devicePixelRatio || 1, lowPower ? 1.5 : 2);

        canvas.width = Math.round(W * DPR);
        canvas.height = Math.round(H * DPR);
        canvas.style.width = W + "px";
        canvas.style.height = H + "px";
        ctx.setTransform(DPR, 0, 0, DPR, 0, 0);

        build();

        if (reduceMotion) {
            drawScene(0);
        }
    }

    /* ==========================================================================
       第 7 部分：画一帧
       PART 7: DRAWING ONE FRAME
       ========================================================================== */

    function drawScene(dt) {
        /* 要求减少动效时，位置一点不推进
           When less motion is asked for, nothing moves at all */
        var move = reduceMotion ? 0 : dt;

        ctx.clearRect(0, 0, W, H);

        /* ---- 1. 星点：微弱地闪 ---- */
        var i;

        for (i = 0; i < stars.length; i++) {
            var star = stars[i];
            var starAlpha = star.base + Math.sin(time * star.speed + star.phase) * star.amp;

            if (starAlpha <= 0.01) {
                continue;
            }

            ctx.beginPath();
            ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
            ctx.fillStyle = "rgba(" + star.color + "," + starAlpha.toFixed(3) + ")";
            ctx.fill();
        }

        /* ---- 2. 知识粒子：柔和地往上飘 ---- */
        for (i = 0; i < motes.length; i++) {
            var mote = motes[i];

            mote.y += mote.vy * move;
            mote.x += (mote.vx + Math.sin(time * mote.speed + mote.phase) * 10) * move;

            if (mote.y < -30) {
                motes[i] = newMote(false);
                continue;
            }

            var moteAlpha = mote.alpha * (0.55 + 0.45 * Math.sin(time * mote.speed * 1.7 + mote.phase));

            if (moteAlpha <= 0.005) {
                continue;
            }

            ctx.beginPath();
            ctx.arc(mote.x, mote.y, mote.r, 0, Math.PI * 2);
            ctx.fillStyle = "rgba(" + mote.color + "," + moteAlpha.toFixed(3) + ")";
            ctx.fill();
        }

        /* ---- 3. 漂浮的单词和字母：慢慢上浮，左右摇一摇 ---- */
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";

        for (i = 0; i < words.length; i++) {
            var word = words[i];

            word.y += word.vy * move;
            word.x += (word.vx + Math.sin(time * word.swaySpeed + word.phase) * word.swayAmp) * move;
            word.rotation += word.vRotation * move;

            if (word.y < -70) {
                words[i] = newWord(false);
                continue;
            }

            ctx.save();
            ctx.translate(word.x, word.y);
            ctx.rotate(word.rotation);
            ctx.font = '400 ' + word.size.toFixed(1) + 'px Georgia, "Times New Roman", serif';
            ctx.fillStyle = "rgba(" + word.color + "," + word.alpha.toFixed(3) + ")";
            ctx.fillText(word.text, 0, 0);
            ctx.restore();
        }
    }

    /* ==========================================================================
       第 8 部分：主循环
       PART 8: THE MAIN LOOP
       ========================================================================== */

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
            time += dt;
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
       第 9 部分：事件
       PART 9: THE EVENTS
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
       第 10 部分：启动
       PART 10: STARTING UP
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
