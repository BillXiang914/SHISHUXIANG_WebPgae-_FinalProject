/* ==========================================================================
   拾书巷 (Shishuxiang) - 校园二手书交换站  交互脚本
   Campus Second-hand Book Exchange Site - Interaction Scripts
   ----------------------------------------------------------------------------
   负责人 Owner: 向梓辰 Xiang Zichen (202412320227)
   协作者 Collaborator: 李佳豪 Li Jiahao (202412320211)
   ----------------------------------------------------------------------------
   文件结构 File structure:
     common.js   三个页面公用（页脚年份、返回顶部、平滑滚动）
     index.js    首页专用（站内公告轮播）
     detail.js   书单页专用（分类筛选）
     contact.js  留言板页专用（表单验证）

   本文件共实现 6 个交互功能 Six interactive features:
     1. 页脚年份自动更新   Auto-updating footer year
     2. 平滑滚动回到顶部   Smooth scroll back to top
     3. 站内公告轮播       Rotating site notices
     4. 书籍分类筛选       Book category filter
     5. 表单必填项验证     Required field validation
     6. 提交成功提示框     Submission confirmation panel
   ========================================================================== */


/* ==========================================================================
   资源版本号  |  ASSET VERSION NUMBER
   --------------------------------------------------------------------------
   图片和样式表后面都带这个数字。换图或者改样式之后，
   把这里改成 7，浏览器就会自动拉新的文件。

   The number is added to the image and style sheet links. After an
   image or the style sheet is changed, raise this number to 7 and the
   browser will fetch the new file by itself.
   ========================================================================== */
var SITE_VERSION = "13";

/* ==========================================================================
   第 1 个功能：页脚年份自动更新
   FEATURE 1: AUTO-UPDATING FOOTER YEAR
   --------------------------------------------------------------------------
   HTML 里预留了一个空的 <span id="footer-year"></span>，
   这里用 JavaScript 把当前年份填进去，这样年份永远不用手动改。
   The HTML contains an empty <span id="footer-year"></span>. This script fills
   it with the current year, so it never has to be updated by hand.
   ========================================================================== */
function initFooterYear() {
    var yearEl = document.getElementById("footer-year");

    // 如果页面上没有这个元素就直接退出，避免报错
    // If the element is not on this page, stop here instead of throwing an error
    if (!yearEl) {
        return;
    }

    // new Date() 得到当前时间，getFullYear() 取年份部分
    // new Date() gives the current moment; getFullYear() pulls out the year
    yearEl.textContent = new Date().getFullYear();
}


/* ==========================================================================
   第 2 个功能：返回顶部 + 平滑滚动
   FEATURE 2: BACK TO TOP WITH SMOOTH SCROLLING
   --------------------------------------------------------------------------
   页面底部已经有一个"返回顶部"链接，href="#header-top"。
   这里用 JavaScript 接管它，改成平滑滚动，滚上去不会突然一跳。
   The footer already has a "Back to Top" link pointing at #header-top.
   JavaScript takes it over and turns the jump into a smooth scroll.
   ========================================================================== */
function initBackToTop() {
    var backLink = document.querySelector('.footer-links a[href="#header-top"]');

    if (!backLink) {
        return;
    }

    backLink.addEventListener("click", function (event) {
        // 阻止浏览器默认的"瞬间跳到顶部"
        // Stop the browser from jumping to the top instantly
        event.preventDefault();

        // scrollTo 的第一个参数是横向位置，第二个是纵向位置
        // The first argument of scrollTo is the horizontal position, the second vertical
        window.scrollTo({
            top: 0,
            behavior: "smooth"     /* 平滑滚动效果  Smooth scrolling */
        });
    });
}


/* ==========================================================================
   第 3 个功能：站内公告轮播
   FEATURE 3: ROTATING SITE NOTICES
   --------------------------------------------------------------------------
   首页的"站内公告"有三条。默认只显示第一条，其余两条用 CSS 藏起来。
   这里每隔一段时间自动切换到下一条，像一个简易的轮播图。
   The home page has three notices. Only one is shown at a time and this
   script switches to the next one every 2.5 seconds, like a simple carousel.

   为了让用户知道这里会动，下面还有一排圆点指示器，
   圆点也可以点击，可以直接跳到某一条。
   So that the user knows something is happening, there is a row of dots below
   the notices. The dots are clickable and jump straight to a notice.
   ========================================================================== */
function initNoticeRotation() {
    var noticeList = document.querySelector(".notice-list");

    if (!noticeList) {
        return;
    }

    var notices = noticeList.querySelectorAll("li");

    // 少于两条就没必要轮播
    // With fewer than two notices there is nothing to rotate
    if (notices.length < 2) {
        return;
    }

    var currentIndex = 0;
    // 每 2500 毫秒（2.5 秒）切换一次
    // Switch every 2500 milliseconds (2.5 seconds)
    var interval = 2500;
    // 记录当前是否已经暂停
    // Keep track of whether the rotation is currently paused
    var isPaused = false;
    // 存放定时器的号码
    // Holds the id of the timer
    var timer = null;

    /* 切换函数：更新公告的显示状态和圆点的高亮  */
    /* The switch function: update the notices and the dot indicator */
    function showNotice(index) {
        for (var i = 0; i < notices.length; i++) {
            if (i === index) {
                notices[i].classList.add("is-active");
            } else {
                notices[i].classList.remove("is-active");
            }
        }

        // 同步更新圆点
        // Keep the dots in sync
        var dots = document.querySelectorAll("#notice-dots .notice-dot");

        for (var j = 0; j < dots.length; j++) {
            if (j === index) {
                dots[j].classList.add("active");
            } else {
                dots[j].classList.remove("active");
            }
        }
    }

    /* 开始轮播  */
    /* Start the rotation */
    function startTimer() {
        // 先停掉旧的定时器，避免重复调用时出现多个轮播  */
        // Clear the old timer first, so starting twice does not create two loops
        if (timer !== null) {
            clearInterval(timer);
        }

        timer = setInterval(function () {
            currentIndex = (currentIndex + 1) % notices.length;
            showNotice(currentIndex);
        }, interval);
    }

    /* 停止轮播  */
    /* Stop the rotation */
    function stopTimer() {
        if (timer !== null) {
            clearInterval(timer);
            timer = null;
        }
    }

    /* 更新“自动播放”这个标签  */
    /* Update the "auto rotating" label */
    function updateLabel() {
        var label = document.querySelector(".notice-auto-label");

        if (!label) {
            return;
        }

        if (isPaused) {
            // 暂停时换文字
            // When paused the wording changes
            // 外层用单引号，里面的 class="en-text" 用双引号，这样才不会打架
            // The outer string uses single quotes so the double quotes inside
            // class="en-text" do not clash with it.
            label.innerHTML = '已暂停 <span class="en-text">Paused</span>';
        } else {
            label.innerHTML = '自动播放中 <span class="en-text">Auto-rotating</span>';
        }
    }

    /* 生成圆点指示器  */
    /* Build the dot indicator */
    var dotsBox = document.getElementById("notice-dots");

    if (dotsBox) {
        for (var k = 0; k < notices.length; k++) {
            // 每个圆点是一个 button，可以被键盘操作  */
            // Each dot is a button, so it can be reached with the keyboard
            var dot = document.createElement("button");
            dot.type = "button";
            dot.className = "notice-dot";
            // aria-label 说明这个圆点对应第几条公告  */
            // aria-label says which notice this dot stands for
            dot.setAttribute("aria-label", "第 " + (k + 1) + " 条公告 Notice " + (k + 1));

            // 用闭包把下标出关，避免直接嵌入一个无意义的按钮  */
            // Wrap the index in a closure so each dot remembers its own number
            (function (dotIndex) {
                dot.addEventListener("click", function () {
                    currentIndex = dotIndex;
                    showNotice(currentIndex);
                    // 点了圆点就重新计时，让用户看一个完整周期  */
                    // Restart the timer after a manual click so the user gets a
                    // full interval to read the notice they picked
                    startTimer();
                });
            })(k);

            dotsBox.appendChild(dot);
        }
    }

    // 页面刚打开时先显示第一条，否则所有公告都是隐藏的
    // Show the first notice straight away, otherwise every notice would be
    // hidden until the timer fired for the first time
    showNotice(currentIndex);

    // 开始自动轮播
    // Start the automatic rotation
    startTimer();

    /* 鼠标悬停时暂停，方便阅读  */
    /* Pause while the mouse is over the notices, so they can be read */
    noticeList.addEventListener("mouseenter", function () {
        isPaused = true;
        stopTimer();
        updateLabel();
    });

    noticeList.addEventListener("mouseleave", function () {
        isPaused = false;
        startTimer();
        updateLabel();
    });

    updateLabel();
}


/* ==========================================================================
   第 4 个功能：书籍分类筛选
   FEATURE 4: BOOK CATEGORY FILTER
   --------------------------------------------------------------------------
   书单页顶部有四个按钮：全部 / 文学类 / 社科类 / 学科教材。
   按钮上的 data-filter 属性写着它对应哪个分组，
   分组 section 上的 data-category 属性是分组自己的名字，两者配对。
   The catalogue page has four buttons. Each button carries a data-filter
   attribute naming the group it controls, and each group section carries a
   matching data-category attribute.
   ========================================================================== */
function initCategoryFilter() {
    var filterButtons = document.querySelectorAll(".filter-btn");
    var groups = document.querySelectorAll(".section-book-group");

    if (filterButtons.length === 0 || groups.length === 0) {
        return;
    }

    // 教材价格参考表格里带分类标记的行
    // The rows of the price reference table that carry a category tag
    var priceRows = document.querySelectorAll(".table-price tbody tr[data-category]");

    /* 点击按钮的处理函数  */
    /* The handler for a button click */
    function applyFilter(category) {
        // 遍历所有分组
        // Loop over every group
        for (var i = 0; i < groups.length; i++) {
            var group = groups[i];

            // 选"全部"时显示所有分组
            // The "All" option shows every group
            if (category === "all") {
                group.classList.remove("is-hidden");
            } else if (group.getAttribute("data-category") === category) {
                // 只显示被选中的那个分组
                // Show only the group that was picked
                group.classList.remove("is-hidden");
            } else {
                // 其余的分组藏起来
                // Hide all the other groups
                group.classList.add("is-hidden");
            }
        }

        // 教材价格参考表格也要跟着筛选
        // The price reference table follows the same filter
        for (var r = 0; r < priceRows.length; r++) {
            var row = priceRows[r];

            if (category === "all") {
                row.classList.remove("is-hidden");
            } else if (row.getAttribute("data-category") === category) {
                row.classList.remove("is-hidden");
            } else {
                row.classList.add("is-hidden");
            }
        }

        // 同步所有按钮的高亮状态
        // Keep the highlight on the buttons in sync
        for (var j = 0; j < filterButtons.length; j++) {
            if (filterButtons[j].getAttribute("data-filter") === category) {
                filterButtons[j].classList.add("active");
            } else {
                filterButtons[j].classList.remove("active");
            }
        }
    }

    // 给每个按钮绑定点击事件
    // Attach the click handler to every button
    for (var k = 0; k < filterButtons.length; k++) {
        filterButtons[k].addEventListener("click", function (event) {
            // 取出被点击按钮的 data-filter 值
            // Read the data-filter value off the button that was clicked
            var category = event.currentTarget.getAttribute("data-filter");
            applyFilter(category);
        });
    }
}


/* ==========================================================================
   第 4b 个功能：让每一类书铺满整行
   FEATURE 4b: EVERY GROUP FILLS THE WHOLE ROW
   --------------------------------------------------------------------------
   文学类有五本，社会类和学科教材各有四本。
   网格的列数要跟着每一类的书本数走：
   几本书就几列，每一列一样宽，整行铺满，右边不留空白。

   Literature holds five books, Social Science and Course Books four each.
   The number of columns follows the number of books in each group: as
   many columns as there are books, every column the same width, so the
   row is filled right to the edge.

   --------------------------------------------------------------------------
   列数不能写死在 CSS 里，因为每一类的书本数不一样，
   而且屏幕变窄的时候列数还要再降下去。
   所以这里用 JavaScript 算：先看看这一类有几本书，
   再看看现在屏幕有多宽，取两者中较小的那个列数。

   The number of columns cannot be written into the CSS, because each
   group holds a different number of books and the number has to come
   down further as the screen gets narrower. So it is worked out here:
   count the books in the group, look at how wide the screen is now, and
   take whichever of the two is the smaller.
   ========================================================================== */
function initGridFillRow() {
    var grids = document.querySelectorAll(".book-grid");

    if (grids.length === 0) {
        return;
    }

    /* 根据屏幕宽度定出最多能排几列  */
    /* The most columns that fit on the screen */
    function maxColumns() {
        if (window.innerWidth <= 640) {
            return 1;
        }

        if (window.innerWidth <= 860) {
            return 2;
        }

        if (window.innerWidth <= 1080) {
            return 3;
        }

        return 5;
    }

    /* 给每一个网格定列数  */
    /* Work out the column count for every grid */
    function update() {
        var limit = maxColumns();

        for (var i = 0; i < grids.length; i++) {
            var grid = grids[i];

            // 这一类有几本书
            // How many books this group holds
            var books = grid.querySelectorAll(".book-grid-card").length;

            if (books === 0) {
                continue;
            }

            // 本数和屏幕宽度上限里取小的那个
            // The smaller of the number of books and the screen limit
            var cols = Math.min(books, limit);

            grid.style.gridTemplateColumns = "repeat(" + cols + ", 1fr)";
        }
    }

    update();

    // 窗口大小变了要重新算
    // Work it out again when the window changes size
    window.addEventListener("resize", update);
}


/* ==========================================================================
   第 5 个功能：书籍分类与下方书单联动
   FEATURE 5: THE CATEGORY DROPDOWNS FILTERS THE BOOK LIST
   --------------------------------------------------------------------------
   留言板的表单里有一个「书籍分类」下拉框，下面是「想交换的书」。
   下拉框一换，下面的复选框就只显示该分类的书。
   每个复选框的 label 上都有 data-category 属性，说明它属于哪一类。
   The form has a category drop-down and, below it, a list of books to
   exchange. When the drop-down changes, only the checkboxes whose
   data-category matches that group stay visible.
   ========================================================================== */
function initCategoryToBooksLink() {
    var select = document.getElementById("category");

    if (!select) {
        return;
    }

    // 所有带 data-category 的复选项
    // Every checkbox item that carries a data-category attribute
    var items = document.querySelectorAll(".check-item[data-category]");

    if (items.length === 0) {
        return;
    }

    var hint = document.getElementById("books-hint");

    /* 根据当前分类刷新下方的书单  */
    /* Refresh the book list according to the current category */
    function refreshBooks() {
        // 取下拉框当前的值
        // Read the value currently selected in the drop-down
        var category = select.value;

        // 记录有多少本书符合当前分类
        // Count how many books match the current category
        var visibleCount = 0;

        for (var i = 0; i < items.length; i++) {
            var item = items[i];
            var itemCategory = item.getAttribute("data-category");

            // 分类相同就显示，不同就藏起来
            // Show the ones that match and hide the rest
            if (category !== "" && itemCategory === category) {
                item.classList.remove("is-hidden");
                visibleCount++;
            } else {
                item.classList.add("is-hidden");
            }
        }

        // 没选分类时显示提示文字
        // Show the hint when no category has been chosen
        if (hint) {
            if (category === "") {
                hint.classList.add("is-visible");
            } else {
                hint.classList.remove("is-visible");
            }
        }
    }

    // 下拉框一变就刷新
    // The "change" event fires the moment a different option is picked
    select.addEventListener("change", refreshBooks);

    // 页面刚加载时也调一次，先把不属于任何分类的项藏起来
    // Run it once on load as well, so every book starts out hidden
    refreshBooks();
}


/* ==========================================================================
   第 5 个功能：表单必填项与邮箱格式验证
   FEATURE 5: FORM VALIDATION
   --------------------------------------------------------------------------
   留言板的表单有四个必填项：姓名、邮箱、至少选一本书、留言内容。
   提交时逐项检查，不通过就在对应位置显示红色错误提示。
   The form has four required fields: name, email, at least one book, and a
   message. Each one is checked on submit and a red message appears next to
   the field that failed.
   ========================================================================== */

/* 邮箱的正则表达式  |  The email regular expression */
var EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/* 显示一条错误提示  |  Show one error message */
function showError(errorId, message) {
    var box = document.getElementById(errorId);

    if (!box) {
        return;
    }

    box.textContent = message;
    box.classList.add("is-visible");
}

/* 隐藏一条错误提示  |  Hide one error message */
function hideError(errorId) {
    var box = document.getElementById(errorId);

    if (!box) {
        return;
    }

    box.textContent = "";
    box.classList.remove("is-visible");
}


/* ==========================================================================
   第 6 个功能：提交成功提示框
   FEATURE 6: SUBMISSION CONFIRMATION PANEL
   --------------------------------------------------------------------------
   表单通过验证后，页面顶部会出现一个绿色的成功提示框，
   同时把用户填写的姓名显示出来。
   Once the form passes validation, a green confirmation panel appears at the
   top of the form, showing the name that was entered.
   ========================================================================== */
function showSuccessPanel(name) {
    var form = document.getElementById("exchange-form");

    if (!form) {
        return;
    }

    // 如果已经有一个提示框，先删掉旧的
    // Remove an old panel if one is already there
    var old = document.getElementById("success-panel");
    if (old) {
        old.parentNode.removeChild(old);
    }

    // 用 createElement 生成一个 div
    // createElement builds a new div
    var panel = document.createElement("div");
    panel.id = "success-panel";
    panel.className = "success-msg";

    // innerHTML 写入内容，中文和英文都有
    // innerHTML writes the content, in both Chinese and English
    panel.innerHTML =
        "<strong>\u63d0\u4ea4\u6210\u529f\uff01 Submission received!</strong><br>" +
        "<span class=\"en-text\">\u4f60\u7684\u767b\u8bb0\u5df2\u6536\u5230\uff0c\u6211\u4eec\u4f1a\u5f88\u5feb\u4e0e\u4f60\u8054\u7cfb\u3002 " +
        "Your registration has been received and we will contact you shortly.</span>";

    // insertBefore 把提示框插到表单最前面
    // insertBefore puts the panel at the very top of the form
    form.parentNode.insertBefore(panel, form);

    // 滚动到提示框的位置，让用户马上看到
    // Scroll to the panel so the user notices it straight away
    panel.scrollIntoView({ behavior: "smooth", block: "center" });
}


/* ==========================================================================
   表单验证的主函数
   THE MAIN VALIDATION FUNCTION
   ========================================================================== */
function initFormValidation() {
    var form = document.getElementById("exchange-form");

    if (!form) {
        return;
    }

    // 表单一提交就接管，不让它真的发到服务器
    // Take over the submit event so nothing is actually sent to a server
    form.addEventListener("submit", function (event) {
        // 阻止默认提交行为
        // Prevent the default submission
        event.preventDefault();

        // 清空所有旧的错误提示
        // Clear every previous error message
        hideError("name-error");
        hideError("email-error");
        hideError("books-error");
        hideError("message-error");

        // 记录这一轮有没有出错
        // Keep track of whether anything failed this round
        var isValid = true;

        /* --- 检查姓名 --- */
        var nameInput = document.getElementById("name");
        var nameValue = nameInput ? nameInput.value.trim() : "";

        if (nameValue === "") {
            showError("name-error", "\u8bf7\u586b\u5199\u59d3\u540d Please enter your name");
            isValid = false;
        } else if (nameValue.length < 2) {
            showError("name-error", "\u59d3\u540d\u81f3\u5c11\u4e24\u4e2a\u5b57 The name needs at least two characters");
            isValid = false;
        }

        /* --- 检查邮箱格式 --- */
        var emailInput = document.getElementById("email");
        var emailValue = emailInput ? emailInput.value.trim() : "";

        if (emailValue === "") {
            showError("email-error", "\u8bf7\u586b\u5199\u90ae\u7bb1\u5730\u5740 Please enter your email address");
            isValid = false;
        } else if (!EMAIL_PATTERN.test(emailValue)) {
            showError("email-error", "\u90ae\u7bb1\u683c\u5f0f\u4e0d\u5bf9\uff0c\u8bf7\u68c0\u67e5 The email format looks wrong, please check it");
            isValid = false;
        }

        /* --- 检查是否至少选了一本书 --- */
        var bookBoxes = document.querySelectorAll('input[name="books"]:checked');

        if (bookBoxes.length === 0) {
            showError("books-error", "\u8bf7\u81f3\u5c11\u52fe\u9009\u4e00\u672c\u4e66 Please select at least one book");
            isValid = false;
        }

        /* --- 检查留言内容 --- */
        var messageInput = document.getElementById("message");
        var messageValue = messageInput ? messageInput.value.trim() : "";

        if (messageValue === "") {
            showError("message-error", "\u8bf7\u586b\u5199\u7559\u8a00\u5185\u5bb9 Please write a short message");
            isValid = false;
        } else if (messageValue.length < 10) {
            showError("message-error", "\u7559\u8a00\u5185\u5bb9\u592a\u77ed\uff0c\u8bf7\u5199\u5f97\u518d\u5177\u4f53\u4e00\u4e9b The message is too short, please add a little more detail");
            isValid = false;
        }

        /* --- 全部通过才显示成功提示 --- */
        /* Only show the confirmation when everything passed */
        if (isValid) {
            showSuccessPanel(nameValue);

            // 清空表单，让用户可以再登记一次
            // Reset the form so the user can register again
            form.reset();
        }
    });
}


/* ==========================================================================
   第 7 个功能：书籍数据 + 详情页
   FEATURE 7: BOOK DATA AND THE DETAIL PAGE
   --------------------------------------------------------------------------
   外教建议点击书籍卡片能打开详情页。这里存了全部十三本书的信息，
   book.html 用地址栏里的 ?book=书名 来找到对应的一本。

   The teacher asked for a detail page that opens when a book card is
   clicked. All thirteen books are listed here. The book.html page reads
   the ?book= parameter from the address bar and finds the matching entry.
   ========================================================================== */
var BOOK_DATA = {
    "活着": {
        title: "活着", en: "To Live", writer: "余华 Yu Hua",
        category: "文学类 Literature", price: 18,
        condition: "八成新，有少量批注 Good, with a few notes",
        intro: "余华的长篇小说，叙述一个家庭四代人的命运。书中的主人公一次次失去家人，却从不曾放弃。A long novel by Yu Hua about one family over four generations, and about a man who keeps losing his family but never gives up.",
        tags: ["中文小说 Chinese novel", "家庭回忆 Family story"]
    },
    "小王子": {
        title: "小王子", en: "The Little Prince", writer: "圣埃克苏佩里 Saint-Exupéry",
        category: "文学类 Literature", price: 12,
        condition: "八成新，封面有轻微折痕 Like new, a light crease on the cover",
        intro: "一位从小星球上来的小王子，在另一颗星球上遇见一只狐狸。他用简单的话说起了爱、照顾和真正重要的事。A little prince who came from a small planet meets a fox on another one. He says simple things about love, care and what really matters.",
        tags: ["儿童文学 Children's book", "想象小说 A fable"]
    },
    "人类简史": {
        title: "人类简史", en: "Sapiens", writer: "尤瓦尔·赫拉利 Yuval Noah Harari",
        category: "社科类 Social Science", price: 25,
        condition: "八成新，封面有轻微折痕 Like new, a light crease on the cover",
        intro: "一本大体量的非小说。作者回顾了历史上的关键转折，展开了农业造就社会的全过程。A big book of non-fiction. The author looks back at the turning points of history and explains how farming led to societies like the one we live in now.",
        tags: ["历史 History", "社会科学 Social science"]
    },
    "平凡的世界": {
        title: "平凡的世界", en: "The Ordinary World", writer: "路遥 Lu Yao",
        category: "文学类 Literature", price: 20,
        condition: "八成新，有少量批注 Like new, with a few notes",
        intro: "路遥的百万字长篇，叙述孙少平一家三代人在国家变局中的命运。Lu Yao's million-word novel follows the Sun family through three generations while the country changes around them.",
        tags: ["中文小说 Chinese novel", "历史画卷 A period drama"]
    },
    "人间失格": {
        title: "人间失格", en: "No Longer Human", writer: "太宰治 Osamu Dazai",
        category: "文学类 Literature", price: 15,
        condition: "八成新，内页无批注痕迹 Like new, no marks inside",
        intro: "太宰治的自传体小说。主人公大庭叶藏离弃世界，从而开始看不见人。A famous Japanese novel by Osamu Dazai. The main character breaks off from the world and slowly stops being able to see people.",
        tags: ["日本文学 Japanese literature", "自传 A memoir"]
    },
    "追风筝的人": {
        title: "追风筝的人", en: "The Kite Runner", writer: "卡勒德·胡赛尼 Khaled Hosseini",
        category: "文学类 Literature", price: 22,
        condition: "八成新，封面有轻微磨损 Slight wear on the cover, otherwise like new",
        intro: "一个关于风筝、红色风筝与彼得的故事，叙述两个友人之间的那种爱与罪感。A story about a kite, a red kite and a boy named Peter, about the love and the guilt between two friends.",
        tags: ["历史小说 A historical novel", "人物 A character study"]
    },
    "乡土中国": {
        title: "乡土中国", en: "From the Soil", writer: "费孝通 Fei Xiaotong",
        category: "社科类 Social Science", price: 28,
        condition: "八成新，封面很新 Like new, the cover is very clean",
        intro: "费孝通从乡村社会的视角研究中国农村的民族、社会与法律。Fei Xiaotong studies the people, the society and the rules of rural China, seen from the point of view of the countryside.",
        tags: ["社会学 Social studies", "国家研究 National studies"]
    },
    "消费社会": {
        title: "消费社会", en: "The Consumer Society", writer: "让·鲍德里亚 Jean Baudrillard",
        category: "社科类 Social Science", price: 20,
        condition: "八成新，内页干净 Like new, the pages are clean",
        intro: "让·鲍德里亚对消费社会的研究，讨论消费在现代社会中的意义与种类。Jean Baudrillard studies what consumption means in modern society, and what kind of society it can create.",
        tags: ["社会科学 Social science", "文集 An essay collection"]
    },
    "国家与社会": {
        title: "国家与社会", en: "The Nation and Society", writer: "托马斯·霍克马特 Carl Schmitt",
        category: "社科类 Social Science", price: 16,
        condition: "八成新，有少量批注 Like new, with a few notes",
        intro: "德国政治思想家写关于国家、民族与治理关系的经典著作。A classic work by the German political thinker on the relation between the state, the people and politics.",
        tags: ["政治学 Political theory", "经典 A classic"]
    },
    "高等数学": {
        title: "高等数学", en: "Advanced Mathematics", writer: "同济大学出版社 Tongji University Press",
        category: "学科教材 Course Books", price: 18,
        condition: "八成新，无任何批注 Like new, no notes at all",
        intro: "高等数学的通常教材，包含高等代数、简明线性代数、微积分与多变量函数、微分方程、无级数列与概率统计等章节。The usual textbook for the first year course, covering higher algebra, linear algebra, calculus, differential equations and probability.",
        tags: ["高数 Higher mathematics", "教材 A textbook"]
    },
    "数据结构": {
        title: "数据结构", en: "Data Structures", writer: "清华大学出版社 Tsinghua University Press",
        category: "学科教材 Course Books", price: 22,
        condition: "八成新，有少量批注 Like new, with a few notes",
        intro: "让·加尼阿赫的经典教材，讲讲线性表、栈、队列、树、图、排序和查找等基本数据结构。The classic textbook for students who are not in computer science. It covers lists, stacks, queues, trees, graphs, sorting and searching.",
        tags: ["计算机 Computer science", "教材 A textbook"]
    },
    "计算机网络": {
        title: "计算机网络", en: "Computer Networks", writer: "清华大学出版社 Tsinghua University Press",
        category: "学科教材 Course Books", price: 28,
        condition: "八成新，封面很新 Like new, the cover is very clean",
        intro: "计算机网络的经典教材，讲讲物理层、数据链路层、网络层、传输层和应用层。The classic textbook on computer networks, covering the physical layer, the data link layer, the network layer, the transport layer and the application layer.",
        tags: ["计算机 Computer science", "教材 A textbook"]
    },
    "普通物理": {
        title: "普通物理", en: "General Physics", writer: "高等教育出版社 Higher Education Press",
        category: "学科教材 Course Books", price: 15,
        condition: "八成新，内页有少量铅笔痕迹 Like new, a few pencil marks inside",
        intro: "普通物理的通常教材，覆盖力学、热学、振动、光学和量子物理的基础内容。The usual textbook for general physics, covering mechanics, heat, vibration, optics and quantum physics.",
        tags: ["物理 Physics", "教材 A textbook"]
    }
};


/* ==========================================================================
   第 8 个功能：渲染书籍详情页
   FEATURE 8: RENDERING THE BOOK DETAIL PAGE
   --------------------------------------------------------------------------
   从地址栏读出 ?book=书名，在 BOOK_DATA 里找到对应的一本书，
   然后把封面、书名、作者、价格、状态和简介填进页面。

   Reads the ?book= parameter from the address bar, finds the matching
   book in BOOK_DATA, and writes the cover, the title, the writer, the
   price, the condition and the description onto the page.
   ========================================================================== */
function initBookDetail() {
    var box = document.getElementById("book-detail");

    // 这个页面才需要，其他页面没有这个元素
    // Only this page needs it; the other pages have no such element
    if (!box) {
        return;
    }

    // 从地址栏取出书名  |  Pull the book title out of the address bar
    var params = new URLSearchParams(window.location.search);
    var wanted = params.get("book");

    // 没带参数，或者带了不存在的书名
    // No parameter, or a book name we do not know
    if (!wanted || !BOOK_DATA[wanted]) {
        box.innerHTML = '<div class="book-detail-missing">' +
            '<p>\u6ca1\u6709\u627e\u5230\u8fd9\u672c\u4e66\u3002</p>' +
            '<p class="en-text">We could not find that book.</p>' +
            '<a href="detail.html" class="btn-primary">\u56de\u5230\u4e66\u5355 ' +
            '<span class="en-text">Back to the Catalogue</span></a></div>';
        return;
    }

    var b = BOOK_DATA[wanted];

    // 用模板字符串拼出整块内容
    // Build the whole block from a template string
    var html =
        '<div class="book-detail-cover">' +
            '<img src="images/' + wanted + '.jpg?v=' + SITE_VERSION + '" alt="\u300a' + b.title +
            '\u300b\u5c01\u9762 Cover of ' + b.en + '">' +
        '</div>' +
        '<div class="book-detail-info">' +
            '<p class="book-detail-category">' + b.category + '</p>' +
            '<h2 class="book-detail-title">' + b.title +
                ' <span class="en-text">' + b.en + '</span></h2>' +
            '<p class="book-detail-writer">\u4f5c\u8005 Writer: ' + b.writer + '</p>' +
            '<p class="book-detail-price"><strong>\uffe5' + b.price + '</strong>' +
                ' <span class="en-text">CNY ' + b.price + '</span></p>' +
            '<p class="book-detail-condition"><span class="condition-label">' +
                '\u6210\u4e66 Condition:</span> ' + b.condition + '</p>' +
            '<p class="book-detail-intro">' + b.intro + '</p>' +
            '<p class="book-detail-tags">' +
                b.tags.map(function (t) { return '<span class="tag">' + t + '</span>'; }).join('') +
            '</p>' +
            '<div class="book-detail-actions">' +
                '<a href="contact.html?book=' + encodeURIComponent(wanted) +
                    '" class="btn-primary">\u6211\u60f3\u6362\u8fd9\u672c\u4e66 ' +
                    '<span class="en-text">I want to exchange this book</span></a>' +
                '<a href="detail.html" class="btn-secondary">\u8fd4\u56de\u4e66\u5355 ' +
                    '<span class="en-text">Back to the Catalogue</span></a>' +
            '</div>' +
        '</div>';

    box.innerHTML = html;

    // 改掉网页标签的标题，显示当前这本书
    // Put the name of this book into the tab title
    document.title = b.title + ' ' + b.en + ' | \u62fe\u4e66\u5df7 Shishuxiang';

    // 加上淡入动画
    // Add the fade-in animation
    box.classList.add("book-detail-ready");
}


/* ==========================================================================
   第 9 个功能：滚动淡入动画
   FEATURE 9: FADE IN ANIMATION WHILE SCROLLING
   --------------------------------------------------------------------------
   外教建议增加动画效果。这里让每个小节在滚动进入画面时淡入，
   看起来更有层次。IntersectionObserver 是浏览器自带的观察工具。

   The teacher asked for more animation. Each section fades in as it
   comes into view. IntersectionObserver is a tool that every current
   browser has built in, so no extra file is needed.
   ========================================================================== */
function initScrollAnimation() {
    // 找到所有需要淡入的小节
    // Find every section that should fade in
    var sections = document.querySelectorAll(".section-banner, " +
        ".section-gallery, .section-about, .section-schedule, " +
        ".section-notice, .section-page-intro, .section-book-group, " +
        ".section-price, .section-tips, .section-register, .section-faq, " +
        ".section-book-detail");

    if (sections.length === 0) {
        return;
    }

    // 先全部加上 fade-in 类，CSS 里默认是透明的
    // Give them all the class first; the CSS starts them out transparent
    for (var i = 0; i < sections.length; i++) {
        sections[i].classList.add("fade-in");
    }

    // 如果浏览器不支持 IntersectionObserver，就直接全部显示
    // If the browser does not support it, simply show everything
    if (!("IntersectionObserver" in window)) {
        for (var j = 0; j < sections.length; j++) {
            sections[j].classList.add("is-visible");
        }
        return;
    }

    var observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
            if (entry.isIntersecting) {
                // 进入了画面，就显示出来，并且停止观察
                // It has come into view, so show it and stop watching it
                entry.target.classList.add("is-visible");
                observer.unobserve(entry.target);
            }
        });
    }, {
        // 元素露出 12% 就开始动画，比完全进入画面更早一点
        // Start when 12% of the element shows, a little before it is fully in view
        threshold: 0.12
    });

    for (var k = 0; k < sections.length; k++) {
        observer.observe(sections[k]);
    }
}


/* ==========================================================================
   第 10 个功能：顶部搜索框
   FEATURE 10: THE SEARCH BOX IN THE HEADER
   --------------------------------------------------------------------------
   在搜索框里输入书名或作者，按回车，就跳到书单页，
   并且那本书会被高亮出来。

   Type a book title or a writer in the search box and press Enter. The
   site opens the catalogue and the matching book is highlighted.
   ========================================================================== */
function initHeaderSearch() {
    var form = document.getElementById("header-search-form");
    var input = document.getElementById("header-search-input");

    if (!form || !input) {
        return;
    }

    var box = form;                    /* 外面的容器  The box around the input */
    var shortHint = input.getAttribute("placeholder") || "";
    var fullHint = input.getAttribute("data-hint-full") || shortHint;

    /* 点击搜索框的时候，把框变宽，英文提示出现在右边  */
    /* On a click the box grows and the English half appears on the right */
    function openBox() {
        box.classList.add("is-expanded");
        /* 完整的提示放在 title 上，鼠标停住就能看到  */
        /* The full hint goes into the title, so it shows on hover */
        input.setAttribute("title", fullHint);
    }

    /* 点了外面之后，又变回短短的样子  */
    /* After a click somewhere else it goes back to the short form */
    function closeBox() {
        box.classList.remove("is-expanded");
        input.removeAttribute("title");
    }

    /* 输入框里有字的时候加一个记号，英文提示就让位  */
    /* A mark is set when there is text, so the English hint gives way */
    function checkText() {
        if (input.value.trim() === "") {
            box.classList.remove("has-text");
        } else {
            box.classList.add("has-text");
        }
    }

    input.addEventListener("focus", openBox);

    /* 键盘 Tab 进来的时候也要展开  */
    /* It also opens when the box is reached with the Tab key */
    input.addEventListener("click", openBox);

    /* 每次打字都检查一下有没有内容  */
    /* The text is checked on every keystroke */
    input.addEventListener("input", checkText);

    /* 点到外面就收回去。mousedown 先跑，这样点击会先被输入框接住  */
    /* A click outside puts it back. mousedown runs first, so the input */
    /* still gets the click before the box closes                       */
    document.addEventListener("mousedown", function (event) {
        if (!box.contains(event.target)) {
            closeBox();
        }
    });

    /* 按 Esc 就收回去  */
    /* The Escape key also closes it */
    input.addEventListener("keydown", function (event) {
        if (event.key === "Escape") {
            closeBox();
            input.blur();
        }
    });

    checkText();

    form.addEventListener("submit", function (event) {
        // 阻止表单默认的跳转行为，我们自己控制
        // Stop the form's own jump, we handle it ourselves
        event.preventDefault();

        var keyword = input.value.trim();

        if (keyword === "") {
            // 没输入东西就直接去书单页
            // Nothing typed, so just open the catalogue
            window.location.href = "detail.html";
            return;
        }

        // 把关键词放进地址栏的书单页
        // Put the keyword into the catalogue page address
        window.location.href = "detail.html?search=" + encodeURIComponent(keyword);
    });
}


/* ==========================================================================
   第 11 个功能：欢迎区文字依次出现
   FEATURE 11: THE HERO TEXT APPEARS IN TURN
   --------------------------------------------------------------------------
   页面刚打开时，标题、段落、按钮依次淡入。

   When the page opens, the heading, the paragraph and the button fade in
   one after another.
   ========================================================================== */
function initHeroAnimation() {
    var banner = document.querySelector(".section-banner");

    if (!banner) {
        return;
    }

    /* 只取左栏的文字元素。
       右边 3D 展示台下面还有一段说明文字，不能把它当介绍段落。
       Only take the elements from the text column. The caption under the 3D
       stand is also a <p>, and it must not be treated as the introduction. */
    var column = banner.querySelector(".hero-text-col") || banner;
    var heading = column.querySelector("h2");
    var paragraph = column.querySelector("p");
    var button = column.querySelector(".btn-primary");

    if (heading) { heading.classList.add("hero-animate", "hero-animate-1"); }
    if (paragraph) { paragraph.classList.add("hero-animate", "hero-animate-2"); }
    if (button) { button.classList.add("hero-animate", "hero-animate-3"); }
}


/* ==========================================================================
   第 12 个功能：在书单页高亮搜索结果
   FEATURE 12: HIGHLIGHTING THE SEARCH RESULT ON THE CATALOGUE PAGE
   --------------------------------------------------------------------------
   搜索页跳过来时，地址栏里带着 ?search=关键词。
   这里找到匹配的书，给它加上高亮样式。

   When the visitor arrives from the search box, the address carries
   ?search=keyword. Here we find the matching book and mark it.
   ========================================================================== */
function initSearchHighlight() {
    var params = new URLSearchParams(window.location.search);
    var keyword = params.get("search");

    if (!keyword) {
        return;
    }

    var keywordLower = keyword.toLowerCase();

    // 找到每张书卡，看卡里的文字有没有包含关键词
    // Look at every book card and see whether its text holds the keyword
    var cards = document.querySelectorAll(".book-grid-card");

    for (var i = 0; i < cards.length; i++) {
        var text = cards[i].textContent.toLowerCase();

        if (text.indexOf(keywordLower) !== -1) {
            cards[i].classList.add("search-hit");
        }
    }

    // 告诉用户找到了几本
    // Tell the visitor how many were found
    var hits = document.querySelectorAll(".book-grid-card.search-hit");

    if (hits.length > 0) {
        var note = document.createElement("p");
        note.className = "search-note";
        note.innerHTML = '\u641c\u7d22 "' + keyword + '" \u627e\u5230 ' +
            hits.length + ' \u672c\u4e66\u3002 <span class="en-text">Found ' +
            hits.length + ' book(s) for "' + keyword + '".</span>';
        var first = document.querySelector(".section-book-group");
        if (first && first.parentNode) {
            first.parentNode.insertBefore(note, first);
        }
    }
}


/* ==========================================================================
   第 16 个功能：欢迎区飘落的书页
   FEATURE 16: THE FALLING PAGES IN THE HERO
   --------------------------------------------------------------------------
   欢迎区的背景里飘着一叠书页。每一页从上方慢慢落下，途中左右摇摆，
   落到底部就消失，然后重新从上面开始。
   鼠标靠近时书页会被推开一点，像是有人吹了一口气。

   In the background of the hero a stack of book pages is drifting down.
   Each page falls slowly from the top, sways on its way, vanishes at the
   bottom and then starts again from the top. When the mouse comes near,
   the pages are pushed aside, as if somebody had blown on them.

   --------------------------------------------------------------------------
   这次没有用 canvas，而是用真正的 HTML 元素。
   这样每张书页都可以有 3D 的翻转和倾斜，看起来更像是真的纸在飘。

   This time there is no canvas. The pages are real HTML elements, so each
   one can be turned and tilted in three dimensions, and they look more like
   real paper in the wind.
   ========================================================================== */
function initHeroPages() {
    var layer = document.getElementById("hero-pages");

    if (!layer) {
        return;
    }

    /* 用户如果要求减少动态效果，就不飘了。
       If the visitor asks for reduced motion, nothing falls. */
    var reduceMotion = window.matchMedia
        && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reduceMotion) {
        return;
    }

    var banner = layer.parentNode;
    var mouse = { x: null, y: null };
    var pages = [];

    /* 页面的数量跟区块宽度挂钩，窄屏就少放几页。
       The number of pages follows the width, so a narrow screen gets fewer. */
    function pageCount() {
        var width = banner.clientWidth;
        return Math.round(Math.min(26, Math.max(14, width / 46)));
    }

    function makePage() {
        var el = document.createElement("div");
        el.className = "hero-page";

        /* 每一页的大小和颜色深浅都不一样，看起来才自然。
           Each page has its own size and depth, so they do not look uniform. */
        var width = 22 + Math.random() * 20;
        var height = width * (1.25 + Math.random() * 0.25);

        el.style.width = width + "px";
        el.style.height = height + "px";

        /* 有一半的书页带卷边。
           Half of the pages have a turned-up corner. */
        if (Math.random() > 0.5) {
            el.className += " is-curl";
        }

        layer.appendChild(el);

        return {
            el: el,
            width: width,
            height: height,
            /* 落下的速度，每秒多少像素 */
            /* The falling speed, in pixels per second */
            speed: 26 + Math.random() * 34,
            /* 横向摇摆的幅度和快慢 */
            /* How far and how fast the page sways */
            swayAmount: 16 + Math.random() * 26,
            swaySpeed: 0.25 + Math.random() * 0.4,
            /* 摇摆的相位，让每张页不同步 */
            /* The phase of the sway, so no two pages move together */
            phase: Math.random() * Math.PI * 2,
            /* 自身转动的角度 */
            /* The angle the page is turned at */
            spin: (Math.random() - 0.5) * 34,
            /* 翻滚的速度 */
            /* How fast it tumbles */
            tumble: (Math.random() - 0.5) * 0.4,
            /* 离左边多远，用来算鼠标的推动 */
            /* Where it sits on the left, used to work out the push */
            offsetX: 0,
            /* 当前横向位置 */
            /* The current horizontal position */
            x: 0,
            /* 当前纵向位置 */
            /* The current vertical position */
            y: 0,
            /* 被鼠标推开后的横向速度 */
            /* The sideways speed after the mouse pushed it */
            vx: 0
        };
    }

    /* 书页只在左边的那一块区域里飘，右边留给 3D 展示台，
       这样飘落的纸不会挡住封面。
       The pages only drift in the area on the left. The right side is kept
       for the 3D stand, so the falling paper never covers a cover. */
    function fieldWidth() {
        var stage = banner.querySelector(".hero-stage");
        var width = banner.clientWidth;

        if (!stage) {
            return width;
        }

        /* 留一点空隙，不要紧贴着展示台。
           Leave a little gap, so the pages do not crowd the stand. */
        return Math.max(200, stage.offsetLeft - 40);
    }

    function build() {
        /* 先清掉旧的。
           Clear the old ones first. */
        pages = [];
        while (layer.firstChild) {
            layer.removeChild(layer.firstChild);
        }

        var count = pageCount();
        var field = fieldWidth();

        for (var i = 0; i < count; i++) {
            var page = makePage();

            page.x = Math.random() * field;
            page.y = Math.random() * banner.clientHeight;
            page.offsetX = page.x;

            pages.push(page);
        }
    }

    /* 鼠标位置是相对整个区块算的。
       The mouse position is measured against the whole hero. */
    banner.addEventListener("mousemove", function (event) {
        var rect = banner.getBoundingClientRect();
        mouse.x = event.clientX - rect.left;
        mouse.y = event.clientY - rect.top;
    });

    banner.addEventListener("mouseleave", function () {
        mouse.x = null;
        mouse.y = null;
    });

    function update(page, width, height, dt) {
        /* 往下落。
           Fall downwards. */
        page.y += page.speed * dt;

        /* 到了底部就从上面重新开始。
           Once it reaches the bottom it starts again from the top. */
        if (page.y > height + 140) {
            page.y = -140 - Math.random() * 200;
            page.x = Math.random() * fieldWidth();
            page.offsetX = page.x;
            page.vx = 0;
        }

        /* 鼠标把书页推开。
           The mouse pushes the page aside. */
        if (mouse.x !== null && mouse.y !== null) {
            var dx = mouse.x - page.x;
            var dy = mouse.y - page.y;
            var distance = Math.sqrt(dx * dx + dy * dy);
            var reach = 165;

            if (distance < reach && distance > 0) {
                /* 越近推得越狠。
                   The closer it is, the harder the push. */
                var force = (reach - distance) / reach;
                page.vx += (dx / distance) * force * 260 * dt;
            }
        }

        /* 推开的力慢慢消失，书页会荡回原来的位置。
           The push fades away, so the page drifts back to where it was. */
        page.vx -= page.vx * 1.6 * dt;

        /* 回到原来的横向位置，再加上左右摇摆。
           Back to the original position, plus the sway. */
        var sway = Math.sin(page.phase) * page.swayAmount;

        page.x += (page.offsetX + sway - page.x) * 1.6 * dt;
        page.x += page.vx * dt;

        /* 不能被推到右边去，因为那里是 3D 展示台。
           The page must not be pushed over to the right, because the 3D stand
           of book covers is over there. */
        var limit = fieldWidth() - page.width;

        if (page.x > limit) {
            page.x = limit;
            page.vx = 0;
        }

        if (page.x < 0) {
            page.x = 0;
            page.vx = 0;
        }

        /* 每页纸自己也在慢慢翻。
           Each page turns slowly as well. */
        page.spin += page.tumble * dt;
    }

    function draw(page) {
        var tilt = Math.sin(page.phase * 1.3) * 9;

        page.el.style.transform =
            "translate3d(" + page.x.toFixed(1) + "px, " + page.y.toFixed(1) + "px, 0) " +
            "rotate(" + page.spin.toFixed(2) + "deg) " +
            "rotateY(" + tilt.toFixed(2) + "deg)";

        /* 快落到底部时淡出，从顶部重新出现时淡入。
           It fades out near the bottom and fades in at the top. */
        var opacity = 0.62;

        if (page.y < 60) {
            opacity = 0.62 * (page.y + 140) / 200;
        }
        if (page.y > 0 && page.y < -60) {
            opacity = 0;
        }

        page.el.style.opacity = Math.max(0, Math.min(0.62, opacity)).toFixed(3);
    }

    var last = 0;

    function animate(now) {
        /* 算出这一帧过了多久，让速度跟帧率无关。
           Work out how long this frame took, so the speed does not depend on
           the frame rate. */
        if (!last) {
            last = now;
        }
        var dt = Math.min(0.05, (now - last) / 1000);
        last = now;

        var width = banner.clientWidth;
        var height = banner.clientHeight;

        pages.forEach(function (page) {
            update(page, width, height, dt);
            draw(page);
        });

        requestAnimationFrame(animate);
    }

    window.addEventListener("resize", build);
    build();
    requestAnimationFrame(animate);
}


/* ==========================================================================
   第 17 个功能：欢迎区的 3D 书封轮转
   FEATURE 17: THE 3D BOOK COVER TURNER IN THE HERO
   --------------------------------------------------------------------------
   欢迎区右边是一个 3D 展示台。十三本书的封面都在上面，一次只显示一本。
   这一本会自己转起来，转满两圈半以后换成下一本。
   鼠标在上面移动时，这本书会朝鼠标的方向多转一点。

   On the right of the hero there is a 3D stand with all thirteen book covers
   on it. Only one shows at a time. It turns by itself, and once it has
   turned twice and a half the next one takes over.
   When the mouse moves over it, the book turns a little further towards
   the mouse.

   --------------------------------------------------------------------------
   换书的时候不能停，也不能跳。
   这里让每一张书卡自己转，记录它自己的角度。交接的时候，
   新的一张从旧的那张停下的角度接着转，所以转动是连续的，
   中间没有停顿，也没有角度上的跳变。
   两张卡在交接的瞬间重叠在一起，慢慢淡入淡出，
   看上去就像同一本书翻过去变成了另一本。

   The turn never stops and never jumps when the book changes.
   Each card turns on its own and keeps its own angle. When the books are
   handed over, the new card picks up from exactly the angle where the old
   one stopped, so the rotation is continuous, with no pause and no jump.
   The two cards overlap for a moment and fade in and out, so it looks like
   one book turning into another.
   ========================================================================== */
function initHeroRing() {
    var ring = document.getElementById("hero-ring");

    if (!ring) {
        return;
    }

    var cards = ring.querySelectorAll(".hero-ring-card");
    var progressFill = document.getElementById("hero-ring-progress");
    var countLabel = document.getElementById("hero-ring-count");

    if (!cards.length) {
        return;
    }

    var reduceMotion = window.matchMedia
        && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    /* 一本书转多少度算一圈。这里转两圈半。 */
    /* How many degrees make one turn. The book turns two and a half times. */
    var turnsPerBook = 2.5;
    var degreesPerTurn = 360;
    var totalDegrees = turnsPerBook * degreesPerTurn;

    /* 每度要多少毫秒。数字越大转得越慢。
       900 度乘以 9 毫秒，大约 8 秒转完一本书。
       How many milliseconds each degree takes. The bigger the number, the
       slower the turn. Nine hundred degrees at 9 milliseconds each takes
       about eight seconds for one book. */
    var msPerDegree = 9;

    /* 每一张卡自己的角度。 */
    /* The angle of each card on its own. */
    var angles = [];

    /* 每一张卡开始转的时候的角度，用来算进度条。 */
    /* The angle each card started from, used for the progress bar. */
    var starts = [];

    /* 当前是第几本。 */
    /* Which book is showing now. */
    var current = 0;

    /* 鼠标带来的那一点偏移。 */
    /* The little extra angle the mouse brings in. */
    var follow = 0;
    var target = 0;

    for (var i = 0; i < cards.length; i++) {
        angles[i] = 0;
        starts[i] = 0;
    }

    function updateCount() {
        if (!countLabel) {
            return;
        }

        countLabel.innerHTML =
            "第 " + (current + 1) + " 本 / " + cards.length +
            " <span class=\"en-text\">Book " + (current + 1) + " of " + cards.length + "</span>";
    }

    /* 换到下一本。新的一张从旧的那张停下的角度接着转，
       所以转动是连续的，中间没有停顿。
       Move on to the next book. The new card picks up from exactly the angle
       where the old one stopped, so the rotation stays continuous. */
    function showNext() {
        var next = (current + 1) % cards.length;
        var old = cards[current];
        var fresh = cards[next];

        /* 旧的那张开始淡出。 */
        /* The old one starts to fade out. */
        if (old) {
            old.classList.remove("is-current");
            old.classList.add("is-leaving");
        }

        /* 新的那张淡进来。 */
        /* The new one fades in. */
        fresh.classList.add("is-current");

        /* 接着旧的那张的角度继续转，一度都不差。
           Carry on from the angle the old one stopped at, to the degree. */
        angles[next] = angles[current];
        starts[next] = angles[next];

        current = next;

        updateCount();

        /* 等淡出结束，把旧卡的标记清掉。 */
        /* Clear the old card once the fade has finished. */
        window.setTimeout(function () {
            if (old) {
                old.classList.remove("is-leaving");
            }
        }, 1250);
    }

    if (reduceMotion) {
        /* 不喜欢动画的人就只看一本，不转。 */
        /* People who ask for reduced motion see one still cover. */
        cards[0].classList.add("is-current");
        updateCount();
        if (progressFill) {
            progressFill.style.width = "0%";
        }
        return;
    }

    /* 鼠标在展示台上移动时，书会朝鼠标方向多转一点。 */
    /* When the mouse moves over the stand, the book turns towards it. */
    ring.addEventListener("mousemove", function (event) {
        var rect = ring.getBoundingClientRect();
        var ratio = (event.clientX - rect.left) / rect.width;

        target = (ratio - 0.5) * 42;
    });

    ring.addEventListener("mouseleave", function () {
        target = 0;
    });

    var last = 0;

    function animate(now) {
        if (!last) {
            last = now;
        }

        /* 这一帧过了多少毫秒。 */
        /* How many milliseconds this frame took. */
        var dt = now - last;
        last = now;

        /* 跟随鼠标的角度慢慢靠近。 */
        /* The angle that follows the mouse eases towards its target. */
        follow += (target - follow) * 0.06;

        /* 当前这一张继续转。 */
        /* The current card keeps turning. */
        angles[current] += dt / msPerDegree;

        /* 转够两圈半就换下一本。 */
        /* Once it has turned far enough, the next book takes over. */
        if (angles[current] - starts[current] >= totalDegrees) {
            showNext();
        }

        /* 进度条显示这一本转到哪里了。 */
        /* The progress bar shows how far this book has turned. */
        if (progressFill) {
            var done = Math.min(1, (angles[current] - starts[current]) / totalDegrees);
            progressFill.style.width = (done * 100).toFixed(1) + "%";
        }

        /* 把每一张卡的角度写回元素。
           只有当前这张在转，其余的停在交接时的角度上，
           慢慢淡出，这样交接的时候看上去才连贯。
           Write every card's angle back to the element. Only the current one
           is turning; the others stay where the handover left them and fade
           away slowly, so the change looks continuous. */
        for (var i = 0; i < cards.length; i++) {
            cards[i].style.transform =
                "rotateY(" + (angles[i] + follow).toFixed(2) + "deg)";
        }

        requestAnimationFrame(animate);
    }

    cards[0].classList.add("is-current");
    updateCount();
    requestAnimationFrame(animate);
}







/* ==========================================================================
   第 18 个功能：书单页的封面书架
   FEATURE 18: THE COVER SHELF ON THE CATALOGUE PAGE
   --------------------------------------------------------------------------
   书单页标题右边有一块空的地方。这里在那儿放一个书架，
   上面立着几本最受欢迎的书，正面朝外，能看见封面。
   每次打开页面换一批不同的书，所以每次看到的都不一样。

   There is an empty space to the right of the title on the catalogue page.
   This puts a shelf there with a few of the most wanted books on it, facing
   outwards so that you can see their covers. A different set of books is
   chosen each time the page is opened, so every visit shows something a
   little different.

   --------------------------------------------------------------------------
   每本书是一张真的封面图，还带着一点书口的厚度。
   靠近鼠标的那一本会往前倾，像是在给人看自己的封面。

   Each book is a real cover picture, with a little bit of the page block
   showing at its edge. The one nearest the mouse leans forward, as if it
   were showing its cover to somebody.
   ========================================================================== */
function initCatalogueShelf() {
    var shelf = document.getElementById("cat-shelf");

    if (!shelf) {
        return;
    }

    /* 十三本书的数据：书名、英文名、封面图。 */
    /* The thirteen books: the Chinese title, the English title and the cover. */
    var ALL = [
        { cn: "活着", en: "To Live", img: "images/活着.jpg" },
        { cn: "小王子", en: "The Little Prince", img: "images/小王子.jpg" },
        { cn: "人类简史", en: "Sapiens", img: "images/人类简史.jpg" },
        { cn: "平凡的世界", en: "The Ordinary World", img: "images/平凡的世界.jpg" },
        { cn: "人间失格", en: "No Longer Human", img: "images/人间失格.jpg" },
        { cn: "追风筝的人", en: "The Kite Runner", img: "images/追风筝的人.jpg" },
        { cn: "乡土中国", en: "From the Soil", img: "images/乡土中国.jpg" },
        { cn: "消费社会", en: "The Consumer Society", img: "images/消费社会.jpg" },
        { cn: "国家与社会", en: "The Nation and Society", img: "images/国家与社会.jpg" },
        { cn: "高等数学", en: "Advanced Mathematics", img: "images/高等数学.jpg" },
        { cn: "数据结构", en: "Data Structures", img: "images/数据结构.jpg" },
        { cn: "计算机网络", en: "Computer Networks", img: "images/计算机网络.jpg" },
        { cn: "普通物理", en: "General Physics", img: "images/普通物理.jpg" }
    ];

    /* 架子上要摆多少本书，取决于一共收录了多少本。
       传送带要够长才看得出在循环，所以这里把十三本都摆上。
       How many books go on the shelf depends on how many are held. The
       belt has to be long for the loop to be plain to see, so all thirteen
       are put up. */
    var books = Array.prototype.slice.call(
        shelf.querySelectorAll(".cat-shelf-book")
    );

    /* 页面里放的空位不够，就补到刚好够用。
       If the page does not have enough empty slots, more are added until
       there are exactly enough. */
    while (books.length < ALL.length) {
        var slot = document.createElement("div");
        slot.className = "cat-shelf-book";
        slot.setAttribute("aria-hidden", "true");

        /* 新加的空位要放在木板前面，不能挡住木板
           The new slot goes in front of the board, not over it. */
        var board = shelf.querySelector(".cat-shelf-board");

        if (board) {
            shelf.insertBefore(slot, board);
        } else {
            shelf.appendChild(slot);
        }

        books.push(slot);
    }

    /* 书架上书的统一规格。
       The one size every book on the shelf is drawn at.
       高 HIGH 是每本书的高度；比例 RATIO 是宽除以高，
       0.82 这个比例接近方形，这样裁切封面时切掉的部分最少，
       书名基本都留着。
       HIGH is the height of a book. RATIO is the width divided by the
       height; 0.82 sits close to a square, so the cover is cropped as
       little as possible and the title almost always stays in view.
       间距 GAP 是两本书之间留的空隙，固定不变，
       这样一排书看起来是等距的。
       GAP is the space between two books. It does not change, so the row
       reads as evenly spaced.

       书的高度要占满边框下半截，
       剩下的那半截空出来给粒子和流星。
       边框里高 467 像素，书高 300 像素，
       正好占了一半多，下半截满满当当。
       The height of a book fills the lower half of the frame. What is left
       of the upper half is given over to the particles and the shooting
       stars. The frame is 467 pixels tall and a book is 300, so the books
       take a little more than half of it and the lower part is full. */
    var BOOK_HEIGHT = 300;
    var BOOK_RATIO = 0.82;
    /* 间隙收小一点，让书挨得更紧，看着像真的摆在架子上。
       传送带上一排书才不会稀稀拉拉。
       The gap is kept small so the books stand close together, the way
       they would really be on a shelf, and so that the belt is not spread
       out too thin. */
    var BOOK_GAP = 8;

    /* 书架能放书的宽度。要按架子实际宽度来算，
       这样窄屏的时候书也能铺开。
       How much room the shelf gives to the books. It is worked out from
       the real width of the shelf, so the books spread out on a narrow
       screen as well. */
    var span = Math.max(240, shelf.clientWidth - 24);

    /* 每本书在架子上的位置：大小、倾斜、层级。 */
    /* Where each book sits on the shelf: its size, its lean and its layer. */
    function place(el, index, total, scale) {
        /* 每本书的盒子按它自己封面的比例来定，
           所以封面能完整地填满盒子，一点也不裁。
           比例相近的书看起来还是差不多大，
           只是方形的封面比竖长的封面宽一点，
           像真的书架上那样，厚薄不一样。
           The box of a book follows the shape of its own cover, so the
           cover fills the box completely and nothing is cut off. Books
           with a similar shape still look about the same size, only a
           square cover is a little wider than a tall one, the way real
           books of different thickness stand side by side. */
        var height = BOOK_HEIGHT * scale;

        /* 找出这本书自己的封面比例。
           Find the shape of this book's own cover. */
        var img = el.querySelector("img");
        var ratio = BOOK_RATIO;

        if (img && img.naturalWidth && img.naturalHeight) {
            ratio = img.naturalWidth / img.naturalHeight;
        }

        /* 比例不能差太多，不然一排书看起来参差不齐。
           所以最窄的书也有这个宽度，
           最宽的书也不超过这个宽度，
           都在这个范围里按自己的比例来。
           方形的封面是最宽的，
           所以给它留到一点二五，
           这样方形的书也能整个露出来。
           The shapes must not differ too much or the row looks ragged. So
           the narrowest book is still this wide and the widest is no
           wider than this, and inside that range each one keeps its own
           shape. A square cover is the widest of them, so it is given
           room up to a quarter more, and a square book is whole as well. */
        ratio = Math.max(BOOK_RATIO * 0.78, Math.min(BOOK_RATIO * 1.25, ratio));

        var width = height * ratio;

        /* 书的盒子有时候外面还套着一个链接，
           那是动效层后来加的。
           位置和大小都记在链接上，
           所以这里要跟着链接一起改，
           不然链接还是旧的大小，
           书就会跑到框外面去，或者挤在一起。
           The box of a book sometimes has a link wrapped around it, put
           there by the motion layer later. The place and the size are
           both kept on the link, so it has to be changed as well, or the
           link keeps the old size and the book ends up outside the frame
           or bunched up together. */
        var box = el;

        if (el.parentNode && el.parentNode.className === "cat-shelf-link") {
            box = el.parentNode;
        }

        box.style.width = width.toFixed(1) + "px";
        box.style.height = height.toFixed(1) + "px";

        /* 每本书往旁边歪一点点，像真的靠在架子上。 */
        /* Each book leans a little to one side, as if it were really
           propped up on the shelf. */
        var lean = (Math.random() - 0.5) * 5;
        el.style.setProperty("--tilt", lean.toFixed(2) + "deg");
    }

    /* 把这一排书摆开：每本书的宽度按自己的封面来，
       所以每一本的宽度都要单独算，
       整排从左边开始排好，再整体居中。
       Spread the row out: the width of each book follows its own cover,
       so the width of every one is worked out on its own, and the row is
       lined up from the left and then centred as a whole. */
    function layOut() {
        var gap = BOOK_GAP;
        var totalWidth = 0;

        /* 大小和位置有时候记在书上，
           有时候记在套着书的链接上，
           两种都要算进去。
           The size and the place are sometimes kept on the book and
           sometimes on the link wrapped around it, and both have to be
           counted. */
        function boxOf(el) {
            if (el.parentNode && el.parentNode.className === "cat-shelf-link") {
                return el.parentNode;
            }

            return el;
        }

        for (var w = 0; w < books.length; w++) {
            totalWidth += parseFloat(boxOf(books[w]).style.width) || 0;
        }

        totalWidth += gap * (books.length - 1);

        /* 整排比架子窄就居中，宽了就从左边开始排。
           Centre the row if it is narrower than the shelf, otherwise start
           it at the left. */
        var cursor = Math.max(4, (span - totalWidth) / 2 + 4);

        books.forEach(function (el, index) {
            var box = boxOf(el);

            box.style.left = cursor.toFixed(1) + "px";
            cursor += (parseFloat(box.style.width) || 0) + gap;
        });
    }

    /* 屏幕窄的时候，书要一起缩小，不然右边那本会掉出画面。
       On a narrow screen the books have to shrink together, otherwise the
       one on the right falls out of the picture. */
    function fitScale(category) {
        /* 架子上一次只摆一个分类的书，
           所以只算这一类的书，
           而不是算架子上的全部十三本，
           不然传送带上的书会把架子上的书缩得很小。
           Only one category stands on the shelf at a time, so only that
           category is counted and not all thirteen on the shelf, otherwise
           the books on the belt would make the ones on the shelf tiny. */
        if (!category) {
            category = "";
        }

        /* 每本书的宽度按自己的封面来，
           所以要一本一本加起来才知道这一排到底有多宽。
           以前是拿最宽的那一本乘以本数，
           方形的封面一多就估得比实际宽，
           缩放就不到位，两边的书被边框切掉半本。
           现在是每一本各算各的，再加起来，
           算出来的就是这一排真实的宽度。
           The width of each book follows its own cover, so the real width
           of the row is only known by adding them up one by one. The width
           used to be worked out from the widest one times the number of
           books, and with square covers in the row that came out wider
           than it really was, so the shrink fell short and the books at
           either end were cut in half by the frame. Now every one is
           counted on its own and added up, which is the real width of
           the row. */
        var rowWidth = 0;
        var count = 0;

        for (var r = 0; r < books.length; r++) {
            var one = books[r];

            if (category && one.getAttribute("data-category") !== category) {
                continue;
            }

            var img = one.querySelector("img");
            var ratio = BOOK_RATIO;

            if (img && img.naturalWidth && img.naturalHeight) {
                ratio = img.naturalWidth / img.naturalHeight;
            }

            ratio = Math.max(BOOK_RATIO * 0.78, Math.min(BOOK_RATIO * 1.25, ratio));

            rowWidth += BOOK_HEIGHT * ratio;
            count++;
        }

        if (!count) {
            return 1;
        }

        var fullWidth = rowWidth + BOOK_GAP * (count - 1);

        /* 架子有多宽。 */
        /* How wide the shelf is. */
        var room = span - 8;

        if (fullWidth <= room) {
            return 1;
        }

        /* 这一排要缩多少才放得下。
           How much the row has to shrink to fit. */
        var scale = room / fullWidth;

        /* 书缩得太小就不好看了，
           所以至少要留在这个高度以上。
           But there is a point where the books look too small, so a book
           keeps at least this height. */
        var MIN_HEIGHT = 210;

        if (BOOK_HEIGHT * scale < MIN_HEIGHT) {
            scale = MIN_HEIGHT / BOOK_HEIGHT;
        }

        return scale;
    }

    /* 每本书属于哪一类，从页面上已有的分组里读出来，
       不用另外写一份对照表。
       Which category each book belongs to is read from the groups that are
       already on the page, so there is no second list to keep in step. */
    var CATEGORY_OF = {};

    (function readCategories() {
        var groups = document.querySelectorAll(".section-book-group");

        for (var g = 0; g < groups.length; g++) {
            var category = groups[g].getAttribute("data-category");
            var links = groups[g].querySelectorAll(".book-card-link");

            for (var l = 0; l < links.length; l++) {
                var match = (links[l].getAttribute("href") || "").match(/book=([^&]+)/);

                if (match) {
                    CATEGORY_OF[decodeURIComponent(match[1])] = category;
                }
            }
        }
    })();

    /* 最多的一类是哪一类。
       算书的尺寸要按最多的那一类来，
       这样每一类摆出来都放得下，
       书的大小也就只由一类里最多的那几本决定。
       Which category has the most books. The size of the books is worked
       out from the largest of them, so that every category fits, and the
       size is decided by the biggest category alone. */
    function largestCategory() {
        var counts = {};
        var most = 0;
        var widest = "";

        for (var key in CATEGORY_OF) {
            if (!Object.prototype.hasOwnProperty.call(CATEGORY_OF, key)) {
                continue;
            }

            var name = CATEGORY_OF[key];
            counts[name] = (counts[name] || 0) + 1;

            if (counts[name] > most) {
                most = counts[name];
                widest = name;
            }
        }

        return widest;
    }

    /* 摆书：随机挑几本，把封面放上去。 */
    /* Set the shelf up: pick a few books at random and put their covers on it. */
    function setUp() {
        /* 传送带上放全部十三本，一本都不少，
           这样带子够长，转起来才看得出是在循环。
           The belt carries all thirteen books, not a few, so that it is
           long enough for the loop to be plain to see. */
        var chosen = ALL.slice();

        books.forEach(function (el, index) {
            var book = chosen[index];

            el.innerHTML = "<img src=\"" + book.img + "?v=13\" alt=\"\">";

            el.setAttribute("data-book", book.cn);
            el.setAttribute("data-category", CATEGORY_OF[book.cn] || "literature");
            el.setAttribute("title", book.cn + " " + book.en);
            el.setAttribute("aria-label", book.cn + " " + book.en);

            el.classList.remove("is-starred");
        });

        /* 屏幕窄就把书一起缩小，先算出缩放比例。 */
        /* On a narrow screen the books shrink together, so work out the
           scale first. */
        var scale = fitScale(largestCategory());

        books.forEach(function (el, index) {
            place(el, index, books.length, scale);
        });

        layOut();

        /* 封面图是一张张下载回来的，
           下载完才知道它到底有多宽多高。
           所以图都到位以后再摆一次，
           这时候每本书的盒子才能照自己的封面定下大小。
           The covers arrive one by one, and only once they are here do we
           know how wide and how tall each one is. So the shelf is set up
           again when the pictures have all arrived, and only then can the
           box of each book take the shape of its own cover. */
        var pending = 0;

        books.forEach(function (el) {
            var img = el.querySelector("img");

            if (!img) {
                return;
            }

            if (img.complete && img.naturalWidth) {
                return;
            }

            pending++;

            var done = function () {
                pending--;

                if (pending <= 0) {
                    var again = fitScale(largestCategory());

                    books.forEach(function (one, index) {
                        place(one, index, books.length, again);
                    });

                    layOut();
                }
            };

            img.addEventListener("load", done, { once: true });
            img.addEventListener("error", done, { once: true });
        });

        /* 最受欢迎的那一本：也就是最新登记的那一本，
           也就是数据里最后那本。这里给它一个金色角标。
           The most wanted book is the one that joined last, so it is the
           last one in the list. It gets a gold corner mark. */
        if (books.length) {
            books[books.length - 1].classList.add("is-starred");
        }
    }

    /* 鼠标靠近时，书会往前倾。 */
    /* When the mouse comes near, a book leans forward. */
    function watchMouse() {
        var rect = shelf.getBoundingClientRect();

        /* 每本书现在的角度，和它要去的角度。 */
        /* The angle of each book now, and the angle it is heading for. */
        var state = books.map(function () {
            return { lean: 0, target: 0, push: 0, pushTarget: 0 };
        });

        function frame() {
            state.forEach(function (s, index) {
                /* 慢慢推过去，不是突然跳过去。 */
                /* Ease towards the target, never jump. */
                s.lean += (s.target - s.lean) * 0.11;
                s.push += (s.pushTarget - s.push) * 0.11;

                books[index].style.setProperty("--lean", s.lean.toFixed(2) + "deg");
                books[index].style.setProperty("--push", s.push.toFixed(2) + "px");
            });

            requestAnimationFrame(frame);
        }

        requestAnimationFrame(frame);

        shelf.addEventListener("mousemove", function (event) {
            var x = event.clientX - rect.left;
            var y = event.clientY - rect.top;

            /* 先找出离鼠标最近的那本书，只有它会往前倾。 */
            /* Find the book nearest to the mouse. Only that one leans. */
            var nearest = -1;
            var nearestDistance = Infinity;

            books.forEach(function (el, index) {
                var bookRect = el.getBoundingClientRect();
                var bx = bookRect.left - rect.left + bookRect.width / 2;
                var by = bookRect.top - rect.top + bookRect.height / 2;
                var dx = x - bx;
                var dy = y - by;
                var distance = Math.sqrt(dx * dx + dy * dy);

                if (distance < nearestDistance) {
                    nearestDistance = distance;
                    nearest = index;
                }
            });

            books.forEach(function (el, index) {
                if (index === nearest && nearestDistance < 110) {
                    /* 往鼠标那边转过去一点。 */
                    /* Turn towards the mouse a little. */
                    var bookRect = el.getBoundingClientRect();
                    var bx = bookRect.left - rect.left + bookRect.width / 2;
                    state[index].target = x > bx ? 9 : -9;
                    state[index].pushTarget = 14;
                } else {
                    state[index].target = 0;
                    state[index].pushTarget = 0;
                }
            });
        });
    }

    setUp();
    watchMouse();

    /* 把架子和筛选按钮的联动交给动效层去管：
       选「全部」就换成传送带，选某一类就换成浮动。
       The link between the shelf and the filter buttons is left to the
       motion layer: picking "All" switches to the conveyor belt, and
       picking a single category switches to the float. */
    window.SHISHUXIANG_SHELF = {
        shelf: shelf,
        books: books,
        categoryOf: CATEGORY_OF,
        /* 间隙和书的高度也一起交出去，动效层照着用，
           两边就不会各写一套数字而对不上。
           The gap and the height of a book are handed over as well, so the
           motion layer uses the same numbers and the two sides cannot
           drift apart. */
        gap: BOOK_GAP,
        height: BOOK_HEIGHT,
        /* 换分类的时候，书要重新算一次大小，
           少的那一类要放大一点，才摆得满这一排。
           所以把重新排书的办法交出去。
           When the category changes the books have to be worked out again,
           so that a category with fewer books is made a little bigger and
           still fills its row. So the way of setting the shelf up again
           is handed over. */
        refit: function (category) {
            var scale = fitScale(category);

            books.forEach(function (el, index) {
                place(el, index, books.length, scale);
            });

            layOut();
        }
    };
}




/* ==========================================================================
   页面载入时启动所有功能
   RUN EVERYTHING WHEN THE PAGE LOADS
   --------------------------------------------------------------------------
   DOMContentLoaded 表示整个页面结构已经解析完毕，
   这时候才能安全地找到并操作页面上的元素。
   DOMContentLoaded fires once the whole document has been parsed, which is
   the earliest safe moment to look for and manipulate elements.

   如果脚本是在 DOMContentLoaded 之后才被加载的（缓存命中时偶尔会发生），
   readyState 已经不是 "loading"，这时直接执行即可。
   If the script happens to be evaluated after DOMContentLoaded has already
   fired, readyState is no longer "loading" and we run straight away.
   ========================================================================== */
function startEverything() {
    // 公用功能（三个页面都有）
    // Shared features (present on every page)
    initFooterYear();
    initBackToTop();

    // 首页专用
    // Home page only
    initNoticeRotation();

    // 书单页专用
    // Catalogue page only
    initCategoryFilter();

    // 书单页专用：每一类书铺满整行
    // Catalogue page only: every group fills the whole row
    initGridFillRow();

    // 留言板页专用：分类与书单联动
    // Message board page only: the category filters the book list
    initCategoryToBooksLink();

    // 留言板页专用
    // Message board page only
    initFormValidation();

    // 书籍详情页专用
    // Book detail page only
    initBookDetail();

    // 动画：滚动淡入、欢迎区依次出现、搜索框
    // Animation: fade in on scroll, the hero text, the search box
    initScrollAnimation();
    initHeroAnimation();
    initHeaderSearch();
    initSearchHighlight();

    // 欢迎区的飘落书页与 3D 书封轮转
    // The falling pages and the turning book covers in the hero
    initHeroPages();
    initHeroRing();

    // 书单页右上角的封面书架
    // The cover shelf in the top right of the catalogue page
    initCatalogueShelf();
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", startEverything);
} else {
    // DOM 已经就绪，直接启动
    // The DOM is already ready, so start immediately
    startEverything();
}
