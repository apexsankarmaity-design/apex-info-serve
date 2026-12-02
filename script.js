// ===== Clients logo slider (infinite loop + autoplay) =====
document.addEventListener("DOMContentLoaded", () => {
  const track = document.querySelector(".clients__track");
  if (!track) return;

  const prevBtn = document.querySelector(".clients__arrow--prev");
  const nextBtn = document.querySelector(".clients__arrow--next");
  const slider  = document.querySelector(".clients__slider");
  const originals = [...track.children];
  const total = originals.length;
  const AUTOPLAY_MS = 3000;

  // Clone logos at both ends so the loop never shows a gap
  originals.forEach(item => track.appendChild(item.cloneNode(true)));
  [...originals].reverse().forEach(item => track.prepend(item.cloneNode(true)));

  let index = total;          // start on the first real logo
  let busy = false;

  const itemWidth = () => track.children[0].getBoundingClientRect().width;

  const moveTo = (animate = true) => {
    track.style.transition = animate ? "transform .6s ease" : "none";
    track.style.transform = `translateX(${-index * itemWidth()}px)`;
  };

  const go = (step) => {
    if (busy) return;
    busy = true;
    index += step;
    moveTo(true);
  };

  // After sliding into a clone, jump back to the matching real logo
  track.addEventListener("transitionend", () => {
    if (index >= total * 2) index -= total;
    if (index < total) index += total;
    moveTo(false);
    busy = false;
  });

  nextBtn.addEventListener("click", () => { go(1); restart(); });
  prevBtn.addEventListener("click", () => { go(-1); restart(); });

  // Autoplay, paused while hovering
  let timer;
  const start = () => { timer = setInterval(() => go(1), AUTOPLAY_MS); };
  const stop = () => clearInterval(timer);
  const restart = () => { stop(); start(); };

  slider.addEventListener("mouseenter", stop);
  slider.addEventListener("mouseleave", start);
  window.addEventListener("resize", () => moveTo(false));

  moveTo(false);
  start();
});

// ===== Services 3D ring carousel =====
document.addEventListener("DOMContentLoaded", () => {
  const stage = document.querySelector(".ring-stage");
  if (!stage) return;

  const ring     = stage.querySelector(".ring");
  const section  = stage.closest(".services");
  const countEl  = section.querySelector(".ring-nav__count");
  const titleEl  = section.querySelector(".ring-caption__title");
  const prevBtn  = section.querySelector(".ring-nav__btn--prev");
  const nextBtn  = section.querySelector(".ring-nav__btn--next");

  const originals = [...ring.children];
  const realCount = originals.length;            // 6 services
  const MIN_CARDS = 12;                          // cards needed for a full ring
  const AUTOPLAY_MS = 3500;
  const GAP = 24;                                // space between cards (px)

  // Duplicate cards so the ring looks full
  const copies = Math.max(1, Math.ceil(MIN_CARDS / realCount));
  for (let c = 1; c < copies; c++) {
    originals.forEach(card => {
      const clone = card.cloneNode(true);
      clone.setAttribute("aria-hidden", "true");
      clone.querySelectorAll("a").forEach(a => a.tabIndex = -1);
      ring.appendChild(clone);
    });
  }
  const cards = [...ring.children];
  const total = cards.length;
  const step  = 360 / total;

  cards.forEach((card, i) => {
    card.style.setProperty("--rot", `${i * step}deg`);
    card.dataset.index = i;
  });

  // Ring radius based on the current card width
  const setRadius = () => {
    const w = cards[0].offsetWidth;
    const radius = (w / 2 + GAP / 2) / Math.tan(Math.PI / total);
    ring.style.setProperty("--radius", `${radius}px`);
  };

  let current = 0;          // can grow past total; we use modulo for display
  const mod = (n, m) => ((n % m) + m) % m;
  const pad = n => String(n).padStart(2, "0");

  const render = (angle = -current * step) => {
    ring.style.setProperty("--angle", `${angle}deg`);
  };

  const update = () => {
    render();
    const active = mod(current, total);
    cards.forEach((card, i) => {
      const dist = Math.min(mod(i - active, total), mod(active - i, total));
      card.classList.toggle("is-active", dist === 0);
      card.classList.toggle("is-near", dist === 1);
      card.classList.toggle("is-hidden", dist > total / 4);   // cards facing away
    });
    const real = active % realCount;
    countEl.innerHTML = `<b>${pad(real + 1)}</b> / ${pad(realCount)}`;
    titleEl.textContent = originals[real].dataset.title;
  };

  const go = (delta) => { current += delta; update(); };

  prevBtn.addEventListener("click", () => { go(-1); restart(); });
  nextBtn.addEventListener("click", () => { go(1); restart(); });

  stage.addEventListener("keydown", e => {
    if (e.key === "ArrowLeft")  { go(-1); restart(); }
    if (e.key === "ArrowRight") { go(1);  restart(); }
  });

  // Click a side card to bring it to the front
  let dragged = false;
  ring.addEventListener("click", e => {
    const card = e.target.closest(".svc-card");
    if (!card) return;
    if (dragged) { e.preventDefault(); return; }
    const active = mod(current, total);
    const i = +card.dataset.index;
    if (i !== active) {
      e.preventDefault();
      let delta = mod(i - active, total);
      if (delta > total / 2) delta -= total;   // shortest way round
      go(delta);
      restart();
    }
  });

  // Drag / swipe to spin
  let startX = 0, startAngle = 0, pointerDown = false;
  stage.addEventListener("pointerdown", e => {
    if (e.button !== 0) return;
    pointerDown = true;
    dragged = false;
    startX = e.clientX;
    startAngle = -current * step;
    stop();
  });
  window.addEventListener("pointermove", e => {
    if (!pointerDown) return;
    const dx = e.clientX - startX;
    if (Math.abs(dx) > 5 && !dragged) {
      dragged = true;
      ring.classList.add("no-anim");
      stage.classList.add("is-dragging");
    }
    if (dragged) render(startAngle + dx * 0.18);
  });
  window.addEventListener("pointerup", e => {
    if (!pointerDown) return;
    pointerDown = false;
    ring.classList.remove("no-anim");
    stage.classList.remove("is-dragging");
    if (dragged) {
      const angle = startAngle + (e.clientX - startX) * 0.18;
      current = Math.round(-angle / step);
      update();
      setTimeout(() => (dragged = false), 0);
    }
    start();
  });

  // Autoplay (pauses on hover / focus)
  let timer;
  const start = () => { stop(); timer = setInterval(() => go(1), AUTOPLAY_MS); };
  const stop  = () => clearInterval(timer);
  const restart = start;
  stage.addEventListener("mouseenter", stop);
  stage.addEventListener("mouseleave", () => { if (!pointerDown) start(); });
  stage.addEventListener("focusin", stop);
  stage.addEventListener("focusout", start);

  window.addEventListener("resize", setRadius);

  setRadius();
  update();
  start();
});

// ===== Projects carousel (centre item larger, rotates anticlockwise) =====
document.addEventListener("DOMContentLoaded", () => {
  const stage = document.querySelector(".proj-stage");
  if (!stage) return;

  const section = stage.closest(".projects");
  const items   = [...stage.querySelectorAll(".proj")];
  const dotsBox = section.querySelector(".proj-dots");
  const prevBtn = section.querySelector(".proj-carousel__arrow--prev");
  const nextBtn = section.querySelector(".proj-carousel__arrow--next");
  const total   = items.length;

  const AUTOPLAY_MS = 3500;
  // Anticlockwise: projects travel left → right, the left one comes to the centre.
  // Change to +1 for clockwise (right → left).
  const AUTO_DIRECTION = -1;

  let active = Math.floor(total / 2);   // start with the middle project in the centre
  const mod = (n, m) => ((n % m) + m) % m;

  // Build the dots
  const dots = items.map((_, i) => {
    const b = document.createElement("button");
    b.setAttribute("aria-label", `Show project ${i + 1}`);
    b.addEventListener("click", () => { active = i; layout(); restart(); });
    dotsBox.appendChild(b);
    return b;
  });

  const sideShift = () => (window.innerWidth <= 576 ? 62 : window.innerWidth <= 991 ? 68 : 100);

  const layout = () => {
    const shift = sideShift();
    items.forEach((item, i) => {
      // offset: 0 = centre, -1 = left, +1 = right, others hidden behind
      let off = mod(i - active, total);
      if (off > total / 2) off -= total;

      const s = item.style;
      item.classList.toggle("is-active", off === 0);
      if (off === 0) {
        s.setProperty("--x", "0%");       s.setProperty("--scale", 1.15);
        s.setProperty("--y", "0px");      s.setProperty("--op", 1);  s.setProperty("--z", 3);
      } else if (Math.abs(off) === 1) {
        s.setProperty("--x", `${off * shift}%`); s.setProperty("--scale", 0.82);
        s.setProperty("--y", "0px");      s.setProperty("--op", 1);  s.setProperty("--z", 2);
      } else {
        s.setProperty("--x", `${Math.sign(off) * shift * 1.6}%`); s.setProperty("--scale", 0.6);
        s.setProperty("--y", "0px");      s.setProperty("--op", 0);  s.setProperty("--z", 1);
      }
    });
    dots.forEach((d, i) => d.classList.toggle("is-active", i === active));
  };

  const go = (step) => { active = mod(active + step, total); layout(); };

  prevBtn.addEventListener("click", () => { go(-1); restart(); });
  nextBtn.addEventListener("click", () => { go(1);  restart(); });

  // Click a side project to bring it to the centre
  items.forEach((item, i) => {
    item.addEventListener("click", e => {
      if (i !== active) { e.preventDefault(); active = i; layout(); restart(); }
    });
  });

  // Swipe on touch screens
  let touchX = null;
  stage.addEventListener("touchstart", e => { touchX = e.touches[0].clientX; }, { passive: true });
  stage.addEventListener("touchend", e => {
    if (touchX === null) return;
    const dx = e.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 40) { go(dx > 0 ? -1 : 1); restart(); }
    touchX = null;
  });

  // Autoplay (pauses on hover)
  let timer;
  const start = () => { stop(); timer = setInterval(() => go(AUTO_DIRECTION), AUTOPLAY_MS); };
  const stop  = () => clearInterval(timer);
  const restart = start;
  section.querySelector(".proj-carousel").addEventListener("mouseenter", stop);
  section.querySelector(".proj-carousel").addEventListener("mouseleave", start);
  window.addEventListener("resize", layout);

  layout();
  start();
});

// ===== Testimonials slider (centre card lifted, loops, autoplay) =====
document.addEventListener("DOMContentLoaded", () => {
  const stage = document.querySelector(".testi-stage");
  if (!stage) return;

  const section = stage.closest(".testi");
  const cards   = [...stage.querySelectorAll(".testi-card")];
  const dotsBox = section.querySelector(".testi-dots");
  const prevBtn = section.querySelector(".testi-slider__arrow--prev");
  const nextBtn = section.querySelector(".testi-slider__arrow--next");
  const total   = cards.length;
  const AUTOPLAY_MS = 4000;

  let active = Math.min(1, total - 1);     // start with the 2nd card in the centre
  const mod = (n, m) => ((n % m) + m) % m;

  const dots = cards.map((_, i) => {
    const b = document.createElement("button");
    b.setAttribute("aria-label", `Show testimonial ${i + 1}`);
    b.addEventListener("click", () => { active = i; layout(); restart(); });
    dotsBox.appendChild(b);
    return b;
  });

  // How far the side cards sit from the centre (in % of card width)
  const sideShift = () => (window.innerWidth <= 576 ? 115 : window.innerWidth <= 991 ? 92 : 104);

  const layout = () => {
    const shift = sideShift();
    cards.forEach((card, i) => {
      let off = mod(i - active, total);
      if (off > total / 2) off -= total;     // -1 left, 0 centre, +1 right

      const s = card.style;
      card.classList.toggle("is-active", off === 0);
      if (off === 0) {
        s.setProperty("--x", "0%");  s.setProperty("--y", "-14px");
        s.setProperty("--scale", 1.05); s.setProperty("--op", 1); s.setProperty("--z", 3);
      } else if (Math.abs(off) === 1) {
        s.setProperty("--x", `${off * shift}%`); s.setProperty("--y", "0px");
        s.setProperty("--scale", 0.95); s.setProperty("--op", 1); s.setProperty("--z", 2);
      } else {
        s.setProperty("--x", `${Math.sign(off) * shift * 1.8}%`); s.setProperty("--y", "0px");
        s.setProperty("--scale", 0.85); s.setProperty("--op", 0); s.setProperty("--z", 1);
      }
    });
    dots.forEach((d, i) => d.classList.toggle("is-active", i === active));
  };

  const go = (step) => { active = mod(active + step, total); layout(); };

  prevBtn.addEventListener("click", () => { go(-1); restart(); });
  nextBtn.addEventListener("click", () => { go(1);  restart(); });

  // Click a side card to bring it to the centre
  cards.forEach((card, i) => card.addEventListener("click", () => {
    if (i !== active) { active = i; layout(); restart(); }
  }));

  // Swipe on touch screens
  let touchX = null;
  stage.addEventListener("touchstart", e => { touchX = e.touches[0].clientX; }, { passive: true });
  stage.addEventListener("touchend", e => {
    if (touchX === null) return;
    const dx = e.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 40) { go(dx > 0 ? -1 : 1); restart(); }
    touchX = null;
  });

  // Autoplay (pauses on hover)
  let timer;
  const start = () => { stop(); timer = setInterval(() => go(1), AUTOPLAY_MS); };
  const stop  = () => clearInterval(timer);
  const restart = start;
  const slider = section.querySelector(".testi-slider");
  slider.addEventListener("mouseenter", stop);
  slider.addEventListener("mouseleave", start);
  window.addEventListener("resize", layout);

  layout();
  start();
});


// ===== Our Design Services slider (centre card larger, loops, autoplay) =====
document.addEventListener("DOMContentLoaded", () => {
  const stage = document.querySelector(".ds-stage");
  if (!stage) return;

  const section = stage.closest(".ds");
  const cards   = [...stage.querySelectorAll(".ds-card")];
  const dotsBox = section.querySelector(".ds-dots");
  const prevBtn = section.querySelector(".ds-slider__arrow--prev");
  const nextBtn = section.querySelector(".ds-slider__arrow--next");
  const total   = cards.length;
  const AUTOPLAY_MS = 3500;

  let active = Math.min(1, total - 1);   // start with the 2nd card in the centre
  const mod = (n, m) => ((n % m) + m) % m;

  // Dots
  const dots = cards.map((_, i) => {
    const b = document.createElement("button");
    b.setAttribute("aria-label", `Show service ${i + 1}`);
    b.addEventListener("click", () => { active = i; layout(); restart(); });
    dotsBox.appendChild(b);
    return b;
  });

  // Distance of side cards from the centre (% of card width)
  const sideShift = () => (window.innerWidth <= 640 ? 120 : window.innerWidth <= 991 ? 100 : 108);

  const layout = () => {
    const shift = sideShift();
    cards.forEach((card, i) => {
      let off = mod(i - active, total);
      if (off > total / 2) off -= total;            // -1 left, 0 centre, +1 right
      const s = card.style;
      card.classList.toggle("is-active", off === 0);
      if (off === 0) {
        s.setProperty("--x", "0%");  s.setProperty("--scale", 1.12);
        s.setProperty("--op", 1);    s.setProperty("--z", 3);
      } else if (Math.abs(off) === 1) {
        s.setProperty("--x", `${off * shift}%`); s.setProperty("--scale", 0.95);
        s.setProperty("--op", 1);    s.setProperty("--z", 2);
      } else {
        s.setProperty("--x", `${Math.sign(off) * shift * 1.8}%`); s.setProperty("--scale", 0.8);
        s.setProperty("--op", 0);    s.setProperty("--z", 1);
      }
    });
    dots.forEach((d, i) => d.classList.toggle("is-active", i === active));
  };

  const go = (step) => { active = mod(active + step, total); layout(); };

  prevBtn.addEventListener("click", () => { go(-1); restart(); });
  nextBtn.addEventListener("click", () => { go(1);  restart(); });

  // Click a side card to bring it to the centre (its button only works when centred)
  cards.forEach((card, i) => card.addEventListener("click", e => {
    if (i !== active) { e.preventDefault(); active = i; layout(); restart(); }
  }));

  // Swipe on touch screens
  let touchX = null;
  stage.addEventListener("touchstart", e => { touchX = e.touches[0].clientX; }, { passive: true });
  stage.addEventListener("touchend", e => {
    if (touchX === null) return;
    const dx = e.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 40) { go(dx > 0 ? -1 : 1); restart(); }
    touchX = null;
  });

  // Autoplay, paused on hover
  let timer;
  const stop  = () => clearInterval(timer);
  const start = () => { stop(); timer = setInterval(() => go(1), AUTOPLAY_MS); };
  const restart = start;
  const slider = section.querySelector(".ds-slider");
  slider.addEventListener("mouseenter", stop);
  slider.addEventListener("mouseleave", start);
  window.addEventListener("resize", layout);

  layout();
  start();
});
