/* ==========================================================================
   拾书巷 · 动效层 motion.js
   Shishuxiang · Motion Layer
   --------------------------------------------------------------------------
   这个文件只负责"什么时候动"，不碰任何业务逻辑。
   它不改动数据、不改名、不删除任何已有功能，
   只是在已有的元素上多挂一个 class、写一个 CSS 变量。

   This file only decides when things move. It touches no business logic.
   It changes no data, renames nothing and removes nothing. It only hangs
   one extra class on the existing elements and writes one CSS variable.
   ========================================================================== */

/* ==========================================================================
   第 1 部分：能力检测
   PART 1: CAPABILITY DETECTION
   --------------------------------------------------------------------------
   这一段只读环境，不改环境。
   这一段决定了两件事：要不要关闭模糊和错峰，以及要不要尊重系统的
   "减少动态效果"设置。

   This block only reads the environment. It decides two things: whether
   to drop the blur and the stagger, and whether to respect the system's
   request for less motion.
   ========================================================================== */

var MOTION_LITE = false;      /* 低性能设备  Low-powered device */
var MOTION_REDUCED = false;   /* 系统要求减少动效  The system asks for less motion */

/* ---- 系统偏好：prefers-reduced-motion  |  The system preference ---- */
if (window.matchMedia) {
    var mqReduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    MOTION_REDUCED = mqReduced.matches;

    /* 偏好可以在运行中改变，这里跟着变  |  The preference can change while the page is open */
    var onReducedChange = function (event) {
        MOTION_REDUCED = event.matches;
        document.documentElement.classList.toggle("mx-reduced", MOTION_REDUCED);
    };

    if (typeof mqReduced.addEventListener === "function") {
        mqReduced.addEventListener("change", onReducedChange);
    } else if (typeof mqReduced.addListener === "function") {
        mqReduced.addListener(onReducedChange);
    }
}

/* ---- 低性能设备判断  |  Picking out low-powered devices ---- */
(function detectLiteDevice() {
    var memory = navigator.deviceMemory;           /* 内存 GB  Memory in GB */
    var cores = navigator.hardwareConcurrency;   /* 核心数  Core count */
    var saveData = navigator.connection && navigator.connection.saveData === true;

    if (saveData || (typeof memory === "number" && memory <= 4) ||
        (typeof cores === "number" && cores <= 4)) {
        MOTION_LITE = true;
    }
})();

/* ---- 把结果写到 html 上，CSS 靠它判断  |  The CSS reads the result from here ---- */
document.documentElement.classList.toggle("mx-lite", MOTION_LITE);
document.documentElement.classList.toggle("mx-reduced", MOTION_REDUCED);

/* ==========================================================================
   第 2 部分：滚动入场
   PART 2: REVEAL ON SCROLL
   --------------------------------------------------------------------------
   用 IntersectionObserver 观察带 .mx-reveal 的元素，
   进入画面时加上 .mx-in，就动起来了。
   观察一次就不再观察，所以不会来回闪。

   An IntersectionObserver watches the elements marked .mx-reveal. When one
   comes into view it gets .mx-in and the motion starts. It is unobserved
   straight away, so nothing ever flickers back.
   ========================================================================== */

/* 一个容器里的元素按顺序错峰  |  The elements inside one container step forward in turn */
function mxGroupBy(selector, containerSelector) {
    var groups = {};
    var nodes = document.querySelectorAll(selector);

    for (var i = 0; i < nodes.length; i++) {
        var container = nodes[i].closest(containerSelector);
        var key = container ? (container.id || container.className || "mx-default") : "mx-default";
        if (!groups[key]) {
            groups[key] = [];
        }
        groups[key].push(nodes[i]);
    }

    return groups;
}

/* ---- 给一组元素排好错峰顺序  |  Numbering a group for the stagger ---- */
function mxApplyStagger(nodes) {
    for (var i = 0; i < nodes.length; i++) {
        /* 超过上限就不再累加，避免最后一个等太久  |  Past the cap the delay stops growing */
        var index = Math.min(i, 8);
        nodes[i].style.setProperty("--mx-i", index);
    }
}

/* ---- 给一组元素挂上入场类  |  Marking a group for the entrance ---- */
function mxPrepare(nodes) {
    for (var i = 0; i < nodes.length; i++) {
        nodes[i].classList.add("mx-reveal");
    }
    mxApplyStagger(nodes);

    /* 强制浏览器先算一次样式，这样初始的透明状态落实了，
       后面加上 .mx-in 的时候过渡才会真的跑起来，元素不会先闪一下再动。
       Force one style calculation so the transparent starting state is
       committed. The transition then runs properly when .mx-in arrives,
       instead of the element flashing before it moves. */
    if (nodes.length > 0) {
        void nodes[0].offsetHeight;
    }
}

/* ---- 主入口  |  The main entrance routine ---- */
function initMotionReveal() {
    /* 卡片：首页画廊和书单页网格  |  The cards on the home page and in the catalogue */
    /* 入场类挂在外层的链接上，内层的卡片留给悬停动效，两层各管各的
       The entrance class goes on the outer link and the card inside keeps
       the hover motion, so the two never touch the same transform. */
    var cardGroups = mxGroupBy(".book-card-link", ".gallery-container, .book-grid");

    for (var key in cardGroups) {
        if (Object.prototype.hasOwnProperty.call(cardGroups, key)) {
            mxPrepare(cardGroups[key]);
        }
    }

    /* 系统要求减少动效时，什么都不用做，CSS 会直接显示全部内容
       When the system asks for less motion there is nothing to do here.
       The CSS simply shows everything. */
    if (MOTION_REDUCED || MOTION_LITE) {
        var ready = document.querySelectorAll(".mx-reveal");
        for (var r = 0; r < ready.length; r++) {
            ready[r].classList.add("mx-in");
        }
        return;
    }

    /* 浏览器不支持观察工具，就直接全部显示
       If the browser has no observer, everything is simply shown. */
    if (!("IntersectionObserver" in window)) {
        var all = document.querySelectorAll(".mx-reveal");
        for (var a = 0; a < all.length; a++) {
            all[a].classList.add("mx-in");
        }
        return;
    }

    var observer = new IntersectionObserver(function (entries) {
        for (var i = 0; i < entries.length; i++) {
            var entry = entries[i];
            if (!entry.isIntersecting) {
                continue;
            }
            entry.target.classList.add("mx-in");
            /* 进场完成后不再观察  |  Once it has arrived it is left alone */
            observer.unobserve(entry.target);
        }
    }, {
        /* 露出一点点就开始，比完全进入画面早一点  |  Start as soon as a sliver shows */
        threshold: 0.08,
        /* 提前 40px 备好  |  Get it ready a little before it arrives */
        rootMargin: "0px 0px -40px 0px"
    });

    var targets = document.querySelectorAll(".mx-reveal");
    for (var t = 0; t < targets.length; t++) {
        observer.observe(targets[t]);
    }
}

/* ==========================================================================
   第 3 部分：分类筛选
   PART 3: THE CATEGORY FILTER
   --------------------------------------------------------------------------
   筛选按钮被点一下之后，新出现的分组轻轻淡入。
   这里不改动原来的筛选逻辑，只是在按钮上多听一个点击，
   然后给"刚刚露出来的分组"挂一个入场类。

   The original filtering is left alone. This only listens for the click on
   top of it and hangs an entrance class on the groups that have just
   appeared.
   ========================================================================== */

function initMotionFilter() {
    var buttons = document.querySelectorAll(".filter-btn");
    var groups = document.querySelectorAll(".section-book-group");

    if (buttons.length === 0 || groups.length === 0) {
        return;
    }

    /* 系统要求减少动效或者设备性能不足，就不加这个类
       No class is added when the system asks for less motion or the device
       is slow. */
    if (MOTION_REDUCED || MOTION_LITE) {
        return;
    }

    for (var b = 0; b < buttons.length; b++) {
        buttons[b].addEventListener("click", function (event) {
            /* 每次点击都再看一次，因为系统的偏好可能在运行中改变
               Check again on every click, because the system preference can
               change while the page is open. */
            if (MOTION_REDUCED || MOTION_LITE) {
                return;
            }

            /* 直接读按钮上的 data-filter，自己算出哪些分组应该显示。
               不依赖原来的筛选逻辑跑到哪一步，所以顺序不会出问题。
               Read the data-filter off the button and work out for ourselves
               which groups should be showing. This does not depend on how
               far the original filter has got, so the order cannot go wrong. */
            var category = event.currentTarget.getAttribute("data-filter");

            /* 等原来的筛选逻辑跑完（它在同一个按钮上，但先注册，
               所以先执行），再来看哪些分组露出来了。
               Let the original filter run first. It is on the same button but
               was registered earlier, so it goes first. */
            window.setTimeout(function () {
                for (var i = 0; i < groups.length; i++) {
                    var group = groups[i];

                    /* 这个分组在这个分类下应该显示吗？
                       Should this group be showing under this category? */
                    var shouldShow = (category === "all") ||
                        (group.getAttribute("data-category") === category);

                    /* 实际也显示着，并且它现在没有藏起来
                       It is actually showing, and it is not hidden right now */
                    if (!shouldShow || group.classList.contains("is-hidden")) {
                        continue;
                    }

                    group.classList.remove("mx-filter-in");
                    /* 强制重排，让同一个按钮反复点击时动画能重新播
                       Force one reflow so the animation plays again when the
                       same button is clicked twice. */
                    void group.offsetHeight;
                    group.classList.add("mx-filter-in");

                    /* 动画结束后摘掉类，避免一直占着
                       Take the class off once the animation is done, so it
                       does not sit there for good. */
                    window.setTimeout(function (target) {
                        return function () {
                            target.classList.remove("mx-filter-in");
                        };
                    }(group), 420);
                }
            }, 0);
        });
    }
}

/* ==========================================================================
   第 4 部分：书籍详情页
   PART 4: THE BOOK DETAIL PAGE
   --------------------------------------------------------------------------
   详情块的内容是 JavaScript 填进去的，填完才加上 book-detail-ready 这个类。
   所以这里用 MutationObserver 盯着内容什么时候到位，到了再给信息区的
   每一行编号，CSS 就能按编号错峰入场。

   The detail block is filled in by JavaScript, and the book-detail-ready
   class is added once it is complete. A MutationObserver watches for that,
   and numbers the lines of information so the CSS can stagger them.
   ========================================================================== */

function initMotionDetail() {
    var box = document.getElementById("book-detail");

    if (!box) {
        return;
    }

    /* 给信息区的每一行编号  |  Numbering the lines of information */
    function numberLines() {
        var info = box.querySelector(".book-detail-info");

        if (!info) {
            return;
        }

        var lines = info.children;

        for (var i = 0; i < lines.length; i++) {
            /* 错峰 40ms，最多累加到 8 行  |  Forty milliseconds apart, capped at eight */
            lines[i].style.setProperty("--mx-i", Math.min(i, 8));
        }
    }

    /* 内容已经在了（页面刷新后浏览器可能已恢复状态）就直接编号
       If the content is already there, number it straight away. */
    if (box.querySelector(".book-detail-info")) {
        numberLines();
        return;
    }

    /* 浏览器不支持观察工具就不做错峰，动画照旧
       If the browser has no observer there is no stagger, but the animation
       still runs. */
    if (!("MutationObserver" in window)) {
        return;
    }

    /* 盯着内容什么时候到位。到了就编号，然后收工。
       这一步必须赶在 book-detail-ready 加上之前完成，
       否则第一帧就会带着没有延迟的样式闪一下。
       Watch for the content turning up. Number it as soon as it is there and
       then stop. This has to happen before book-detail-ready is added,
       otherwise the first frame flashes without any delay. */
    var observer = new MutationObserver(function () {
        if (box.querySelector(".book-detail-info")) {
            numberLines();
            observer.disconnect();
        }
    });

    observer.observe(box, { childList: true, subtree: true });
}

/* ==========================================================================
   第 5 部分：书架上的书
   PART 5: THE BOOKS ON THE SHELF
   --------------------------------------------------------------------------
   书上原来已经有图片、书名和一个可点的样子，但没有真的能点。
   这里做三件事：

   1. 把每一本书包成链接，指向这本书的详情页。
      main.js 已经把书名放在 data-book 上了，直接拿来用。
   2. 每本书的浮动快慢和起手都不一样，这样不会齐刷刷一起动。
   3. 鼠标靠近时，金色角标轻轻亮一下。

   The books already had a cover, a title and something that looked
   clickable, but nothing actually was. Three things are done here:

   1. Each book is wrapped in a link to its own detail page. main.js has
      already put the title on data-book, so it is used straight away.
   2. Every book floats at its own speed and starts at its own moment, so
      they never move in unison.
   3. The gold star brightens when the mouse comes near that book.
   ========================================================================== */

function initMotionShelf() {
    var shelf = document.getElementById("cat-shelf");

    if (!shelf) {
        return;
    }

    var books = shelf.querySelectorAll(".cat-shelf-book");

    if (books.length === 0) {
        return;
    }

    /* ---- 1. 把书变成链接  |  Turning the books into links ---- */
    for (var i = 0; i < books.length; i++) {
        var book = books[i];
        var name = book.getAttribute("data-book");

        /* 书名还没写上去就不用管，那说明这一页没有书架
           Without a title there is nothing to link to, which means this
           page has no shelf. */
        if (!name) {
            continue;
        }

        var link = document.createElement("a");
        link.className = "cat-shelf-link";
        link.href = "book.html?book=" + encodeURIComponent(name);
        link.title = name;
        link.setAttribute("aria-label", name);

        /* 书的位置（left 和宽窄）是 main.js 写在这个盒子上的。
           现在盒子要搬进链接里，所以位置得挪到链接上，
           盒子自己恢复成原来的样子。
           The position of the book, its left and its size, was written by
           main.js on that box. Now the box moves into the link, so the
           position moves to the link and the box goes back to how it was. */
        link.style.left = book.style.left;
        link.style.width = book.style.width;
        link.style.height = book.style.height;
        book.style.left = "";
        book.style.width = "";
        book.style.height = "";

        /* 把书搬进链接里，再把链接放到原来书的位置上
           The book moves into the link, and the link takes the place the
           book was in. */
        book.parentNode.insertBefore(link, book);
        link.appendChild(book);
    }

    /* ---- 2. 每本书的浮动错开  |  Staggering the float ---- */
    /* main.js 给每本书设过动画的时长和延迟，那是给原来的呼吸动画用的。
       现在换成浮动，所以重新给一套节奏更快的，
       这样书在架上明显是在动的，一眼就看得出来。
       main.js had set a duration and a delay for the old breathing. Now
       that the float has taken its place, a quicker set is put in, so the
       books are plainly moving and it is easy to see at a glance. */
    var floats = shelf.querySelectorAll(".cat-shelf-book");

    for (var f = 0; f < floats.length; f++) {
        /* 每本书的时长在 3.6 秒到 5.4 秒之间
           The duration lies between 3.6 and 5.4 seconds for each book. */
        floats[f].style.animationDuration = (3.6 + Math.random() * 1.8).toFixed(2) + "s";

        /* 起始时刻往后错开，负数表示从动画中途开始
           The start is pushed back, and a negative number means it begins
           halfway through the animation. */
        floats[f].style.animationDelay = (-Math.random() * 4).toFixed(2) + "s";
    }

    /* ---- 3. 鼠标靠近时角标亮起  |  The star brightens near the mouse ---- */
    /* 系统要求减少动效或者设备性能不足，就不做这个
       Nothing to do when the system asks for less motion or the device is
       slow. */
    if (MOTION_REDUCED || MOTION_LITE) {
        return;
    }

    /* 触屏没有鼠标靠近这一说
       A touch screen has no mouse coming near anything. */
    if (window.matchMedia && !window.matchMedia("(hover: hover)").matches) {
        return;
    }

    var current = null;

    function highlight(book) {
        if (current === book) {
            return;
        }

        if (current) {
            current.classList.remove("mx-star-near");
        }

        current = book;

        if (current) {
            current.classList.add("mx-star-near");
        }
    }

    shelf.addEventListener("mousemove", function (event) {
        var rect = shelf.getBoundingClientRect();
        var x = event.clientX - rect.left;
        var y = event.clientY - rect.top;

        var nearest = null;
        var nearestDistance = Infinity;

        /* 每次都重新找一遍架子上现在有的书。
           传送带上和架子上摆着的书都会算进来，
           不管现在是哪一种形态，靠近的那一本都会亮。
           The books that are on the shelf are looked up afresh every time.
           The ones on the belt and the ones standing on the shelf are both
           counted, so whichever shape is showing, the book close by lights
           up. */
        var present = shelf.querySelectorAll(".cat-shelf-book");

        for (var i = 0; i < present.length; i++) {
            /* 藏起来的书不算
               A book that is hidden does not count. */
            if (!present[i].getClientRects().length) {
                continue;
            }

            var bookRect = present[i].getBoundingClientRect();
            var bx = bookRect.left - rect.left + bookRect.width / 2;
            var by = bookRect.top - rect.top + bookRect.height / 2;
            var dx = x - bx;
            var dy = y - by;
            var distance = Math.sqrt(dx * dx + dy * dy);

            if (distance < nearestDistance) {
                nearestDistance = distance;
                nearest = present[i];
            }
        }

        /* 只有靠得够近的那一本才亮  |  Only the one close enough lights up */
        highlight(nearestDistance < 110 ? nearest : null);
    });

    shelf.addEventListener("mouseleave", function () {
        highlight(null);
    });
}

/* ==========================================================================
   第 6 部分：书架的两种形态
   PART 6: THE TWO SHAPES OF THE SHELF
   --------------------------------------------------------------------------
   默认选「全部」的时候，书排成一条传送带，从右往左匀速滑过去，
   滑出左边再从右边回来，永远转个不停。
   点某一个分类以后，架子上只留那一类的书，改回上下浮动。

   With "All" picked, the books stand in a conveyor belt that slides
   steadily from right to left. Once it has gone off the left it comes
   back on the right, so it never stops turning.
   After a single category is picked, only the books of that category are
   left on the shelf and the float takes over again.
   ========================================================================== */

/* 架子上的书重新摆一遍，在架子上居中，
   书太多的时候木板跟着一起加长。
   书的大小一点不改，只是板子变长。
   Lay the books on the shelf out again, centred on it. When there are too
   many of them the board grows along with them. The size of the books is
   not changed at all, only the board gets longer. */
function layShelf(shelf, shown) {
    if (!shown.length) {
        return;
    }

    var width = parseFloat(shown[0].style.width) || 0;

    if (!width) {
        return;
    }

    var gap = shelfGap();
    var total = width * shown.length + gap * (shown.length - 1);
    var span = Math.max(240, shelf.clientWidth - 24);

    /* 书摆成一排，两边一样长。
       The books stand in a row with the same amount at each end. */
    var cursor = (span - total) / 2 + 4;

    for (var i = 0; i < shown.length; i++) {
        shown[i].style.left = cursor.toFixed(1) + "px";
        cursor += width + gap;
    }

    var board = shelf.querySelector(".cat-shelf-board");
    var shadow = shelf.querySelector(".cat-shelf-shadow");

    if (!board) {
        return;
    }

    if (total + 24 > span) {
        /* 书比架子宽，木板按书排的实际范围来定，
           两边各多出一点点，够书站在上面。
           The books are wider than the shelf, so the board takes the real
           extent of the row, with a little more at each end for the books
           to stand on. */
        var rowLeft = (span - total) / 2 + 4;
        var rowWidth = total - gap + 16;

        board.style.left = rowLeft.toFixed(1) + "px";
        board.style.right = "auto";
        board.style.width = rowWidth.toFixed(1) + "px";

        /* 板子下面的影子也跟着拉长，不然影子短一截，
           看着板子像悬空
           The shadow under the board is stretched to match, or it would be
           shorter than the board and the board would look as if it were
           hanging in the air. */
        if (shadow) {
            shadow.style.left = (rowLeft + 12).toFixed(1) + "px";
            shadow.style.right = "auto";
            shadow.style.width = (rowWidth - 24).toFixed(1) + "px";
        }
    } else {
        /* 书放得下，木板回到原来的宽度
           The books fit, so the board goes back to its own width. */
        board.style.left = "";
        board.style.right = "";
        board.style.width = "";

        if (shadow) {
            shadow.style.left = "";
            shadow.style.right = "";
            shadow.style.width = "";
        }
    }
}

/* 架子上的书之间留多少空隙。
   这个数是 main.js 定的，动效层照着用，
   两边就不会各写一套数字而对不上。
   How much room is left between two books. main.js decides this, and the
   motion layer uses the same number, so the two sides cannot drift apart. */
function shelfGap() {
    var info = window.SHISHUXIANG_SHELF;

    if (info && info.gap) {
        return info.gap;
    }

    return 8;
}

/* 架子下面那行字跟着形态变。
   全部的时候书缓缓经过，选定某一类以后书轻轻浮动，
   这行字要说清楚现在是哪一种。
   The line below the shelf follows the shape. With every category shown
   the books drift past; once one category is picked they float gently.
   The line has to say which of the two it is. */
function updateShelfNote(category) {
    var note = document.querySelector(".cat-shelf-note");

    if (!note) {
        return;
    }

    var en = note.querySelector(".en-text");
    var zh = note.childNodes[0];

    if (category === "all") {
        if (zh) {
            zh.nodeValue = "书会缓缓经过";
        }

        if (en) {
            en.textContent = "The books drift by";
        }
    } else {
        if (zh) {
            zh.nodeValue = "书会轻轻浮动";
        }

        if (en) {
            en.textContent = "The books float gently";
        }
    }
}

/* 只按分类排书，不做传送带。
   系统要求减少动效的时候用这个：书不转，但架子还是要按分类分开，
   不然十三本书一起站在架子上会掉出画面。
   Sort the books by category without a belt. This is used when the
   system asks for less motion: the books do not travel, but the shelf
   still has to be split by category, or all thirteen would stand on it
   at once and run off the side. */
function sortOnly(buttons, links) {
    var shelf = document.getElementById("cat-shelf");

    if (!shelf) {
        return;
    }

    /* 把间隙告诉 CSS
       Tell the CSS the gap */
    shelf.style.setProperty("--mx-shelf-gap", shelfGap() + "px");

    var categoryOf = (window.SHISHUXIANG_SHELF && window.SHISHUXIANG_SHELF.categoryOf) || {};

    function categoryOfLink(el) {
        var book = el.querySelector(".cat-shelf-book");
        var name = book ? book.getAttribute("data-book") : "";

        return categoryOf[name] || "literature";
    }

    /* 把留下的书重新摆一遍，居中放好
       Lay the books that are left out again, centred. */
    function reFlow(shown) {
        layShelf(shelf, shown);
    }

    function apply(category) {
        updateShelfNote(category);

        var shown = [];

        for (var j = 0; j < links.length; j++) {
            var el = links[j];

            if (category === "all" || categoryOfLink(el) === category) {
                el.style.display = "";
                shown.push(el);
            } else {
                el.style.display = "none";
            }
        }

        reFlow(shown);
    }

    for (var b = 0; b < buttons.length; b++) {
        buttons[b].addEventListener("click", function (event) {
            var category = event.currentTarget.getAttribute("data-filter");

            window.setTimeout(function () {
                apply(category);
            }, 0);
        });
    }

    apply("all");
}

function initMotionConveyor() {
    var shelf = document.getElementById("cat-shelf");

    if (!shelf) {
        return;
    }

    /* 筛选按钮原来跟架子是兄弟，现在架子外面多了一层边框面板，
       所以按钮不再是架子的邻居了。改成从整页里找，
       这样外面套几层都不影响。
       The filter buttons used to be next to the shelf, but now the shelf
       sits inside a framed panel, so they are no longer its neighbours.
       They are looked for across the page instead, so however many
       layers are wrapped around the shelf it still works. */
    var buttons = document.querySelectorAll(".filter-btn");

    if (buttons.length === 0) {
        return;
    }

    var links = shelf.querySelectorAll(".cat-shelf-link");

    if (links.length === 0) {
        return;
    }

    /* 系统要求减少动效，就不做传送带，架子保持原样。
       But the books still have to be sorted by category, or all thirteen
       would stand on the shelf at once and run off the side.
       If the system asks for less motion there is no belt, but the books
       still have to be sorted by category, or all thirteen would stand on
       the shelf at once and run off the side. */
    if (MOTION_REDUCED) {
        sortOnly(buttons, links);
        return;
    }

    /* 记住每本书属于哪一类，是 main.js 从页面上的分组读出来的。
       Which category each book belongs to was read by main.js from the
       groups already on the page. */
    var categoryOf = (window.SHISHUXIANG_SHELF && window.SHISHUXIANG_SHELF.categoryOf) || {};

    function categoryOfLink(el) {
        var book = el.querySelector(".cat-shelf-book");
        var name = book ? book.getAttribute("data-book") : "";

        return categoryOf[name] || "literature";
    }

    /* ---- 1. 把书排成带子  |  Lining the books up as a belt ---- */
    /* 带子由两条一模一样的书排组成。
       两条排在一起，动画走到一半的时候把带子挪回原位，
       因为两条排一模一样，所以看不出接缝，无限循环。
       The belt is made of two identical rows of books. When the animation
       is halfway, the belt is moved back to where it started. Because the
       two rows are identical, the join cannot be seen, so it loops for
       ever. */
    var belt = document.createElement("div");
    belt.className = "cat-shelf-belt";

    var rows = [];

    for (var row = 0; row < 2; row++) {
        var rowEl = document.createElement("div");
        rowEl.className = "cat-shelf-row";

        for (var r = 0; r < links.length; r++) {
            var copy = links[r].cloneNode(true);

            /* 克隆出来的书标一下，别跟架子上原本那些混在一起
               The copies are marked, so they are not mixed up with the
               books that were already on the shelf. */
            copy.setAttribute("data-belt-copy", "true");

            /* 原来看板上的书是绝对定位的，左边留了一个位置。
               带子上的书是排在队列里的，这个位置得清掉，
               不然每一本都会往右偏一截，间隙就不匀了。
               The books on the shelf were placed absolutely and carried a
               position on the left. The books on the belt stand in a row
               instead, so that position has to be cleared, or every book
               would sit further to the right and the gaps would not match. */
            copy.style.left = "";

            rowEl.appendChild(copy);
        }

        rows.push(rowEl);
        belt.appendChild(rowEl);
    }

    shelf.appendChild(belt);

    /* 把间隙告诉 CSS，带子里的书就用这一个数排开
       Tell the CSS the gap, so the books on the belt are spaced with this
       one number. */
    shelf.style.setProperty("--mx-shelf-gap", shelfGap() + "px");

    /* 原本那些书先收起来，带子上的书才是架子上看到的
       The original books are put away for now; the ones on the belt are
       what the shelf shows. */
    for (var o = 0; o < links.length; o++) {
        links[o].style.display = "none";
    }

    shelf.classList.add("mx-conveyor");

    /* ---- 2. 切换形态  |  Switching between the shapes ---- */
    function applyShape(category) {
        updateShelfNote(category);

        /* 全部：传送带，所有书都出来
           All: the conveyor belt, and every book comes out. */
        if (category === "all") {
            shelf.classList.add("mx-conveyor");
            shelf.classList.remove("mx-floating");

            /* 原本那些书收起来，架子上只留带子上的
               The original books are put away, and only the ones on the
               belt are left on the shelf. */
            for (var k = 0; k < links.length; k++) {
                links[k].style.display = "none";
            }

            var beltLinks = belt.querySelectorAll(".cat-shelf-link");

            for (var i = 0; i < beltLinks.length; i++) {
                beltLinks[i].style.display = "";
            }

            /* 传送带上的书一直在动，木板保持原来的宽度就好
               The books on the belt are always moving, so the board keeps
               the width it had. */
            var board = shelf.querySelector(".cat-shelf-board");
            var shadow = shelf.querySelector(".cat-shelf-shadow");

            if (board) {
                board.style.left = "";
                board.style.right = "";
                board.style.width = "";
            }

            if (shadow) {
                shadow.style.left = "";
                shadow.style.right = "";
                shadow.style.width = "";
            }

            return;
        }

        /* 某一个分类：回到浮动的架子，只留这一类
           One category: back to the floating shelf, with only that group
           left on it. */
        shelf.classList.remove("mx-conveyor");
        shelf.classList.add("mx-floating");

        /* 带子上的那些书全都要收起来。
           它们是传送带的副本，选了某一个分类以后就不该再出现，
           否则全部十三本书会跟这一类一起站在架子上。
           All the books on the belt have to be put away. They are copies
           made for the belt, and once a single category is picked they
           should not be there any more, or all thirteen would stand on
           the shelf together with that one group. */
        var beltLinks = belt.querySelectorAll(".cat-shelf-link");

        for (var b = 0; b < beltLinks.length; b++) {
            beltLinks[b].style.display = "none";
        }

        /* 把原本那些书放回架子上，再按分类藏掉不要的
           The original books go back onto the shelf, and the ones that do
           not belong are hidden. */
        var shown = [];

        for (var j = 0; j < links.length; j++) {
            var el = links[j];

            if (categoryOfLink(el) === category) {
                el.style.display = "";
                shown.push(el);
            } else {
                el.style.display = "none";
            }
        }

        /* 留下的书重新排一次，让它们在架子上居中
           The books that are left are laid out again, so they sit in the
           middle of the shelf. */
        reFlow(shown);
    }

    /* 把浮动的书重新摆一遍，在架子上居中
       Lay the floating books out again, centred on the shelf. */
    function reFlow(shown) {
        layShelf(shelf, shown);
    }

    /* ---- 3. 跟着筛选按钮走  |  Following the filter buttons ---- */
    for (var b = 0; b < buttons.length; b++) {
        buttons[b].addEventListener("click", function (event) {
            var category = event.currentTarget.getAttribute("data-filter");

            /* 等原来的筛选逻辑跑完再改形态
               Let the original filter run first, then change the shape. */
            window.setTimeout(function () {
                applyShape(category);
            }, 0);
        });
    }

    /* 页面一开始就是「全部」，所以架子上是传送带
       The page starts on "All", so the shelf starts as a belt. */
    applyShape("all");
}

/* ==========================================================================
   第 6 部分：启动
   PART 6: STARTING UP
   ========================================================================== */

function startMotion() {
    initMotionReveal();
    initMotionFilter();
    initMotionDetail();
    initMotionShelf();
    initMotionConveyor();
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", startMotion);
} else {
    startMotion();
}
