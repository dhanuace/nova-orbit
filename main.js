/* ==========================================================================
   NOVA ORBIT — Animations, Interactions, Theme, Validation & Easter Eggs
   ========================================================================== */

(function () {
  "use strict";

  const prefersReducedMotion =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Copyright Year
  const yearEl = document.getElementById("copyright-year");
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  // --------------------------------------------------------------------------
  // 1. Preloader with Progress Counter
  // --------------------------------------------------------------------------
  const preloader = document.getElementById("preloader");
  const counterEl = document.getElementById("preloader-counter");
  const barFillEl = document.getElementById("preloader-bar-fill");

  function finishPreloader() {
    if (!preloader) return;
    if (counterEl) counterEl.textContent = "100%";
    if (barFillEl) barFillEl.style.width = "100%";
    window.setTimeout(function () {
      preloader.classList.add("is-done");
    }, 180);
  }

  if (preloader && !prefersReducedMotion) {
    let progress = 0;
    const interval = window.setInterval(function () {
      progress += Math.floor(Math.random() * 14) + 7;
      if (progress >= 100) {
        progress = 100;
        window.clearInterval(interval);
        finishPreloader();
      }
      if (counterEl) counterEl.textContent = String(progress).padStart(2, "0") + "%";
      if (barFillEl) barFillEl.style.width = progress + "%";
    }, 55);

    window.addEventListener("load", function () {
      window.clearInterval(interval);
      finishPreloader();
    });
  } else {
    finishPreloader();
  }

  // --------------------------------------------------------------------------
  // 2. Dark / Light Theme Toggle (Saved in localStorage)
  // --------------------------------------------------------------------------
  const THEME_KEY = "nova_orbit_theme";
  const themeToggle = document.getElementById("theme-toggle");
  const themeIcon = document.getElementById("theme-icon");

  function applyTheme(theme) {
    const chosen = theme === "light" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", chosen);
    try {
      window.localStorage.setItem(THEME_KEY, chosen);
    } catch (e) {
      // Ignore storage errors in restricted contexts
    }
    if (themeIcon) {
      themeIcon.className = chosen === "light" ? "bi bi-moon-stars-fill" : "bi bi-sun-fill";
    }
  }

  let savedTheme = "dark";
  try {
    savedTheme = window.localStorage.getItem(THEME_KEY) || "dark";
  } catch (e) {
    savedTheme = "dark";
  }
  applyTheme(savedTheme);

  if (themeToggle) {
    themeToggle.addEventListener("click", function () {
      const current = document.documentElement.getAttribute("data-theme");
      applyTheme(current === "dark" ? "light" : "dark");
    });
  }

  // --------------------------------------------------------------------------
  // 3. Lenis Smooth Scrolling + GSAP ScrollTrigger Sync
  // --------------------------------------------------------------------------
const hasGsap = typeof window.gsap !== "undefined";
  const hasScrollTrigger = hasGsap && typeof window.ScrollTrigger !== "undefined";

  if (hasScrollTrigger) {
    window.gsap.registerPlugin(window.ScrollTrigger);
  }

  // Smooth anchor scrolling (only when clicking nav/CTA links)
  document.querySelectorAll('a[href^="#"]').forEach(function (anchor) {
    anchor.addEventListener("click", function (e) {
      const href = anchor.getAttribute("href");
      if (!href || href === "#") return;
      const targetEl = document.querySelector(href);
      if (!targetEl) return;

      e.preventDefault();

      // Close mobile navbar collapse if open
      const navCollapseEl = document.getElementById("novaNavMenu");
      if (navCollapseEl && navCollapseEl.classList.contains("show") && typeof window.bootstrap !== "undefined") {
        const bsCollapse = window.bootstrap.Collapse.getInstance(navCollapseEl);
        if (bsCollapse) bsCollapse.hide();
      }

      const topPos = targetEl.getBoundingClientRect().top + window.scrollY - 72;
      window.scrollTo({
        top: topPos,
        behavior: prefersReducedMotion ? "auto" : "smooth"
      });
    });
  });

  // Back to Top
  const backToTopBtn = document.getElementById("back-to-top");
  if (backToTopBtn) {
    backToTopBtn.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: prefersReducedMotion ? "auto" : "smooth" });
    });
  }

  // --------------------------------------------------------------------------
  // 4. Sticky Navbar & Top Scroll Progress Bar
  // --------------------------------------------------------------------------
  const navbar = document.getElementById("main-navbar");
  const progressBar = document.getElementById("scroll-progress");

  function updateScrollChrome() {
    const scrollY = window.scrollY || window.pageYOffset || 0;
    const docHeight = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const pct = Math.min(100, Math.max(0, (scrollY / docHeight) * 100));

    if (navbar) {
      navbar.classList.toggle("is-scrolled", scrollY > 40);
    }
    if (progressBar) {
      progressBar.style.width = pct.toFixed(2) + "%";
    }
  }

  window.addEventListener("scroll", updateScrollChrome, { passive: true });
  updateScrollChrome();

  // --------------------------------------------------------------------------
  // 5. Split-Text Hero & Scroll-Triggered Reveals
  // --------------------------------------------------------------------------
  const headlineEl = document.getElementById("hero-headline");
  if (headlineEl && !prefersReducedMotion) {
    const originalText = headlineEl.textContent.trim();
    headlineEl.textContent = "";
    const words = originalText.split(" ");
    words.forEach(function (word, wIdx) {
      const wordSpan = document.createElement("span");
      wordSpan.style.display = "inline-block";
      wordSpan.style.whiteSpace = "nowrap";
      for (let i = 0; i < word.length; i++) {
        const ch = document.createElement("span");
        ch.className = "split-char";
        ch.textContent = word[i];
        wordSpan.appendChild(ch);
      }
      headlineEl.appendChild(wordSpan);
      if (wIdx < words.length - 1) {
        headlineEl.appendChild(document.createTextNode(" "));
      }
    });
  }

  if (hasGsap && !prefersReducedMotion) {
    const heroTl = window.gsap.timeline({ delay: 0.25 });
    heroTl.from(".gs-hero-stagger", {
      y: 26,
      opacity: 0,
      duration: 0.75,
      stagger: 0.1,
      ease: "power3.out",
      clearProps: "transform"
    });

    if (headlineEl && headlineEl.querySelectorAll(".split-char").length > 0) {
      window.gsap.from("#hero-headline .split-char", {
        y: 22,
        opacity: 0,
        duration: 0.55,
        stagger: 0.018,
        delay: 0.35,
        ease: "power2.out",
        clearProps: "transform"
      });
    }

    if (hasScrollTrigger) {
      // Section Reveals
      window.gsap.utils.toArray(".gs-reveal").forEach(function (el) {
        window.gsap.from(el, {
          y: 34,
          opacity: 0,
          duration: 0.75,
          ease: "power2.out",
          clearProps: "transform",
          scrollTrigger: {
            trigger: el,
            start: "top 86%",
            once: true
          }
        });
      });

      // Staggered Cards
      window.gsap.utils.toArray(".gs-stagger-card").forEach(function (card, idx) {
        window.gsap.from(card, {
          y: 30,
          scale: 0.97,
          opacity: 0,
          duration: 0.65,
          delay: (idx % 3) * 0.08,
          ease: "power2.out",
          clearProps: "transform",
          scrollTrigger: {
            trigger: card,
            start: "top 88%",
            once: true
          }
        });
      });

      // Scroll-Linked Timeline Rail & Steps
      const railFill = document.getElementById("timeline-rail-fill");
      const timelineWrap = document.querySelector(".timeline-wrapper");
      if (railFill && timelineWrap) {
        window.gsap.to(railFill, {
          height: "100%",
          ease: "none",
          scrollTrigger: {
            trigger: timelineWrap,
            start: "top 72%",
            end: "bottom 75%",
            scrub: true
          }
        });
      }

      window.gsap.utils.toArray(".gs-timeline-item").forEach(function (item) {
        window.gsap.from(item, {
          x: -24,
          opacity: 0,
          duration: 0.65,
          ease: "power2.out",
          clearProps: "transform",
          scrollTrigger: {
            trigger: item,
            start: "top 85%",
            once: true
          }
        });
      });

      // Parallax Layers
      window.gsap.utils.toArray("[data-parallax]").forEach(function (layer) {
        const speed = parseFloat(layer.getAttribute("data-parallax")) || 0.1;
        window.gsap.to(layer, {
          y: function () {
            return window.innerHeight * speed;
          },
          ease: "none",
          scrollTrigger: {
            trigger: layer.parentElement || layer,
            start: "top bottom",
            end: "bottom top",
            scrub: true
          }
        });
      });
    }
  }

  // --------------------------------------------------------------------------
  // 6. Animated Number Counters
  // --------------------------------------------------------------------------
  const statEls = document.querySelectorAll(".stat-number");

  function animateCounter(el) {
    if (el.dataset.animated === "true") return;
    el.dataset.animated = "true";

    const target = parseFloat(el.getAttribute("data-target") || "0");
    const decimals = parseInt(el.getAttribute("data-decimals") || "0", 10);
    const prefix = el.getAttribute("data-prefix") || "";
    const suffix = el.getAttribute("data-suffix") || "";

    if (prefersReducedMotion) {
      el.textContent = prefix + target.toLocaleString(undefined, {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals
      }) + suffix;
      return;
    }

    const duration = 1600;
    const startTime = performance.now();

    function step(now) {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const current = target * eased;

      el.textContent = prefix + current.toLocaleString(undefined, {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals
      }) + suffix;

      if (t < 1) {
        window.requestAnimationFrame(step);
      }
    }

    window.requestAnimationFrame(step);
  }

  if ("IntersectionObserver" in window && statEls.length > 0) {
    const statObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            animateCounter(entry.target);
            statObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.35 }
    );
    statEls.forEach(function (el) {
      statObserver.observe(el);
    });
  } else {
    statEls.forEach(animateCounter);
  }

  // --------------------------------------------------------------------------
  // 7. 3D Card Tilt & Magnetic Button + Ripple Effects
  // --------------------------------------------------------------------------
  const isTouchDevice = window.matchMedia && window.matchMedia("(pointer: coarse)").matches;

  if (!prefersReducedMotion && !isTouchDevice) {
    document.querySelectorAll(".tilt-card").forEach(function (card) {
      card.addEventListener("mousemove", function (e) {
        const rect = card.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width - 0.5;
        const y = (e.clientY - rect.top) / rect.height - 0.5;
        const rotX = (-y * 10).toFixed(2);
        const rotY = (x * 12).toFixed(2);
        card.style.transform = `perspective(900px) rotateX(${rotX}deg) rotateY(${rotY}deg) translateY(-4px)`;
      });

      card.addEventListener("mouseleave", function () {
        card.style.transform = "perspective(900px) rotateX(0deg) rotateY(0deg) translateY(0px)";
      });
    });

    document.querySelectorAll(".magnetic-btn").forEach(function (btn) {
      btn.addEventListener("mousemove", function (e) {
        const rect = btn.getBoundingClientRect();
        const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.22;
        const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.22;
        btn.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
      });

      btn.addEventListener("mouseleave", function () {
        btn.style.transform = "translate(0px, 0px)";
      });
    });
  }

  // Ripple on click
  document.querySelectorAll(".btn").forEach(function (btn) {
    btn.addEventListener("click", function (e) {
      if (prefersReducedMotion) return;
      const rect = btn.getBoundingClientRect();
      const wave = document.createElement("span");
      wave.className = "ripple-wave";
      const size = Math.max(rect.width, rect.height);
      wave.style.width = size + "px";
      wave.style.height = size + "px";
      wave.style.left = (e.clientX - rect.left - size / 2) + "px";
      wave.style.top = (e.clientY - rect.top - size / 2) + "px";
      btn.appendChild(wave);
      window.setTimeout(function () {
        wave.remove();
      }, 650);
    });
  });

  // --------------------------------------------------------------------------
  // 8. Destinations Scroller Controls & Flip Cards
  // --------------------------------------------------------------------------
  const destTrack = document.getElementById("destinations-track");
  const destPrev = document.getElementById("dest-prev");
  const destNext = document.getElementById("dest-next");

  if (destPrev && destTrack) {
    destPrev.addEventListener("click", function () {
      destTrack.scrollBy({ left: -370, behavior: prefersReducedMotion ? "auto" : "smooth" });
    });
  }

  if (destNext && destTrack) {
    destNext.addEventListener("click", function () {
      destTrack.scrollBy({ left: 370, behavior: prefersReducedMotion ? "auto" : "smooth" });
    });
  }

  document.querySelectorAll(".flip-card").forEach(function (card) {
    function toggleFlip() {
      card.classList.toggle("is-flipped");
    }

    card.addEventListener("click", function (e) {
      if (e.target && e.target.closest("a")) return;
      toggleFlip();
    });

    card.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") {
        if (e.target && e.target.closest("a")) return;
        e.preventDefault();
        toggleFlip();
      }
    });
  });

  // --------------------------------------------------------------------------
  // 9. Pricing Monthly / Annual Toggle
  // --------------------------------------------------------------------------
  const billingSwitch = document.getElementById("billing-switch");
  const labelMonthly = document.getElementById("label-monthly");
  const labelAnnual = document.getElementById("label-annual");
  const priceValues = document.querySelectorAll(".price-value");
  const pricePeriods = document.querySelectorAll(".price-period");

  if (billingSwitch) {
    billingSwitch.addEventListener("click", function () {
      const isAnnual = billingSwitch.getAttribute("aria-checked") === "true";
      const nextAnnual = !isAnnual;
      billingSwitch.setAttribute("aria-checked", String(nextAnnual));

      if (labelMonthly) labelMonthly.classList.toggle("active", !nextAnnual);
      if (labelAnnual) labelAnnual.classList.toggle("active", nextAnnual);

      priceValues.forEach(function (el) {
        const raw = nextAnnual ? el.getAttribute("data-annual") : el.getAttribute("data-monthly");
        const num = Number(raw || 0);
        el.textContent = num.toLocaleString("en-US");
      });

      pricePeriods.forEach(function (el) {
        el.textContent = nextAnnual
          ? (el.getAttribute("data-annual") || "/ yr")
          : (el.getAttribute("data-monthly") || "/ mo");
      });
    });
  }

  // --------------------------------------------------------------------------
  // 10. Custom Animated Cursor
  // --------------------------------------------------------------------------
  const dotEl = document.getElementById("custom-cursor-dot");
  const ringEl = document.getElementById("custom-cursor-ring");

  if (dotEl && ringEl && !isTouchDevice && !prefersReducedMotion) {
    document.body.classList.add("custom-cursor-enabled");
    let mouseX = -100;
    let mouseY = -100;
    let ringX = -100;
    let ringY = -100;

    window.addEventListener("mousemove", function (e) {
      mouseX = e.clientX;
      mouseY = e.clientY;
      dotEl.style.opacity = "1";
      ringEl.style.opacity = "1";
      dotEl.style.left = mouseX + "px";
      dotEl.style.top = mouseY + "px";
    });

    document.addEventListener("mouseleave", function () {
      dotEl.style.opacity = "0";
      ringEl.style.opacity = "0";
    });

    document.querySelectorAll("a, button, .flip-card").forEach(function (el) {
      el.addEventListener("mouseenter", function () {
        ringEl.classList.add("is-hover");
      });
      el.addEventListener("mouseleave", function () {
        ringEl.classList.remove("is-hover");
      });
    });

    function followRing() {
      ringX += (mouseX - ringX) * 0.16;
      ringY += (mouseY - ringY) * 0.16;
      ringEl.style.left = ringX + "px";
      ringEl.style.top = ringY + "px";
      window.requestAnimationFrame(followRing);
    }
    window.requestAnimationFrame(followRing);
  }

  // --------------------------------------------------------------------------
  // 11. Client-Side Form Validation & Simulated Submission
  // --------------------------------------------------------------------------
  const form = document.getElementById("nova-contact-form");
  const successBox = document.getElementById("form-success-box");
  const successMsg = document.getElementById("form-success-message");
  const resetFormBtn = document.getElementById("reset-form-btn");

  if (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      e.stopPropagation();

      if (!form.checkValidity()) {
        form.classList.add("was-validated");
        return;
      }

      const nameVal = (document.getElementById("guestName") || {}).value || "Traveler";
      const voyageVal = (document.getElementById("guestVoyage") || {}).value || "Selected Corridor";

      form.classList.add("d-none");
      if (successMsg) {
        successMsg.textContent =
          "Thank you, " + nameVal.trim() + ". Your simulated inquiry for " + voyageVal + " is ready.";
      }
      if (successBox) {
        successBox.classList.remove("d-none");
      }
    });
  }

  if (resetFormBtn && form && successBox) {
    resetFormBtn.addEventListener("click", function () {
      form.reset();
      form.classList.remove("was-validated");
      form.classList.remove("d-none");
      successBox.classList.add("d-none");
    });
  }


// --------------------------------------------------------------------------
  // Ambient Lofi Audio Toggle (Looping + Soft Volume)
  // --------------------------------------------------------------------------
  const lofiAudio = document.getElementById("lofi-audio");
  const audioToggle = document.getElementById("audio-toggle");
  const audioIcon = document.getElementById("audio-icon");

  if (lofiAudio && audioToggle) {
    lofiAudio.volume = 0.25; // Soft background level (0.0 to 1.0)

    function syncAudioUI(isPlaying) {
      audioToggle.setAttribute("aria-pressed", String(isPlaying));
      audioToggle.setAttribute(
        "aria-label",
        isPlaying ? "Mute ambient lofi audio" : "Unmute ambient lofi audio"
      );
      if (audioIcon) {
        audioIcon.className = isPlaying ? "bi bi-volume-up-fill" : "bi bi-volume-mute-fill";
      }
    }

    audioToggle.addEventListener("click", function () {
      if (lofiAudio.paused) {
        lofiAudio.play().then(function () {
          syncAudioUI(true);
        }).catch(function () {
          syncAudioUI(false);
        });
      } else {
        lofiAudio.pause();
        syncAudioUI(false);
      }
    });
  }


  // --------------------------------------------------------------------------
  // 12. Hidden Easter Eggs (Konami Code + Star-Pulse Click Effect)
  // --------------------------------------------------------------------------
  const banner = document.getElementById("easter-egg-banner");
  const bannerText = document.getElementById("easter-egg-text");
  let bannerTimer = null;

  function showBanner(msg, durationMs) {
    if (!banner || !bannerText) return;
    bannerText.textContent = msg;
    banner.classList.add("is-visible");
    if (bannerTimer) window.clearTimeout(bannerTimer);
    bannerTimer = window.setTimeout(function () {
      banner.classList.remove("is-visible");
    }, durationMs || 3600);
  }

  // Konami Code: Up, Up, Down, Down, Left, Right, Left, Right, B, A
  const konamiSeq = [
    "ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown",
    "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight",
    "b", "a"
  ];
  let konamiIdx = 0;
  let warpActive = false;

  window.addEventListener("keydown", function (e) {
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    const expected = konamiSeq[konamiIdx];
    if (key === expected) {
      konamiIdx++;
      if (konamiIdx === konamiSeq.length) {
        konamiIdx = 0;
        warpActive = !warpActive;
        document.body.classList.toggle("warp-mode", warpActive);
        if (window.NovaOrbitScene && typeof window.NovaOrbitScene.setWarpMode === "function") {
          window.NovaOrbitScene.setWarpMode(warpActive);
        }
        showBanner(
          warpActive
            ? "Konami Unlocked: Supernova Warp Drive Engaged!"
            : "Warp Drive Disengaged — Cruising at Orbital Speed.",
          3800
        );
      }
    } else {
      konamiIdx = key === "ArrowUp" ? 1 : 0;
    }
  });

  // Subtle star-pulse click effect on open background
  document.addEventListener("click", function (e) {
    if (prefersReducedMotion) return;
    if (e.target && e.target.closest("a, button, input, select, .accordion-button, .flip-card")) {
      return;
    }
    const pulse = document.createElement("span");
    pulse.style.position = "fixed";
    pulse.style.left = e.clientX + "px";
    pulse.style.top = e.clientY + "px";
    pulse.style.width = "10px";
    pulse.style.height = "10px";
    pulse.style.marginLeft = "-5px";
    pulse.style.marginTop = "-5px";
    pulse.style.borderRadius = "50%";
    pulse.style.border = "2px solid var(--accent-cyan)";
    pulse.style.pointerEvents = "none";
    pulse.style.zIndex = "9995";
    pulse.style.transition = "transform 0.55s ease-out, opacity 0.55s ease-out";
    document.body.appendChild(pulse);

    window.requestAnimationFrame(function () {
      pulse.style.transform = "scale(4.5)";
      pulse.style.opacity = "0";
    });

    window.setTimeout(function () {
      pulse.remove();
    }, 580);
  });
})();