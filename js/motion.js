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

    /* 每本书的宽度按自己的封面来，
       所以每一本的宽度都要单独算。
       The width of each book follows its own cover,
       so the width of every one is worked out on its own. */
    var gap = shelfGap();
    var total = 0;

    for (var w = 0; w < shown.length; w++) {
        total += parseFloat(shown[w].style.width) || 0;
    }

    total += gap * (shown.length - 1);

    var span = Math.max(240, shelf.clientWidth - 24);

    /* 书摆成一排，两边一样长。
       The books stand in a row with the same amount at each end. */
    var cursor = (span - total) / 2 + 4;

    for (var i = 0; i < shown.length; i++) {
        shown[i].style.left = cursor.toFixed(1) + "px";
        cursor += (parseFloat(shown[i].style.width) || 0) + gap;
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
    var shelfAPI = window.SHISHUXIANG_SHELF || {};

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

        /* 换分类以后，书的大小要按这一类重新算。
           书少的那一类要放大一点，
           才摆得满这一排，不会两边空出来。
           When the category changes the size of the books has to be worked
           out again for that category. A category with fewer books is made
           a little bigger, so it still fills its row instead of leaving
           space at both ends. */
        if (shelfAPI.refit) {
            shelfAPI.refit(category === "all" ? "" : category);
        }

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
    var shelfAPI = window.SHISHUXIANG_SHELF || {};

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

            /* 记下它是从第几本复制来的，
               原件改了大小的时候好跟着一起改。
               It remembers which book it was copied from, so that it can
               change size along with the original. */
            copy.setAttribute("data-belt-origin", String(r));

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

            /* 带子上的书是原件的复制品，
               原件改了大小，复制品要跟着改，
               不然带子上的书和架子上的书大小不一样。
               The books on the belt are copies of the originals, so when the
               originals change size the copies have to change with them,
               or the books on the belt would not match the ones on the
               shelf. */
            for (var c = 0; c < beltLinks.length; c++) {
                var copy = beltLinks[c];
                var origin = copy.getAttribute("data-belt-origin");

                if (!origin) {
                    continue;
                }

                var source = links[origin];

                if (!source) {
                    continue;
                }

                copy.style.width = source.style.width;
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

        /* 这一类的书要重新算一次大小，
           少的那一类放大一点，才摆得满这一排。
           The books of this category have to be worked out again, so that
           a category with fewer books is made a little bigger and still
           fills its row. */
        if (shelfAPI.refit) {
            shelfAPI.refit(category);
        }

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
   第 7 部分：书架面板里的星空
   PART 7: THE SKY INSIDE THE SHELF PANEL
   --------------------------------------------------------------------------
   面板里的星星画在一张画布上，不是用一堆标签堆出来的。
   做法参考的是那种星空画廊：很多小点，点与点之间牵着细线，
   鼠标靠近的时候点会被吸过去一点。

   The stars inside the panel are drawn on a canvas instead of being built
   out of a heap of tags. The idea comes from those sky galleries: many
   small points, thin lines drawn between them, and the points are drawn a
   little towards the mouse when it comes near.

   流星不在这里画，它另外用四个元素做，交替出现。
   The shooting stars are not drawn here. They are four separate elements
   that come and go on their own.
   ========================================================================== */

function initShelfSky() {
    var frame = document.getElementById("cat-shelf-frame");
    var canvas = document.getElementById("cat-shelf-sky");

    if (!frame || !canvas || !canvas.getContext) {
        return;
    }

    /* 系统要求减少动效，就画一张静的星空。
       If the system asks for less motion, a still sky is drawn instead. */
    if (MOTION_REDUCED) {
        drawStillSky(canvas, frame);
        return;
    }

    var ctx = canvas.getContext("2d");
    var dots = [];          /* 所有的小点  All the little points */
    var mouse = { x: null, y: null };   /* 鼠标的位置  Where the mouse is */
    var running = true;     /* 画面还在不在画  Whether the drawing goes on */
    var rafId = null;

    /* 点的数量按面板的面积算。
       面板宽一点、窄一点，星星的疏密看着都一样。
       点要多到铺满整个面板，看过去是一片星海，
       中间没有大片空白的地方。
       The number of points follows the size of the panel, so the stars
       look just as dense whether the panel is wide or narrow. There are
       enough of them to fill the whole panel, so it reads as a sea of
       stars with no big bare patches left in it. */
    var DOTS_PER_PIXEL = 0.62;   /* 每平方像素几个点  Points per square pixel */
    var MIN_DOTS = 260;          /* 少也要这么多点  At least this many */
    var MAX_DOTS = 620;          /* 多也不超过这些  And never more than this */
    var LINK_DISTANCE = 118;     /* 相距这么近才牵线  Only this close draws a line */
    var MOUSE_RADIUS = 130;      /* 鼠标的影响范围  How far the mouse reaches */
    var MOUSE_PULL = 0.10;       /* 被吸过去的力气，很轻  How hard they are pulled, very gently */
    var RETURN_SPEED = 0.022;   /* 离开以后慢慢回去  The way they drift back, slowly */
    var FRICTION = 0.985;        /* 摩擦很小，速度掉得慢  Very little friction, they lose speed slowly */

    /* 三种颜色，跟面板的蓝调配。
       Three colours, to go with the blue of the panel. */
    var COLORS = [
        "42, 127, 212",    /* 蓝  Blue */
        "96, 165, 250",    /* 浅蓝  Light blue */
        "245, 166, 35"     /* 暖黄，跟木板呼应  Warm gold, to echo the board */
    ];

    function sizeCanvas() {
        var w = frame.clientWidth;
        var h = frame.clientHeight;

        if (!w || !h) {
            return;
        }

        /* 画布的像素数按屏幕的密度来，
           高分屏上线条才不会被拉粗。
           The canvas is measured in device pixels, so on a high density
           screen the lines do not come out thick. */
        var ratio = window.devicePixelRatio || 1;

        canvas.width = Math.round(w * ratio);
        canvas.height = Math.round(h * ratio);
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

        return { w: w, h: h };
    }

    /* 造出所有的小点。
       Make all the little points. */
    function buildDots(w, h) {
        var count = Math.round(w * h * DOTS_PER_PIXEL / 1000);

        if (count < MIN_DOTS) {
            count = MIN_DOTS;
        }

        if (count > MAX_DOTS) {
            count = MAX_DOTS;
        }

        dots = [];

        for (var i = 0; i < count; i++) {
            dots.push({
                x: Math.random() * w,
                y: Math.random() * h,
                /* 基础速度。很小的数，点只是慢慢地飘。
                   这个数小，鼠标的吸力也就相对温和。
                   The base speed. A very small number, the points only
                   drift slowly. Because it is small, the pull of the
                   mouse stays gentle in comparison. */
                vx: (Math.random() - 0.5) * 0.5,
                vy: (Math.random() - 0.5) * 0.5,
                bx: 0,
                by: 0,
                /* 半径很小，小点才像星星
                   A small radius, so the points read as stars. */
                r: Math.random() * 1.3 + 0.7,
                color: COLORS[Math.floor(Math.random() * COLORS.length)],
                /* 每颗点自己的亮度，慢慢地闪
                   Each point has its own brightness, and it blinks slowly. */
                phase: Math.random() * Math.PI * 2,
                /* 有些点会亮一点，是画面里的主角
                   Some points are a little brighter, they are the ones you
                   look at first. */
                bright: Math.random() < 0.12
            });
        }

        for (var j = 0; j < dots.length; j++) {
            dots[j].bx = dots[j].vx;
            dots[j].by = dots[j].vy;
        }
    }

    /* 让每一个点走一步。
       Move every point one step. */
    function stepDots(w, h) {
        for (var i = 0; i < dots.length; i++) {
            var d = dots[i];

            /* 鼠标在附近的时候，往鼠标那边靠一点。
               力气很轻，只是一点点地挪，
               不会一下子全被吸过去。
               When the mouse is near they come a little towards it. The
               pull is very weak, they only drift over a little at a time
               and are not all swept away at once. */
            if (mouse.x !== null) {
                var dx = mouse.x - d.x;
                var dy = mouse.y - d.y;
                var dist = Math.sqrt(dx * dx + dy * dy);

                if (dist < MOUSE_RADIUS && dist > 0.01) {
                    var force = (MOUSE_RADIUS - dist) / MOUSE_RADIUS;

                    d.vx += (dx / dist) * force * MOUSE_PULL;
                    d.vy += (dy / dist) * force * MOUSE_PULL;
                }
            }

            /* 摩擦力，免得越走越快
               Friction, so they never speed up for good. */
            d.vx *= FRICTION;
            d.vy *= FRICTION;

            /* 慢慢回到自己的基础速度。
               这一点很重要：回到原位要花很长的时间，
               所以鼠标扫过去以后，点是慢慢散开的，
               不是一下子弹回去。
               Slowly come back to their own base speed. This matters: it
               takes a long time to get back, so after the mouse sweeps
               past the points spread apart slowly instead of springing
               straight back. */
            d.vx += (d.bx - d.vx) * RETURN_SPEED;
            d.vy += (d.by - d.vy) * RETURN_SPEED;

            d.x += d.vx;
            d.y += d.vy;

            /* 走到边上就绕回去
               When they reach the edge they wrap around. */
            if (d.x < -4) { d.x = w + 4; } else if (d.x > w + 4) { d.x = -4; }
            if (d.y < -4) { d.y = h + 4; } else if (d.y > h + 4) { d.y = -4; }
        }
    }

    /* 画出这一帧。
       Draw this frame. */
    function draw(w, h, time) {
        ctx.clearRect(0, 0, w, h);

        /* 点与点之间的细线
           The thin lines between the points. */
        for (var i = 0; i < dots.length; i++) {
            for (var j = i + 1; j < dots.length; j++) {
                var a = dots[i];
                var b = dots[j];
                var dx = a.x - b.x;
                var dy = a.y - b.y;
                var dist = Math.sqrt(dx * dx + dy * dy);

                if (dist < LINK_DISTANCE) {
                    /* 越近线越清楚，越远越淡。
                       点多了以后线要更淡一点，
                       不然整个面板会被线条糊住。
                       The nearer they are the clearer the line, and it
                       fades as they move apart. With so many points the
                       lines have to be fainter, or the panel turns into a
                       mesh of them. */
                    var alpha = (1 - dist / LINK_DISTANCE) * 0.13;

                    ctx.beginPath();
                    ctx.moveTo(a.x, a.y);
                    ctx.lineTo(b.x, b.y);
                    ctx.strokeStyle = "rgba(42, 127, 212, " + alpha.toFixed(3) + ")";
                    ctx.lineWidth = 1;
                    ctx.stroke();
                }
            }
        }

        /* 鼠标和点之间的线
           The lines from the mouse to the points. */
        if (mouse.x !== null) {
            for (var m = 0; m < dots.length; m++) {
                var p = dots[m];
                var mdx = mouse.x - p.x;
                var mdy = mouse.y - p.y;
                var mdist = Math.sqrt(mdx * mdx + mdy * mdy);

                if (mdist < MOUSE_RADIUS) {
                    ctx.beginPath();
                    ctx.moveTo(p.x, p.y);
                    ctx.lineTo(mouse.x, mouse.y);
                    ctx.strokeStyle = "rgba(120, 175, 235, " +
                        (0.22 * (1 - mdist / MOUSE_RADIUS)).toFixed(3) + ")";
                    ctx.lineWidth = 1;
                    ctx.stroke();
                }
            }

            /* 鼠标本身画一个小亮点
               The mouse itself is drawn as a small bright point. */
            ctx.beginPath();
            ctx.arc(mouse.x, mouse.y, 3, 0, Math.PI * 2);
            ctx.fillStyle = "rgba(255, 255, 255, 0.9)";
            ctx.fill();
        }

        /* 所有的小点
           All the little points. */
        for (var k = 0; k < dots.length; k++) {
            var dot = dots[k];

            /* 每颗点按自己的节奏一闪一闪
               Each point blinks on its own beat. */
            var twinkle = 0.55 + 0.45 * Math.sin(time * 0.0016 + dot.phase);
            var alpha = dot.bright ? 0.85 : 0.50;

            ctx.beginPath();
            ctx.arc(dot.x, dot.y, dot.r * (dot.bright ? 1.25 : 1), 0, Math.PI * 2);
            ctx.fillStyle = "rgba(" + dot.color + ", " + (alpha * twinkle).toFixed(3) + ")";
            ctx.fill();

            /* 亮一点的点带一圈光晕
               The brighter ones carry a halo. */
            if (dot.bright) {
                ctx.beginPath();
                ctx.arc(dot.x, dot.y, dot.r * 2.6, 0, Math.PI * 2);
                ctx.fillStyle = "rgba(" + dot.color + ", " +
                    (0.10 * twinkle).toFixed(3) + ")";
                ctx.fill();
            }
        }
    }

    /* 每一帧走一遍
       One turn of the loop. */
    function loop(time) {
        if (!running) {
            return;
        }

        var size = sizeCanvas();

        if (size && size.w && size.h) {
            /* 面板大小变了，点也要重画一遍
               When the panel changes size the points are made again. */
            if (!dots.length || dots[0].maxW !== size.w || dots[0].maxH !== size.h) {
                buildDots(size.w, size.h);
                dots[0].maxW = size.w;
                dots[0].maxH = size.h;
            }

            stepDots(size.w, size.h);
            draw(size.w, size.h, time);
        }

        rafId = window.requestAnimationFrame(loop);
    }

    /* 鼠标在面板里移动
       The mouse moving inside the panel. */
    frame.addEventListener("mousemove", function (event) {
        var rect = canvas.getBoundingClientRect();

        mouse.x = event.clientX - rect.left;
        mouse.y = event.clientY - rect.top;
    });

    frame.addEventListener("mouseleave", function () {
        mouse.x = null;
        mouse.y = null;
    });

    /* 页面看不见的时候停掉，省点力气
       Stop when the page cannot be seen, to save the effort. */
    document.addEventListener("visibilitychange", function () {
        if (document.hidden) {
            running = false;

            if (rafId) {
                window.cancelAnimationFrame(rafId);
                rafId = null;
            }
        } else if (!running) {
            running = true;
            rafId = window.requestAnimationFrame(loop);
        }
    });

    var size = sizeCanvas();

    if (size && size.w && size.h) {
        buildDots(size.w, size.h);
        dots[0].maxW = size.w;
        dots[0].maxH = size.h;
    }

    rafId = window.requestAnimationFrame(loop);
}

/* 画一张不动的星空，给要求减少动效的时候用。
   Draw a still sky, for when less motion is asked for. */
function drawStillSky(canvas, frame) {
    var ctx = canvas.getContext("2d");

    if (!ctx) {
        return;
    }

    var w = frame.clientWidth;
    var h = frame.clientHeight;

    if (!w || !h) {
        return;
    }

    var ratio = window.devicePixelRatio || 1;

    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

    var count = 380;

    for (var i = 0; i < count; i++) {
        var x = Math.random() * w;
        var y = Math.random() * h;
        var r = Math.random() * 1.3 + 0.7;
        var alpha = 0.22 + Math.random() * 0.38;

        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(42, 127, 212, " + alpha.toFixed(3) + ")";
        ctx.fill();
    }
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
    initShelfSky();
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", startMotion);
} else {
    startMotion();
}
