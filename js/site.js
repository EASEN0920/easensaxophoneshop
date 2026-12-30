(function () {
  var toggle = document.querySelector("[data-menu-toggle]");
  var mobileNav = document.querySelector("[data-mobile-nav]");
  if (toggle && mobileNav) {
    toggle.addEventListener("click", function () {
      var open = mobileNav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }

  var SHOPIFY_DOMAIN = "tk-saxophone.myshopify.com";
  var SHOPIFY_TOKEN = "6992f8d32d2f2b395e09519c2760f80f";
  var LINE_URL = "https://lin.ee/F8b9DOB";
  var PHONE_TEL = "tel:0911375938";

  function hidePrice(title) {
    return title.indexOf("傳奇") !== -1 || title.indexOf("雅柏") !== -1;
  }

  function needsCallFirst(title) {
    return title.indexOf("震動螺絲") !== -1;
  }

  function isMouthpiece(title) {
    return title.indexOf("吹嘴") !== -1;
  }

  function productGroup(product) {
    if (hidePrice(product.title)) return "store";
    if (isMouthpiece(product.title)) return "mouthpiece";
    return "accessory";
  }

  function groupRank(product) {
    var group = productGroup(product);
    if (group === "mouthpiece") return 0;
    if (group === "accessory") return 1;
    return 2;
  }

  function formatPrice(amount) {
    return "NT$ " + Number(amount).toLocaleString("zh-TW");
  }

  function priceHtml(product) {
    if (hidePrice(product.title)) {
      return '<p class="muted">請至旗艦店試吹購買</p>';
    }
    var min = Number(product.price);
    var max = Number(product.priceMax);
    var label = formatPrice(min);
    var note = "";
    if (max > min) {
      label += " 起";
      note = '<p class="muted price-note">規格與售價以商品頁為準</p>';
    }
    return '<p class="price">' + label + "</p>" + note;
  }

  function ctaHtml(product) {
    if (hidePrice(product.title)) {
      return (
        '<a class="btn-dark" href="' +
        LINE_URL +
        '" target="_blank" rel="noopener noreferrer">預約試吹</a>'
      );
    }
    if (needsCallFirst(product.title)) {
      return '<a class="btn-dark" href="' + PHONE_TEL + '">請先電洽規格</a>';
    }
    if (!product.available) {
      return (
        '<a class="btn-dark" href="' +
        LINE_URL +
        '" target="_blank" rel="noopener noreferrer">已售完，請洽詢</a>'
      );
    }
    return (
      '<a class="btn-dark" href="' +
      product.url +
      '" target="_blank" rel="noopener noreferrer">立即購買</a>'
    );
  }

  function productCard(product) {
    var badge = "";
    if (hidePrice(product.title)) {
      badge = '<p class="product-badge">需到店試吹購買</p>';
    } else if (!product.available) {
      badge = '<p class="product-badge product-badge-soldout">目前售完</p>';
    } else if (needsCallFirst(product.title)) {
      badge = '<p class="product-badge">訂購前請先確認規格</p>';
    } else {
      badge = '<p class="product-badge product-badge-online">可線上購買</p>';
    }
    return (
      '<article class="product-card">' +
      '<img src="' +
      product.img +
      '" alt="' +
      product.title.replace(/"/g, "") +
      ' - TK SAXOPHONE" loading="lazy" width="600" height="600">' +
      '<div class="body">' +
      badge +
      "<h3>" +
      product.title +
      "</h3>" +
      priceHtml(product) +
      ctaHtml(product) +
      "</div></article>"
    );
  }

  function renderGrouped(products) {
    var groups = [
      { key: "mouthpiece", title: "可線上購買｜吹嘴" },
      { key: "accessory", title: "可線上購買｜配件" },
      { key: "store", title: "需到店試吹購買" },
    ];
    return groups
      .map(function (group) {
        var items = products.filter(function (product) {
          return productGroup(product) === group.key;
        });
        if (!items.length) return "";
        return (
          '<h2 class="product-group-title">' +
          group.title +
          "</h2>" +
          items.map(productCard).join("")
        );
      })
      .join("");
  }

  function gql(query) {
    return fetch("https://" + SHOPIFY_DOMAIN + "/api/2024-01/graphql.json", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Shopify-Storefront-Access-Token": SHOPIFY_TOKEN,
      },
      body: JSON.stringify({ query: query }),
    }).then(function (res) {
      return res.json();
    });
  }

  var productRoot = document.querySelector("[data-shopify-products]");
  if (productRoot) {
    gql(
      "{ products(first: 20) { edges { node { id title handle availableForSale priceRange { minVariantPrice { amount } maxVariantPrice { amount } } images(first: 1) { edges { node { url altText } } } } } } }"
    )
      .then(function (result) {
        if (!result.data) return;
        var products = result.data.products.edges.map(function (edge) {
          return {
            title: edge.node.title,
            price: edge.node.priceRange.minVariantPrice.amount,
            priceMax: edge.node.priceRange.maxVariantPrice.amount,
            available: !!edge.node.availableForSale,
            img:
              (edge.node.images.edges[0] && edge.node.images.edges[0].node.url) ||
              "/images/f3sTY2J.jpeg",
            url: "https://" + SHOPIFY_DOMAIN + "/products/" + edge.node.handle,
          };
        });
        var filter = productRoot.getAttribute("data-filter") || "";
        if (filter) {
          products = products.filter(function (product) {
            return filter.split("|").some(function (key) {
              return product.title.indexOf(key) !== -1;
            });
          });
        }
        products.sort(function (a, b) {
          var rank = groupRank(a) - groupRank(b);
          if (rank !== 0) return rank;
          if (a.available !== b.available) return a.available ? -1 : 1;
          return 0;
        });
        if (products.length) {
          var grouped = productRoot.hasAttribute("data-group");
          productRoot.innerHTML = grouped
            ? renderGrouped(products)
            : products.map(productCard).join("");
        }
      })
      .catch(function () {});
  }

  var newsRoot = document.querySelector("[data-shopify-news]");
  if (newsRoot) {
    gql(
      "{ articles(first: 20) { edges { node { id title handle publishedAt contentHtml blog { handle title } } } } }"
    )
      .then(function (result) {
        if (!result.data) return;
        var articles = result.data.articles.edges.map(function (edge) {
          var text = edge.node.contentHtml.replace(/<[^>]*>?/gm, "");
          return {
            title: edge.node.title,
            date: new Date(edge.node.publishedAt).toLocaleDateString("zh-TW"),
            excerpt: text.substring(0, 100) + "...",
            url:
              "https://" +
              SHOPIFY_DOMAIN +
              "/blogs/" +
              edge.node.blog.handle +
              "/" +
              edge.node.handle,
            category: edge.node.blog.title,
            rawDate: edge.node.publishedAt,
          };
        });
        articles.sort(function (a, b) {
          return new Date(b.rawDate) - new Date(a.rawDate);
        });
        if (!articles.length) {
          newsRoot.innerHTML = '<p class="center muted">目前尚無最新消息</p>';
          return;
        }
        newsRoot.innerHTML = articles
          .map(function (article) {
            return (
              '<article class="card"><p class="muted">' +
              article.date +
              " · " +
              article.category +
              "</p>" +
              "<h2>" +
              article.title +
              "</h2><p>" +
              article.excerpt +
              "</p>" +
              '<p><a href="' +
              article.url +
              '" target="_blank" rel="noopener noreferrer">閱讀完整貼文</a></p></article>'
            );
          })
          .join("");
      })
      .catch(function () {
        newsRoot.innerHTML =
          '<p class="center muted">最新消息暫時無法載入，請稍後再試或前往商城查看。</p>';
      });
  }
})();
