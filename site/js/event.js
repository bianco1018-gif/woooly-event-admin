
/**
 * WOOOLY ANJO イベント一覧
 * data/events.json を読み込んで表示
 * イベント別フライヤー画像対応版
 */

(function () {
  "use strict";

  const list = document.getElementById("event-list");
  const sortButtons = document.querySelectorAll(".sort-button");

  if (!list) return;

  let events = [];
  let currentSort = "desc";


  /* HTMLエスケープ */

  function escapeHTML(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }


  /* 日付の日本語表示 */

  function formatDateJP(dateString) {
    const parts = String(dateString).split("-");

    if (parts.length !== 3) {
      return escapeHTML(dateString);
    }

    const date = new Date(
      Number(parts[0]),
      Number(parts[1]) - 1,
      Number(parts[2])
    );

    const days = [
      "日", "月", "火", "水", "木", "金", "土"
    ];

    return `${parts[0]}年${Number(parts[1])}月${Number(parts[2])}日（${days[date.getDay()]}）`;
  }


  /* 並び替え用の日付 */

  function eventDateValue(event) {
    const time = event.start || "00:00";

    return new Date(`${event.date}T${time}:00`);
  }


  /* 終了済みイベントの判定 */

  function isPastEvent(event) {
    if (!event.date) return false;

    const endTime = event.end || "23:59";

    return new Date(
      `${event.date}T${endTime}:59`
    ).getTime() < Date.now();
  }


  /* 開催時間 */

  function timeText(event) {
    if (event.start && event.end) {
      return `${event.start}〜${event.end}`;
    }

    return event.start || event.end || "";
  }


  /* =====================================
     フライヤー画像の生成
  ===================================== */

  function createFlyerHTML(event) {

    const flyer = String(event.flyer ?? "").trim();

    if (!flyer) {
      return "";
    }

    // 指定された画像フォルダと形式のみ許可

    const validPath =
      /^images\/flyers\/[a-zA-Z0-9_-]+\.(png|jpg|jpeg|webp)$/i;

    if (!validPath.test(flyer)) {
      return "";
    }

    const alt = String(
      event.flyerAlt || `${event.name}のフライヤー`
    );

    return `
      <figure class="event-flyer"
              style="margin:20px 0 0;text-align:center;">

        <a
          class="event-flyer-link"
          href="${escapeHTML(flyer)}"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="${escapeHTML(alt)}を拡大表示"
        >

          <img
            class="event-flyer-image"
            src="${escapeHTML(flyer)}"
            alt="${escapeHTML(alt)}"
            loading="lazy"
            decoding="async"
            style="display:block;width:100%;max-width:320px;height:auto;margin:0 auto;"
          >

        </a>

        <figcaption class="event-flyer-caption">
          フライヤー画像をタップして拡大
        </figcaption>

      </figure>
    `;
  }


  /* =====================================
     イベント一覧の表示
  ===================================== */

  function render() {

    if (!events.length) {

      list.innerHTML =
        '<div class="event-empty">現在、掲載中のイベントはありません。</div>';

      return;
    }


    const sorted = [...events].sort((a, b) => {

      const diff =
        eventDateValue(a) - eventDateValue(b);

      return currentSort === "asc"
        ? diff
        : -diff;

    });


    list.innerHTML = "";


    sorted.forEach((event) => {

      const article =
        document.createElement("article");

      article.className = "event-item";


      const past = isPastEvent(event);

      if (past) {
        article.classList.add("is-past");
      }


      /* 地図リンク */

      const venueQuery =
        event.address || event.venue || "";

      const mapUrl = venueQuery
        ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(venueQuery)}`
        : "";


      /* 外部イベントリンク */

      const eventUrl =
        /^https?:\/\//i.test(event.url || "")
          ? event.url
          : "";


      const time = timeText(event);


      /* フライヤー画像 */

      const flyerHTML = createFlyerHTML(event);


      /* イベントカード */

      article.innerHTML = `

        <div class="event-head">

          <div class="event-name">

            ${past
              ? '<span class="status-done">終了</span>'
              : ""}

            ${escapeHTML(event.name)}

          </div>

          <time
            class="event-date"
            datetime="${escapeHTML(event.date)}"
          >

            ${formatDateJP(event.date)}

          </time>

        </div>


        <div class="event-detail">

          ${time
            ? `<p class="event-time">
                 <strong>時間</strong>
                 ${escapeHTML(time)}
               </p>`
            : ""}

          ${event.venue
            ? `<p class="event-venue">
                 <strong>会場</strong>
                 ${escapeHTML(event.venue)}
               </p>`
            : ""}

          ${event.address
            ? `<p class="event-address">
                 <strong>住所</strong>
                 ${escapeHTML(event.address)}
               </p>`
            : ""}

          ${event.note
            ? `<p class="event-note">
                 ${escapeHTML(event.note)}
               </p>`
            : ""}


          <div class="event-links">

            ${mapUrl
              ? `<a
                   href="${mapUrl}"
                   target="_blank"
                   rel="noopener noreferrer"
                 >
                   地図を見る →
                 </a>`
              : ""}

            ${eventUrl
              ? `<a
                   href="${escapeHTML(eventUrl)}"
                   target="_blank"
                   rel="noopener noreferrer"
                 >
                   イベント詳細 →
                 </a>`
              : ""}

          </div>


          ${flyerHTML}


        </div>
      `;


      /* 画像の読み込みに失敗した場合 */

      const flyerImage =
        article.querySelector(".event-flyer-image");

      if (flyerImage) {

        flyerImage.addEventListener("error", () => {

          const flyerArea =
            flyerImage.closest(".event-flyer");

          if (flyerArea) {
            flyerArea.remove();
          }

        });

      }


      list.appendChild(article);

    });

  }


  /* =====================================
     JSONデータの読み込み
  ===================================== */

  async function loadEvents() {

    try {

      const response = await fetch(
        `data/events.json?v=${Date.now()}`,
        {
          cache: "no-store"
        }
      );


      if (!response.ok) {

        throw new Error(
          `HTTP ${response.status}`
        );

      }


      const data = await response.json();


      if (!Array.isArray(data)) {

        throw new Error(
          "events.json の形式が正しくありません"
        );

      }


      events = data;

      render();


    } catch (error) {

      console.error(
        "イベント情報の読み込みに失敗しました:",
        error
      );

      list.innerHTML =
        '<div class="event-error">イベント情報を読み込めませんでした。<br>時間をおいて再度お試しください。</div>';

    }

  }


  /* =====================================
     並び替えボタン
  ===================================== */

  sortButtons.forEach((button) => {

    button.addEventListener("click", () => {

      currentSort =
        button.dataset.sort === "asc"
          ? "asc"
          : "desc";


      sortButtons.forEach((item) => {

        const active = item === button;

        item.classList.toggle(
          "active",
          active
        );

        item.setAttribute(
          "aria-pressed",
          String(active)
        );

      });


      render();

    });

  });


  /* 初期読み込み */

  loadEvents();

})();


/* =========================================
   フライヤー拡大表示モーダル
   ========================================= */

(function () {
    "use strict";

    const modal = document.createElement("dialog");

    modal.id = "flyer-modal";
    modal.className = "flyer-modal";
    modal.setAttribute("aria-labelledby", "flyer-modal-title");

    modal.innerHTML = `
        <div class="flyer-modal-content">

            <div class="flyer-modal-header">

                <h2 id="flyer-modal-title">
                    フライヤー
                </h2>

                <button
                    type="button"
                    class="flyer-modal-close"
                    aria-label="閉じる">
                    &times;
                </button>

            </div>

            <div class="flyer-modal-body">

                <img
                    id="flyer-modal-image"
                    alt="">

            </div>

            <div class="flyer-modal-footer">

                <button
                    type="button"
                    class="flyer-modal-back">
                    ← イベント情報へ戻る
                </button>

            </div>

        </div>
    `;

    document.body.appendChild(modal);

    const modalImage =
        modal.querySelector("#flyer-modal-image");

    const closeButton =
        modal.querySelector(".flyer-modal-close");

    const backButton =
        modal.querySelector(".flyer-modal-back");

    let previousFocus = null;
    let previousOverflow = "";
    let previousScroll = 0;


    /* モーダルを開く */

    function openFlyer(link) {

        if (modal.open) return;

        const image = link.querySelector("img");

        if (!image) return;

        previousFocus = link;
        previousScroll = window.scrollY;
        previousOverflow = document.body.style.overflow;

        modalImage.src = link.href;
        modalImage.alt = image.alt;

        modal.showModal();

        document.body.style.overflow = "hidden";

        closeButton.focus({
            preventScroll: true
        });

    }


    /* モーダルを閉じる */

    function closeFlyer() {

        if (modal.open) {
            modal.close();
        }

    }


    /* フライヤー画像のクリック */

    document.addEventListener("click", function (event) {

        const link = event.target.closest(
            ".event-flyer-link"
        );

        if (!link) return;

        event.preventDefault();

        openFlyer(link);

    });


    /* 閉じるボタン */

    closeButton.addEventListener(
        "click",
        closeFlyer
    );

    backButton.addEventListener(
        "click",
        closeFlyer
    );


    /* 背景をクリックして閉じる */

    modal.addEventListener("click", function (event) {

        if (event.target === modal) {
            closeFlyer();
        }

    });


    /* 閉じた後の復元 */

    modal.addEventListener("close", function () {

        document.body.style.overflow =
            previousOverflow;

        modalImage.removeAttribute("src");

        if (previousFocus && previousFocus.isConnected) {

            previousFocus.focus({
                preventScroll: true
            });

        }

        window.scrollTo(0, previousScroll);

    });

})();
