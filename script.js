/* =============================================
   Green Earth - Môi Trường Xanh
   Pure JS (no framework)
   ============================================= */

(() => {
  "use strict";

  // ---------- Helpers ----------
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const formatVn = (n) => {
    const value = Number(n);
    return new Intl.NumberFormat("vi-VN").format(Number.isFinite(value) ? value : 0);
  };

  const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

  function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  function animateNumber({
    from,
    to,
    duration = 900,
    onUpdate,
    onDone,
    format,
  }) {
    const start = performance.now();
    const delta = to - from;

    const step = (now) => {
      const t = clamp((now - start) / duration, 0, 1);
      const val = from + delta * easeOutCubic(t);
      onUpdate(val);
      if (t < 1) requestAnimationFrame(step);
      else {
        onUpdate(to);
        if (onDone) onDone(to);
      }
    };

    requestAnimationFrame(step);
  }

  function setProgress(elBar, elVal, percent, { labelText } = {}) {
    const p = clamp(percent, 0, 100);
    if (elBar) elBar.style.width = `${p}%`;
    if (elVal) {
      elVal.textContent = labelText ? labelText(p) : `${Math.round(p)}%`;
    }
    return p;
  }

  // ---------- Mobile menu + Sticky header ----------
  const navToggle = $("[data-menu-button]");
  const navLinks = $("[data-menu]");
  const menuOverlay = $("[data-menu-overlay]");

  const closeMenu = () => {
    if (navLinks) navLinks.classList.remove("open");
    if (menuOverlay) menuOverlay.classList.add("hidden");
    if (navToggle) navToggle.setAttribute("aria-expanded", "false");
  };

  const openMenu = () => {
    if (navLinks) navLinks.classList.add("open");
    if (menuOverlay) menuOverlay.classList.remove("hidden");
    if (navToggle) navToggle.setAttribute("aria-expanded", "true");
  };

  if (navToggle && navLinks && menuOverlay) {
    navToggle.addEventListener("click", () => {
      const expanded = navToggle.getAttribute("aria-expanded") === "true";
      if (expanded) closeMenu();
      else openMenu();
    });

    menuOverlay.addEventListener("click", closeMenu);

    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeMenu();
    });

    // Close after clicking a link
    $$("[data-navlink]", navLinks).forEach((a) => {
      a.addEventListener("click", () => closeMenu());
    });
  }

  // ---------- Smooth scrolling (offset for sticky nav) ----------
  const navHeight = () => ($(".site-header")?.getBoundingClientRect().height ?? 70);

  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[href^='#']");
    if (!a) return;

    const href = a.getAttribute("href");
    if (!href || href.length < 2) return;
    const id = href.slice(1);

    const target = document.getElementById(id);
    if (!target) return;

    // If it's a button-like link, still scroll
    e.preventDefault();

    const top = window.scrollY + target.getBoundingClientRect().top - navHeight() - 8;
    window.scrollTo({ top, behavior: "smooth" });
  });

  // ---------- Reveal on scroll ----------
  const revealEls = $$(".reveal");
  if (revealEls.length) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15 }
    );

    revealEls.forEach((el) => io.observe(el));
  }

  // ---------- Button ripple effect ----------
  function createRipple(e) {
    const btn = e.currentTarget;
    const ripple = document.createElement("span");
    const rect = btn.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height);

    ripple.className = "ripple";
    ripple.style.width = ripple.style.height = `${size}px`;
    ripple.style.left = `${e.clientX - rect.left - size / 2}px`;
    ripple.style.top = `${e.clientY - rect.top - size / 2}px`;

    btn.appendChild(ripple);
    ripple.addEventListener("animationend", () => ripple.remove());
  }

  document.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-ripple]");
    if (!btn) return;
    createRipple(e);
  });

  // ---------- CO2 Calculator ----------
  const co2Form = $("#co2Form");
  const kmEl = $("#km");
  const hoursEl = $("#hours");
  const bagsEl = $("#bags");

  const co2ResultNum = $("#co2ResultNum");
  const co2ResultLevel = $("#co2ResultLevel");
  const co2ProgressBar = $("#co2ProgressBar");
  const co2ProgressVal = $("#co2ProgressVal");
  const co2Reset = $("#co2Reset");

  const co2Errors = $$(".error[data-error-for]");

  const showFieldError = (fieldName, message) => {
    const err = $(`.error[data-error-for='${fieldName}']`);
    if (!err) return;
    err.textContent = message;
  };

  const clearFieldErrors = () => {
    co2Errors.forEach((e) => (e.textContent = ""));
  };

  const evaluateCO2Level = (kg) => {
    // Thresholds (heuristic): can adjust for UI feel
    if (kg < 200) return { label: "Thấp", color: "var(--green)" };
    if (kg < 500) return { label: "Trung bình", color: "#f59e0b" };
    return { label: "Cao", color: "#ef4444" };
  };

  function calcCO2Monthly({ km, hours, bags }) {
    // Spec formula:
    // Xe: km × 0.21
    // Điện: giờ × 0.5
    // Túi nilon: số lượng × 0.05
    // The task says "mỗi tháng" => multiply by ~30 days/month and ~4 weeks for plastic.

    const xeMonthly = km * 0.21 * 30;
    const dienMonthly = hours * 0.5 * 30;
    const tuiMonthly = bags * 0.05 * 4;
    const total = xeMonthly + dienMonthly + tuiMonthly;
    return total;
  }

  if (co2Form) {
    const handleCo2Submit = async (e) => {
      e.preventDefault();
      clearFieldErrors();

      const km = Number(kmEl?.value ?? 0);
      const hours = Number(hoursEl?.value ?? 0);
      const bags = Number(bagsEl?.value ?? 0);

      let ok = true;

      const validateNonNegative = (val) => Number.isFinite(val) && val >= 0;

      if (!validateNonNegative(km)) {
        showFieldError("km", "Vui lòng nhập số km không âm.");
        ok = false;
      }
      if (!validateNonNegative(hours)) {
        showFieldError("hours", "Vui lòng nhập giờ dùng điện không âm.");
        ok = false;
      }
      if (!validateNonNegative(bags)) {
        showFieldError("bags", "Vui lòng nhập số túi không âm.");
        ok = false;
      }

      if (!ok) return;

      const kg = calcCO2Monthly({ km, hours, bags });
      const level = evaluateCO2Level(kg);

      // Progress mapping to 0..100
      const percent = clamp(((kg - 50) / (650 - 50)) * 100, 0, 100);

      // Animate number
      const from = Number(co2ResultNum?.textContent ?? 0);
      animateNumber({
        from,
        to: kg,
        duration: 900,
        onUpdate: (v) => {
          if (co2ResultNum) co2ResultNum.textContent = v.toFixed(1).replace(/\.0$/, "");
        },
      });

      // Update level badge + styles
      if (co2ResultLevel) {
        co2ResultLevel.textContent = level.label;
        co2ResultLevel.style.background = `${level.color}20`;
        co2ResultLevel.style.borderColor = `${level.color}55`;
        co2ResultLevel.style.color = level.color;
      }

      setProgress(co2ProgressBar, co2ProgressVal, percent);

      const ariaNow = Math.round(percent);
      const prog = co2ProgressBar?.parentElement;
      if (prog) {
        prog.setAttribute("aria-valuenow", String(ariaNow));
      }

      // Persist CO2 calculation to DB (best-effort)
      try {
        await postJson(`${API_BASE}/co2.php`, {
          km,
          hours,
          bags,
          kgTotal: kg,
        });
      } catch {
        // ignore UI errors
      }
    };

    co2Form.addEventListener("submit", handleCo2Submit);

    co2Reset?.addEventListener("click", () => {
      co2Form.reset();
      clearFieldErrors();
      if (co2ResultNum) co2ResultNum.textContent = "0";
      if (co2ResultLevel) {
        co2ResultLevel.textContent = "—";
        co2ResultLevel.style.background = "transparent";
        co2ResultLevel.style.borderColor = "rgba(255,255,255,0.18)";
        co2ResultLevel.style.color = "rgba(11,18,32,0.75)";
      }
      setProgress(co2ProgressBar, co2ProgressVal, 0);
    });
  }


  // ---------- Donate (state + progress + counter + animation) ----------
  const donateForm = $("#donateForm");
  const donateAmountEl = $("#donateAmount");
  const donateToast = $("#donateToast");

  const donateTotalEl = $("#donateTotal");
  const donateTargetEl = $("#donateTarget");
  const donateProgressBar = $("#donateProgressBar");
  const donateProgressVal = $("#donateProgressVal");

  const mini = {
    tree: $("#miniTree"),
    sea: $("#miniSea"),
    recycle: $("#miniRecycle"),
    animal: $("#miniAnimal"),
  };

  const STORAGE_KEY = "greenEarth.donate";

  const readState = () => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  };

  const writeState = (state) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  };

  const ensureInitialState = () => {
    const target = Number(donateTargetEl?.textContent ?? 20000000);
    const initial = {
      total: 0,
      target,
      purposeCounts: { tree: 0, sea: 0, recycle: 0, animal: 0 },
      participants: 0,
      lastDonateKgReduced: 0,
    };

    const st = readState();
    if (!st) return initial;

    return {
      ...initial,
      ...st,
      purposeCounts: { ...initial.purposeCounts, ...(st.purposeCounts || {}) },
    };
  };

  const state = ensureInitialState();

  const updateDonateUI = (st, { animate = false } = {}) => {
    const target = Number(st.target ?? 20000000);
    const total = Number(st.total ?? 0);

    if (donateTargetEl) donateTargetEl.textContent = String(target);

    const percent = target > 0 ? clamp((total / target) * 100, 0, 100) : 0;

    if (!animate) {
      if (donateTotalEl) donateTotalEl.textContent = formatVn(total);
      setProgress(donateProgressBar, donateProgressVal, percent);
    } else {
      const fromTotal = Number(String(donateTotalEl?.textContent ?? "0").replace(/\D/g, "")) || 0;
      animateNumber({
        from: fromTotal,
        to: total,
        duration: 900,
        onUpdate: (v) => {
          if (donateTotalEl) donateTotalEl.textContent = formatVn(Math.round(v));
        },
      });

      setProgress(donateProgressBar, donateProgressVal, percent);
    }

    // mini cards
    Object.keys(mini).forEach((key) => {
      const el = mini[key];
      if (!el) return;
      const val = Number(st.purposeCounts?.[key] ?? 0);
      el.textContent = String(val);
    });
  };

  const showDonateToast = (msg) => {
    if (!donateToast) return;
    donateToast.textContent = msg;
    donateToast.style.background = "rgba(34,197,94,0.18)";
    donateToast.style.border = "1px solid rgba(34,197,94,0.35)";
    donateToast.style.padding = "10px 12px";
    donateToast.style.borderRadius = "16px";

    // auto clear
    setTimeout(() => {
      if (donateToast) {
        donateToast.textContent = "";
        donateToast.style.background = "transparent";
        donateToast.style.border = "none";
        donateToast.style.padding = "0";
      }
    }, 2600);
  };

  const refreshFromDB = async () => {
    try {
      const resp = await postJson(`${API_BASE}/dashboard.php`, {});
      if (!resp?.ok) return;

      const donate = resp.donate;
      const dashFromDb = resp.dashboard;

      // Update donate UI from server totals
      const target = Number(resp.targetVnd ?? donateTargetEl?.textContent ?? 20000000);
      const totalVnd = Number(donate?.totalVnd ?? 0);

      const next = {
        ...state,
        target,
        total: totalVnd,
        purposeCounts: {
          tree: Number(donate?.purposeCounts?.tree ?? 0),
          sea: Number(donate?.purposeCounts?.sea ?? 0),
          recycle: Number(donate?.purposeCounts?.recycle ?? 0),
          animal: Number(donate?.purposeCounts?.animal ?? 0),
        },
      };

      // write state + render
      state.total = next.total;
      state.target = next.target;
      state.purposeCounts = next.purposeCounts;
      writeState(state);
      updateDonateUI(state, { animate: false });

      // Update dashboard UI from server
      if (dashFromDb) {
        dashState.trees = Number(dashFromDb.dashTrees ?? dashState.trees);
        dashState.co2ReducedKg = Number(dashFromDb.dashCo2ReducedKg ?? dashState.co2ReducedKg);
        dashState.participants = Number(dashFromDb.dashParticipants ?? dashState.participants);
        dashState.donationsVnd = Number(dashFromDb.dashDonationsVnd ?? dashState.donationsVnd);
        writeDash(dashState);
        setDashUIImmediate();
      }
    } catch {
      // ignore
    }
  };

  if (donateForm) {
    // initialize
    updateDonateUI(state);
    // first load from DB (best-effort)
    refreshFromDB();

    donateForm.addEventListener("submit", async (e) => {
      e.preventDefault();

      const amount = Number(donateAmountEl?.value ?? 0);
      if (!Number.isFinite(amount) || amount < 0) {
        showDonateToast("Vui lòng nhập số tiền không âm.");
        return;
      }

      const purpose = (donateForm.querySelector("input[name='purpose']:checked")?.value || "tree");

      try {
        await postJson(`${API_BASE}/donate.php`, { amount, purpose });

        showDonateToast("Cảm ơn bạn đã đóng góp! Mỗi hành động xanh đều tạo khác biệt.");

        // refresh all totals from DB
        await refreshFromDB();
      } catch (err) {
        showDonateToast(err?.message || "Gửi quyên góp thất bại. Vui lòng thử lại.");
      }

      // reset amount input
      donateForm.reset();
      const moneyInput = $("#donateAmount");
      if (moneyInput) moneyInput.value = "";
    });
  }


  // ---------- Environment Dashboard counters ----------
  const dash = {
    dashTrees: $("#dashTrees"),
    dashCo2Reduced: $("#dashCo2Reduced"),
    dashParticipants: $("#dashParticipants"),
    dashDonations: $("#dashDonations"),
  };

  const DASH_KEY = "greenEarth.dashboard";

  const readDash = () => {
    try {
      const raw = localStorage.getItem(DASH_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  };

  const writeDash = (v) => {
    localStorage.setItem(DASH_KEY, JSON.stringify(v));
  };

  const dashState = readDash() || {
    trees: 320,
    co2ReducedKg: 150,
    participants: 120,
    donationsVnd: 0,
  };


  const setDashUIImmediate = () => {
    if (dash.dashTrees) dash.dashTrees.textContent = String(Math.round(dashState.trees));
    if (dash.dashCo2Reduced) dash.dashCo2Reduced.textContent = String(Math.round(dashState.co2ReducedKg));
    if (dash.dashParticipants) dash.dashParticipants.textContent = String(Math.round(dashState.participants));
    if (dash.dashDonations) dash.dashDonations.textContent = formatVn(Math.round(dashState.donationsVnd));
  };

  // initial animate once on load using reveal
  setDashUIImmediate();

  let dashAnimated = false;
  const dashSection = $("#dashboard");
  const animateDashCountersOnce = () => {
    if (dashAnimated) return;
    dashAnimated = true;

    const animTarget = [
      { el: dash.dashTrees, to: dashState.trees, duration: 900, round: true },
      { el: dash.dashCo2Reduced, to: dashState.co2ReducedKg, duration: 900, round: true },
      { el: dash.dashParticipants, to: dashState.participants, duration: 900, round: true },
      { el: dash.dashDonations, to: dashState.donationsVnd, duration: 900, format: formatVn },
    ];

    animTarget.forEach((t) => {
      if (!t.el) return;
      const from = Number(t.el.textContent.toString().replace(/\D/g, "")) || 0;
      animateNumber({
        from,
        to: t.to,
        duration: t.duration,
        onUpdate: (v) => {
          if (!t.el) return;
          if (t.format) t.el.textContent = t.format(Math.round(v));
          else t.el.textContent = t.round ? String(Math.round(v)) : String(v);
        },
      });
    });
  };

  if (dashSection) {
    const ioDash = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            animateDashCountersOnce();
            ioDash.disconnect();
          }
        });
      },
      { threshold: 0.2 }
    );
    ioDash.observe(dashSection);
  }

  function updateDashboardCounters({ treesDelta, participantsDelta, donationsDelta, co2ReducedDeltaKg }) {
    const prev = { ...dashState };

    dashState.trees = prev.trees + (treesDelta || 0);
    dashState.participants = prev.participants + (participantsDelta || 0);
    dashState.donationsVnd = prev.donationsVnd + (donationsDelta || 0);
    dashState.co2ReducedKg = prev.co2ReducedKg + (co2ReducedDeltaKg || 0);

    writeDash(dashState);

    // Animate to new values quickly
    const anim = [
      { el: dash.dashTrees, from: prev.trees, to: dashState.trees, format: (v) => String(Math.round(v)) },
      { el: dash.dashCo2Reduced, from: prev.co2ReducedKg, to: dashState.co2ReducedKg, format: (v) => String(Math.round(v)) },
      { el: dash.dashParticipants, from: prev.participants, to: dashState.participants, format: (v) => String(Math.round(v)) },
      { el: dash.dashDonations, from: prev.donationsVnd, to: dashState.donationsVnd, format: (v) => formatVn(Math.round(v)) },
    ];

    anim.forEach((t) => {
      if (!t.el) return;
      animateNumber({
        from: t.from,
        to: t.to,
        duration: 800,
        onUpdate: (v) => {
          if (t.el) t.el.textContent = t.format(v);
        },
      });
    });
  }

  // ---------- News modal ----------
  const modalBackdrop = $("#newsModalBackdrop");
  const modal = $("#newsModal");
  const modalTitle = $("#newsModalTitle");
  const modalBody = $("#newsModalBody");
  const modalClose = $("#newsModalClose");
  const modalOk = $("#newsModalOk");

  const NEWS_CONTENT = {
    climate: {
      title: "Biến đổi khí hậu",
      icon: "fa-solid fa-wind",
      body:
        "Biến đổi khí hậu gây ra các hiện tượng thời tiết cực đoan. Giảm phát thải CO₂ đến từ năng lượng sạch, di chuyển bền vững và thay đổi lối sống mỗi ngày.",
    },
    plastic: {
      title: "Ô nhiễm nhựa",
      icon: "fa-solid fa-bottle-droplet",
      body:
        "Ô nhiễm nhựa làm suy giảm hệ sinh thái và ảnh hưởng đến sinh vật biển. Hãy ưu tiên đồ dùng tái sử dụng, phân loại rác và hạn chế túi nilon.",
    },
    energy: {
      title: "Năng lượng tái tạo",
      icon: "fa-solid fa-solar-panel",
      body:
        "Năng lượng tái tạo giúp giảm lượng khí thải và tạo nền tảng cho tương lai bền vững. Tiết kiệm năng lượng cũng là cách giảm phát thải nhanh nhất.",
    },
    forest: {
      title: "Trồng rừng",
      icon: "fa-solid fa-seedling",
      body:
        "Trồng rừng góp phần hấp thụ CO₂, bảo vệ đất và phục hồi hệ sinh thái. Trồng đúng loài phù hợp điều kiện địa phương giúp hiệu quả cao hơn.",
    },
  };

  function openNews(key) {
    if (!modal || !modalBackdrop) return;
    const data = NEWS_CONTENT[key];
    if (!data) return;

    if (modalBackdrop) modalBackdrop.hidden = false;
    if (modal) modal.hidden = false;
    if (modalTitle) modalTitle.textContent = data.title;

    if (modalBody) {
      modalBody.innerHTML = `
        <div class="news-modal-hero">
          <div style="display:flex;gap:12px;align-items:center;margin-bottom:10px;">
            <span style="width:46px;height:46px;border-radius:18px;display:inline-flex;align-items:center;justify-content:center;background:rgba(34,197,94,0.12);border:1px solid rgba(34,197,94,0.22);">
              <i class="${data.icon}"></i>
            </span>
            <div>
              <div style="font-weight:950;font-size:18px;letter-spacing:-0.02em;">${data.title}</div>
              <div style="color:rgba(11,18,32,0.65);font-weight:700;font-size:13px;">Green Earth cập nhật</div>
            </div>
          </div>
          <p style="margin:0;color:rgba(11,18,32,0.78);line-height:1.8;">${data.body}</p>
        </div>
      `;
    }

    // focus trap minimal
    modal.focus?.();
  }

  function closeNews() {
    if (modalBackdrop) modalBackdrop.hidden = true;
    if (modal) modal.hidden = true;
  }

  $$("[data-news-open]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-news-open");
      openNews(key);
    });
  });

  modalClose?.addEventListener("click", closeNews);
  modalOk?.addEventListener("click", closeNews);
  modalBackdrop?.addEventListener("click", closeNews);

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeNews();
  });

  // ---------- Contact form validation + success ----------
  const contactForm = $("#contactForm");
  const contactSuccess = $("#contactSuccess");

  const nameEl = $("#fullName");
  const emailEl = $("#email");
  const messageEl = $("#message");

  const contactErrors = {
    name: $(`.error[data-error-for='name']`),
    email: $(`.error[data-error-for='email']`),
    message: $(`.error[data-error-for='message']`),
  };

  const setContactErr = (k, msg) => {
    const el = contactErrors[k];
    if (el) el.textContent = msg;
  };

  const clearContactErr = () => {
    Object.values(contactErrors).forEach((el) => {
      if (el) el.textContent = "";
    });
  };

  const isValidEmail = (email) => {
    // simple regex - good for UI validation
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim());
  };

  const API_BASE = "./api";

  const postJson = async (url, payload) => {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload ?? {}),
    });

    const data = await res.json().catch(() => null);
    if (!res.ok) {
      const msg = data?.error || `Request failed (${res.status})`;
      throw new Error(msg);
    }
    return data;
  };

  if (contactForm) {
    contactForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      clearContactErr();

      const fullName = String(nameEl?.value ?? "").trim();
      const email = String(emailEl?.value ?? "").trim();
      const message = String(messageEl?.value ?? "").trim();

      let ok = true;
      if (!fullName || fullName.length < 2) {
        setContactErr("name", "Vui lòng nhập họ tên.");
        ok = false;
      }
      if (!email || !isValidEmail(email)) {
        setContactErr("email", "Email không hợp lệ.");
        ok = false;
      }
      if (!message || message.length < 10) {
        setContactErr("message", "Vui lòng nhập nội dung (tối thiểu 10 ký tự)." );
        ok = false;
      }

      if (!ok) return;

      try {
        await postJson(`${API_BASE}/contact.php`, { fullName, email, message });

        if (contactSuccess) {
          contactSuccess.hidden = false;
          contactSuccess.style.opacity = "0";
          contactSuccess.style.transform = "translateY(10px)";
          contactSuccess.style.transition = "opacity 500ms var(--ease), transform 500ms var(--ease)";

          setTimeout(() => {
            if (!contactSuccess) return;
            contactSuccess.style.opacity = "1";
            contactSuccess.style.transform = "translateY(0)";
          }, 30);
        }

        contactForm.reset();
      } catch (err) {
        setContactErr("message", err?.message || "Gửi thất bại. Vui lòng thử lại.");
        if (contactSuccess) contactSuccess.hidden = true;
      }
    });
  }



  // ---------- Footer year ----------
  const yearEl = $("#year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());
})();

