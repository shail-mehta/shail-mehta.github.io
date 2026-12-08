(() => {
  const header = document.querySelector("[data-header]");
  const toggle = document.querySelector("[data-nav-toggle]");
  const nav = document.querySelector("[data-nav]");
  const themeToggle = document.querySelector("[data-theme-toggle]");
  const year = document.querySelector("[data-year]");
  const loadMoreBtn = document.querySelector("[data-load-more]");
  const loadMoreWrap = document.querySelector("[data-load-more-wrap]");
  const projectItems = [...document.querySelectorAll("[data-project-item]")];
  const countEl = document.querySelector("[data-count]");
  const INITIAL_PROJECTS = 6;

  if (year) year.textContent = String(new Date().getFullYear());

  const getTheme = () =>
    document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark";

  const setTheme = (theme) => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("theme", theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", theme === "light" ? "#f4f7fb" : "#0a0c10");
    if (themeToggle) {
      themeToggle.setAttribute(
        "aria-label",
        theme === "light" ? "Switch to dark mode" : "Switch to light mode"
      );
    }
  };

  if (themeToggle) {
    setTheme(getTheme());
    themeToggle.addEventListener("click", () => {
      setTheme(getTheme() === "light" ? "dark" : "light");
    });
  }

  const onScroll = () => {
    if (!header) return;
    header.classList.toggle("is-scrolled", window.scrollY > 12);
  };
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  if (toggle && nav) {
    toggle.addEventListener("click", () => {
      const open = toggle.getAttribute("aria-expanded") === "true";
      toggle.setAttribute("aria-expanded", String(!open));
      nav.classList.toggle("is-open", !open);
    });
    nav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        toggle.setAttribute("aria-expanded", "false");
        nav.classList.remove("is-open");
      });
    });
  }

  // Active section in menu while scrolling
  if (nav) {
    const navLinks = [...nav.querySelectorAll('a[href^="#"]')];
    const sections = navLinks
      .map((link) => {
        const id = link.getAttribute("href")?.slice(1);
        const el = id ? document.getElementById(id) : null;
        return el ? { id, el, link } : null;
      })
      .filter(Boolean);

    const setActive = (id) => {
      navLinks.forEach((link) => {
        const match = link.getAttribute("href") === `#${id}`;
        link.classList.toggle("is-active", match);
        if (match) link.setAttribute("aria-current", "page");
        else link.removeAttribute("aria-current");
      });
    };

    const activateFromScroll = () => {
      const headerOffset = header?.offsetHeight || 74;
      const probe = window.scrollY + headerOffset + 24;
      let current = sections[0]?.id || "";

      for (const item of sections) {
        if (item.el.offsetTop <= probe) current = item.id;
      }

      // Near page bottom → last section (Contact)
      if (
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 48
      ) {
        current = sections[sections.length - 1]?.id || current;
      }

      // Top of page / hero → no nav item active
      if (window.scrollY < 80) {
        navLinks.forEach((link) => {
          link.classList.remove("is-active");
          link.removeAttribute("aria-current");
        });
        return;
      }

      if (current) setActive(current);
    };

    activateFromScroll();
    window.addEventListener("scroll", activateFromScroll, { passive: true });
    window.addEventListener("resize", activateFromScroll);
  }

  const reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          io.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" }
    );
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add("is-visible"));
  }

  const setLoadMoreVisibility = (visible) => {
    if (loadMoreBtn) {
      loadMoreBtn.hidden = !visible;
      loadMoreBtn.style.display = visible ? "" : "none";
    }
    if (loadMoreWrap) {
      loadMoreWrap.hidden = !visible;
      loadMoreWrap.style.display = visible ? "" : "none";
    }
  };

  setLoadMoreVisibility(false);

  if (projectItems.length > INITIAL_PROJECTS && loadMoreBtn) {
    projectItems.forEach((item, i) => {
      const show = i < INITIAL_PROJECTS;
      item.hidden = !show;
      item.classList.toggle("is-hidden", !show);
    });
    setLoadMoreVisibility(true);

    loadMoreBtn.addEventListener("click", () => {
      projectItems.forEach((item) => {
        item.hidden = false;
        item.classList.remove("is-hidden");
        item.classList.add("is-visible");
      });
      setLoadMoreVisibility(false);
    });
  } else {
    projectItems.forEach((item) => {
      item.hidden = false;
      item.classList.remove("is-hidden");
    });
    setLoadMoreVisibility(false);
  }

  if (countEl) {
    const target = Number(countEl.getAttribute("data-count") || "9");
    const animate = () => {
      const start = performance.now();
      const duration = 1100;
      const tick = (now) => {
        const p = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - p, 3);
        countEl.textContent = String(Math.round(target * eased));
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };

    if ("IntersectionObserver" in window) {
      const cio = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            animate();
            cio.disconnect();
          });
        },
        { threshold: 0.4 }
      );
      cio.observe(countEl);
    } else {
      animate();
    }
  }

  const formatInstalls = (n) => {
    const value = Number(n) || 0;
    if (value >= 1000000) return `${Math.floor(value / 1000000)}M+`;
    if (value >= 1000) return `${Math.floor(value / 1000)}k+`;
    if (value >= 100) return `${Math.floor(value / 10) * 10}+`;
    if (value > 0) return `${value}+`;
    return "0+";
  };

  const fetchActiveInstalls = async (type, slug) => {
    const base =
      type === "theme"
        ? "https://api.wordpress.org/themes/info/1.2/?action=theme_information"
        : "https://api.wordpress.org/plugins/info/1.2/?action=plugin_information";
    const endpoint = `${base}&request[slug]=${encodeURIComponent(slug)}&request[fields][sections]=false&request[fields][description]=false&request[fields][active_installs]=1`;

    const res = await fetch(endpoint);
    if (!res.ok) throw new Error(`WP.org ${type} lookup failed`);
    const data = await res.json();
    return data && typeof data.active_installs !== "undefined"
      ? data.active_installs
      : null;
  };

  document.querySelectorAll("[data-active-installs]").forEach(async (el) => {
    const raw = el.getAttribute("data-active-installs") || "";
    const [type, slug] = raw.split(":");
    if (!type || !slug) return;

    try {
      const installs = await fetchActiveInstalls(type, slug);
      if (installs === null) throw new Error("missing installs");
      el.textContent = formatInstalls(installs);
    } catch {
      const fallbacks = {
        "plugin:sm-easy-duplicator": "100+",
        "plugin:comments-tinymce": "80+",
        "plugin:gift-pack-for-woocommerce": "200+",
        "theme:bloggerwp": "50+",
      };
      el.textContent = fallbacks[raw] || "—";
    }
  });

  document.querySelectorAll(".medal").forEach((medal) => {
    const name = medal.querySelector(".mn")?.textContent?.trim() || "";
    const year = medal.querySelector(".myear")?.textContent?.trim() || "";
    const tip = year ? `${name} · ${year}` : name;
    if (!tip) return;
    medal.setAttribute("data-tip", tip);
    medal.setAttribute("tabindex", "0");
    medal.setAttribute("aria-label", tip);
  });

  const skillBars = document.querySelectorAll("[data-skill-bar]");
  if (skillBars.length) {
    const animateBars = () => {
      skillBars.forEach((bar, i) => {
        window.setTimeout(() => bar.classList.add("is-animated"), i * 70);
      });
    };

    if ("IntersectionObserver" in window) {
      const sio = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            animateBars();
            sio.disconnect();
          });
        },
        { threshold: 0.25 }
      );
      const graph = document.querySelector(".skills-graph");
      if (graph) sio.observe(graph);
      else animateBars();
    } else {
      animateBars();
    }
  }

  // Live contribution feeds: GitHub merges + Core Trac props
  const liveGrid = document.querySelector("[data-contrib-live]");
  const mergedPanel = document.querySelector("[data-wp-merged-month]");
  const propsPanel = document.querySelector("[data-wp-trac-props]");

  const escapeHtml = (str) =>
    String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  const formatShortDate = (iso) => {
    if (!iso) return "";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  };

  const syncLiveGrid = () => {
    if (!liveGrid) return;
    const visible = [...liveGrid.querySelectorAll(".contrib-live-panel")].filter(
      (el) => !el.hidden
    ).length;
    liveGrid.classList.toggle("has-both", visible === 2);
    liveGrid.hidden = visible === 0;
  };

  const setPanelHidden = (panel, hidden) => {
    if (!panel) return;
    panel.hidden = hidden;
    if (hidden) panel.setAttribute("aria-hidden", "true");
    else panel.removeAttribute("aria-hidden");
    syncLiveGrid();
  };

  if (liveGrid) liveGrid.hidden = true;

  // Current-month merged WordPress org PRs
  if (mergedPanel) {
    const countEl = mergedPanel.querySelector("[data-merged-count]");
    const labelEl = mergedPanel.querySelector("[data-merged-label]");
    const listEl = mergedPanel.querySelector("[data-merged-list]");
    const linkEl = mergedPanel.querySelector("[data-merged-link]");
    const GH_USER = "shail-mehta";
    const LATEST = 5;

    const monthStart = () => {
      const now = new Date();
      const y = now.getUTCFullYear();
      const m = String(now.getUTCMonth() + 1).padStart(2, "0");
      return `${y}-${m}-01`;
    };

    const monthName = () =>
      new Date().toLocaleString("en-US", { month: "long", year: "numeric" });

    const query = (since) =>
      `author:${GH_USER} org:WordPress is:pr is:merged merged:>=${since}`;

    const searchUrl = (since) =>
      `https://api.github.com/search/issues?q=${encodeURIComponent(
        query(since)
      )}&sort=updated&order=desc&per_page=${LATEST}`;

    const githubUiUrl = (since) =>
      `https://github.com/pulls?q=${encodeURIComponent(query(since))}`;

    const capitalize = (name) =>
      name ? name.charAt(0).toUpperCase() + name.slice(1) : name;

    const repoName = (item) => {
      const fromUrl = (item.repository_url || "").split("/").pop();
      if (fromUrl) return capitalize(fromUrl);
      try {
        return capitalize(
          new URL(item.html_url).pathname.split("/")[2] || "WordPress"
        );
      } catch {
        return "WordPress";
      }
    };

    const renderMerges = (data, since) => {
      const total = data.total_count || 0;
      const items = Array.isArray(data.items) ? data.items.slice(0, LATEST) : [];

      if (!total || !items.length) {
        setPanelHidden(mergedPanel, true);
        return;
      }

      setPanelHidden(mergedPanel, false);
      if (countEl) countEl.textContent = String(total);
      if (labelEl) {
        labelEl.textContent = `Showing latest ${Math.min(
          LATEST,
          total
        )} of ${total} merged PRs in ${monthName()}.`;
      }
      if (linkEl) {
        linkEl.href = githubUiUrl(since);
        linkEl.textContent = "View all on GitHub →";
      }

      listEl.innerHTML = items
        .map((item, index) => {
          const mergedAt =
            item.pull_request?.merged_at || item.closed_at || item.updated_at;
          const title = escapeHtml(item.title || `PR #${item.number}`);
          const repo = escapeHtml(repoName(item));
          const num = escapeHtml(`#${item.number}`);
          const when = mergedAt ? escapeHtml(formatShortDate(mergedAt)) : "";
          const href = escapeHtml(item.html_url || "#");
          return `<li>
            <span class="pr-index">${String(index + 1).padStart(2, "0")}</span>
            <div class="pr-body">
              <span class="pr-repo">${repo}</span>
              <a href="${href}" target="_blank" rel="noopener noreferrer">${title}</a>
            </div>
            <span class="pr-meta">${num}${when ? ` · ${when}` : ""}</span>
          </li>`;
        })
        .join("");

      mergedPanel.classList.add("is-loaded");
    };

    (async () => {
      const since = monthStart();
      setPanelHidden(mergedPanel, true);
      try {
        const res = await fetch(searchUrl(since), {
          headers: { Accept: "application/vnd.github+json" },
        });
        if (!res.ok) throw new Error(`GitHub ${res.status}`);
        const data = await res.json();
        if (!data || !Array.isArray(data.items)) throw new Error("bad payload");
        renderMerges(data, since);
      } catch {
        setPanelHidden(mergedPanel, true);
      }
    })();
  }

  // Latest Core Trac props via wordpress-develop commit search (Trac mirror)
  if (propsPanel) {
    const countEl = propsPanel.querySelector("[data-props-count]");
    const labelEl = propsPanel.querySelector("[data-props-label]");
    const listEl = propsPanel.querySelector("[data-props-list]");
    const linkEl = propsPanel.querySelector("[data-props-link]");
    const WP_USER = "shailu25";
    const LATEST = 5;
    // Calibrated against Trac Changesets search (646) vs GitHub mirror (594).
    // Live total = Trac baseline + new GitHub props since calibration.
    const TRAC_BASE = Math.max(
      0,
      Number(propsPanel.getAttribute("data-props-total") || "646") || 646
    );
    const GITHUB_BASE = Math.max(
      0,
      Number(propsPanel.getAttribute("data-props-github-base") || "594") || 594
    );
    const TRAC_SEARCH = `https://core.trac.wordpress.org/search?q=${encodeURIComponent(
      WP_USER
    )}`;

    const propsSearchUrl = () =>
      `https://api.github.com/search/commits?q=${encodeURIComponent(
        `repo:WordPress/wordpress-develop props ${WP_USER}`
      )}&sort=committer-date&order=desc&per_page=${LATEST}`;

    const livePropsTotal = (githubCount) => {
      const gh = Math.max(0, Number(githubCount) || 0);
      const gained = Math.max(0, gh - GITHUB_BASE);
      return Math.max(TRAC_BASE, TRAC_BASE + gained, gh);
    };

    const extractChangeset = (message) => {
      const match = String(message || "").match(
        /git-svn-id:\s+\S+@(\d+)\s+/i
      );
      return match ? match[1] : "";
    };

    const extractTicket = (message) => {
      const match = String(message || "").match(
        /(?:Fixes|See|Closes)\s+#(\d+)/i
      );
      return match ? match[1] : "";
    };

    const renderProps = (data) => {
      const items = Array.isArray(data.items) ? data.items.slice(0, LATEST) : [];

      if (!items.length) {
        setPanelHidden(propsPanel, true);
        return;
      }

      const total = livePropsTotal(data.total_count);

      setPanelHidden(propsPanel, false);
      if (countEl) countEl.textContent = String(total);
      if (labelEl) {
        labelEl.textContent = `Showing latest ${Math.min(
          LATEST,
          items.length
        )} of ${total} Core props.`;
      }
      if (linkEl) {
        linkEl.href = TRAC_SEARCH;
        linkEl.textContent = "View all on Core Trac →";
      }

      listEl.innerHTML = items
        .map((item, index) => {
          const message = item.commit?.message || "";
          const title = escapeHtml(
            message.split("\n")[0] || `Commit ${String(item.sha || "").slice(0, 7)}`
          );
          const changeset = extractChangeset(message);
          const ticket = extractTicket(message);
          const when = escapeHtml(
            formatShortDate(item.commit?.committer?.date || item.commit?.author?.date)
          );
          const href = escapeHtml(
            changeset
              ? `https://core.trac.wordpress.org/changeset/${changeset}`
              : item.html_url || TRAC_SEARCH
          );
          const repoLabel = changeset
            ? `Changeset ${changeset}`
            : ticket
              ? `Ticket #${ticket}`
              : "Core";
          const metaBits = [];
          if (changeset) metaBits.push(`[${changeset}]`);
          else if (ticket) metaBits.push(`#${ticket}`);
          if (when) metaBits.push(when);

          return `<li>
            <span class="pr-index">${String(index + 1).padStart(2, "0")}</span>
            <div class="pr-body">
              <span class="pr-repo">${escapeHtml(repoLabel)}</span>
              <a href="${href}" target="_blank" rel="noopener noreferrer">${title}</a>
            </div>
            <span class="pr-meta">${escapeHtml(metaBits.join(" · "))}</span>
          </li>`;
        })
        .join("");

      propsPanel.classList.add("is-loaded");
    };

    (async () => {
      setPanelHidden(propsPanel, true);
      try {
        const res = await fetch(propsSearchUrl(), {
          headers: {
            Accept: "application/vnd.github+json",
            "X-GitHub-Api-Version": "2022-11-28",
          },
        });
        if (!res.ok) throw new Error(`GitHub ${res.status}`);
        const data = await res.json();
        if (!data || !Array.isArray(data.items)) throw new Error("bad payload");
        renderProps(data);
      } catch {
        setPanelHidden(propsPanel, true);
      }
    })();
  }
})();
