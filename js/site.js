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

  function hidePrice(title) {
    return title.indexOf("傳奇") !== -1 || title.indexOf("雅柏") !== -1;
  }

  function productCard(p) {
    var priceHtml = hidePrice(p.title)
      ? '<p class="muted">請至旗艦店試吹購買</p>'
      : '<p class="price">NT$ ' + Number(p.price).toLocaleString("zh-TW") + "</p>";
    return (
      '<article class="product-card">' +
      '<img src="' + p.img + '" alt="' + p.title.replace(/"/g, "") + ' - TK SAXOPHONE" loading="lazy" width="600" height="600">' +
      '<div class="body"><h3>' + p.title + "</h3>" +
      priceHtml +
      '<a class="btn-dark" href="' + p.url + '" target="_blank" rel="noopener noreferrer">立即購買</a>' +
      "</div></article>"
    );
  }

  function gql(query) {
    return fetch("https://" + SHOPIFY_DOMAIN + "/api/2024-01/graphql.json", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Shopify-Storefront-Access-Token": SHOPIFY_TOKEN,
      },
      body: JSON.stringify({ query: query }),
    }).then(function (res) { return res.json(); });
  }

  var productRoot = document.querySelector("[data-shopify-products]");
  if (productRoot) {
    gql("{ products(first: 20) { edges { node { id title handle priceRange { minVariantPrice { amount } } images(first: 1) { edges { node { url altText } } } } } } }")
      .then(function (result) {
        if (!result.data) return;
        var products = result.data.products.edges.map(function (edge) {
          return {
            title: edge.node.title,
            price: edge.node.priceRange.minVariantPrice.amount,
            img: (edge.node.images.edges[0] && edge.node.images.edges[0].node.url) || "/images/f3sTY2J.jpeg",
            url: "https://" + SHOPIFY_DOMAIN + "/products/" + edge.node.handle,
          };
        });
        var filter = productRoot.getAttribute("data-filter") || "";
        if (filter) {
          products = products.filter(function (p) {
            return filter.split("|").some(function (key) { return p.title.indexOf(key) !== -1; });
          });
        }
        if (products.length) {
          productRoot.innerHTML = products.map(productCard).join("");
        }
      })
      .catch(function () {});
  }

  var newsRoot = document.querySelector("[data-shopify-news]");
  if (newsRoot) {
    gql("{ articles(first: 20) { edges { node { id title handle publishedAt contentHtml blog { handle title } } } } }")
      .then(function (result) {
        if (!result.data) return;
        var articles = result.data.articles.edges.map(function (edge) {
          var text = edge.node.contentHtml.replace(/<[^>]*>?/gm, "");
          return {
            title: edge.node.title,
            date: new Date(edge.node.publishedAt).toLocaleDateString("zh-TW"),
            excerpt: text.substring(0, 100) + "...",
            url: "https://" + SHOPIFY_DOMAIN + "/blogs/" + edge.node.blog.handle + "/" + edge.node.handle,
            category: edge.node.blog.title,
            rawDate: edge.node.publishedAt,
          };
        });
        articles.sort(function (a, b) { return new Date(b.rawDate) - new Date(a.rawDate); });
        if (!articles.length) {
          newsRoot.innerHTML = '<p class="center muted">目前尚無最新消息</p>';
          return;
        }
        newsRoot.innerHTML = articles.map(function (article) {
          return (
            '<article class="card"><p class="muted">' + article.date + " · " + article.category + "</p>" +
            "<h2>" + article.title + "</h2><p>" + article.excerpt + "</p>" +
            '<p><a href="' + article.url + '" target="_blank" rel="noopener noreferrer">閱讀完整貼文</a></p></article>'
          );
        }).join("");
      })
      .catch(function () {
        newsRoot.innerHTML = '<p class="center muted">最新消息暫時無法載入，請稍後再試或前往商城查看。</p>';
      });
  }
})();
