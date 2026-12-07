/* =========================================================
   BEYOND THE LIGHT — 인터랙션 스크립트 (v2 Lite · 경량화 버전)
   1) Scrollspy   2) Scroll Reveal & Parallax
   3) HERO 3D 빛 구체 + 방사형 광선/유성 꼬리(Light Streaks) & 육각형 입자 확산
      + ZONE 01·02·03 인터랙션
   4) Gallery Filter & Lightbox   5) Floating CTA & 시연용 예매 계산기
   ========================================================= */

(function () {
  'use strict';

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const won = (n) => n.toLocaleString('ko-KR');

  /* ---------------------------------------------------------
     모바일 내비게이션 토글
  --------------------------------------------------------- */
  const mobileToggle = $('#mobileMenuToggle');
  const primaryNav = $('#primaryNav');
  if (mobileToggle && primaryNav) {
    mobileToggle.addEventListener('click', () => {
      const expanded = mobileToggle.getAttribute('aria-expanded') === 'true';
      mobileToggle.setAttribute('aria-expanded', String(!expanded));
      primaryNav.classList.toggle('is-open', !expanded);
    });
    $$('.gnb__link', primaryNav).forEach((link) => link.addEventListener('click', () => {
      mobileToggle.setAttribute('aria-expanded', 'false');
      primaryNav.classList.remove('is-open');
    }));
  }

  /* ---------------------------------------------------------
     1. Scrollspy — 현재 스크롤 위치에 맞는 상단 GNB 메뉴 하이라이트
  --------------------------------------------------------- */
  const navLinks = $$('.gnb__link');
  const spyObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const id = entry.target.id;
      navLinks.forEach((a) => {
        const on = a.dataset.target === id;
        a.classList.toggle('is-active', on);
        if (on) a.setAttribute('aria-current', 'true');
        else a.removeAttribute('aria-current');
      });
    });
  }, { rootMargin: '-45% 0px -50% 0px' });

  ['top', 'about', 'experience', 'gallery', 'film', 'ticket'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) spyObserver.observe(el);
  });

  /* ---------------------------------------------------------
     2-1. Scroll Reveal — 섹션 진입 시 부드러운 Fade-up 등장
  --------------------------------------------------------- */
  const revealObserver = new IntersectionObserver((entries, obs) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        obs.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  $$('.reveal').forEach((el) => revealObserver.observe(el));

  /* ---------------------------------------------------------
     2-2. ZONE 테마 컬러 전환 (에메랄드 → 바이올렛 → 스펙트럼)
  --------------------------------------------------------- */
  const zoneBgs = $$('.experience__bg');
  const zoneNum = $('#zoneNum');
  const zoneObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const idx = Number(entry.target.dataset.zone);
      zoneBgs.forEach((bg, i) => bg.classList.toggle('is-active', i === idx));
      if (zoneNum) zoneNum.textContent = '0' + (idx + 1);
    });
  }, { rootMargin: '-40% 0px -45% 0px' });

  const zones = $$('.zone');
  zones.forEach((z) => zoneObserver.observe(z));

  /* ---------------------------------------------------------
     2-2b. EXPERIENCE 세로 '빛의 여정선'
     - 스크롤에 따라 빛이 01 → 02 → 03 으로 흘러 내려가며, 지나간 지점의 점(●)이 켜집니다.
     - 점 위치는 각 ZONE의 큰 숫자(01·02·03) 높이에 자동으로 맞춰집니다.
  --------------------------------------------------------- */
  const journey = $('.journey');
  const journeyNodes = $$('.journey__node');
  let journeyY = [];
  function layoutJourney() {
    if (!journey) return;
    journeyY = $$('.zone').map((z) => {
      const n = $('.zone__num', z);
      return n.offsetTop + n.offsetHeight / 2;
    });
    journeyNodes.forEach((node, i) => { node.style.top = journeyY[i] + 'px'; });
    journey.style.setProperty('--y0', journeyY[0] + 'px');
    journey.style.setProperty('--len', (journeyY[journeyY.length - 1] - journeyY[0]) + 'px');
    updateJourney();
  }
  function updateJourney() {
    if (!journey || !journeyY.length) return;
    const top = journey.parentElement.getBoundingClientRect().top;
    const cur = window.innerHeight * 0.55 - top; // 화면 55% 지점이 '빛의 현재 위치'
    const y0 = journeyY[0];
    const len = journeyY[journeyY.length - 1] - y0;
    journey.style.setProperty('--p', Math.max(0, Math.min(len, cur - y0)) + 'px');
    journey.style.setProperty('--head-o', (cur > y0 - 10 && cur < y0 + len + 40) ? 1 : 0);
    journeyNodes.forEach((node, i) => node.classList.toggle('is-lit', cur >= journeyY[i]));
  }
  if (journey) {
    layoutJourney();
    window.addEventListener('load', layoutJourney);
    window.addEventListener('resize', layoutJourney);
    if ('ResizeObserver' in window) new ResizeObserver(layoutJourney).observe(journey.parentElement);
  }

  /* ---------------------------------------------------------
     2-3. Parallax + Floating CTA 표시 (rAF 최적화)
  --------------------------------------------------------- */
  const fab = $('#fab');
  const parallaxLayers = zones.map((z) => $('.parallax', z));
  let ticking = false;

  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      const vh = window.innerHeight;
      if (!reduceMotion) {
        zones.forEach((zone, i) => {
          const rect = zone.getBoundingClientRect();
          if (rect.bottom < 0 || rect.top > vh) return;
          const offset = (rect.top + rect.height / 2 - vh / 2) * -0.18;
          const layer = parallaxLayers[i];
          if (layer) layer.style.transform = 'translate3d(0,' + offset.toFixed(1) + 'px,0)';
        });
      }
      updateJourney();
      if (fab) fab.classList.toggle('is-visible', window.scrollY > 520 && !document.body.classList.contains('modal-open'));
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------------------------------------------------------
     3-A. HERO 3D 빛 구체 + 사방으로 뻗어나가는 빛의 광선/꼬리(Light Streaks)
     - 3D 입자 구체 자전 & 네트워크 연결선
     - 구체 주변과 공간 전체로 길게 뻗어나가는 바이올렛·시안·아이스블루 빛의 궤적(Streaks)
     - 육각형(Hexagon) 빛 노드 & 원형 입자 부유
     - 마우스 이동 시 3D 기울기·광선 방향 반응, 클릭 시 사방으로 빛줄기 폭발 확산
  --------------------------------------------------------- */
  /* [수정 가이드 · 성능] 히어로 품질 설정
     - 모바일·저사양 기기는 자동으로 'lite' 값이 적용됩니다.
     - 더 가볍게: 숫자를 줄이세요 / 더 화려하게: 숫자를 늘리세요.
       dots 구체 입자 수 · streaks 배경 광선 수 · hex 육각형 수 · stars 별 수
       rays 구체 표면 광선 수 · burst 클릭 시 터지는 광선 수 · dpr 해상도 배율 · fps 초당 프레임 */
  const HERO_LITE = window.innerWidth < 768 || (navigator.hardwareConcurrency || 4) <= 4 || (navigator.deviceMemory || 4) <= 4;
  const HERO_QUALITY = HERO_LITE
    ? { dots: 220, streaks: 32, hex: 30, stars: 40, rays: 0, burst: 8,  maxStreaks: 50,  dpr: 1.5, fps: 30 }
    : { dots: 360, streaks: 52, hex: 55, stars: 70, rays: 0, burst: 12, maxStreaks: 100, dpr: 1.75, fps: 60 };

  // 글로우(빛 번짐)를 매 프레임 그라데이션으로 새로 만들지 않고, 한 번 그려둔 이미지를 재사용합니다.
  const spriteCache = {};
  function glowSprite(color, tip) {
    const key = (tip ? 'tip:' : 'dot:') + color;
    if (spriteCache[key]) return spriteCache[key];
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const x = c.getContext('2d');
    const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    if (tip) {
      // 빛 머리: 작고 섬세한 발광점 (번짐 최소화 — 전구처럼 보이지 않도록 가장자리를 빠르게 감쇠)
      gr.addColorStop(0, 'rgba(255, 255, 255, 0.9)');
      gr.addColorStop(0.28, `rgba(${color}, 0.6)`);
      gr.addColorStop(0.6, `rgba(${color}, 0.12)`);
      gr.addColorStop(1, `rgba(${color}, 0)`);
    } else {
      gr.addColorStop(0, `rgba(${color}, 1)`);
      gr.addColorStop(1, `rgba(${color}, 0)`);
    }
    x.fillStyle = gr;
    x.fillRect(0, 0, 64, 64);
    spriteCache[key] = c;
    return c;
  }

  class HeroGlobeCanvas {
    constructor(canvas, host) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.host = host;
      this.visible = true;
      this.pointer = { nx: 0, ny: 0, tx: 0, ty: 0 };
      this.rotY = 0;
      this.pulses = [];
      this.dots = [];
      this.streaks = [];
      this.hexNodes = [];
      this.stars = [];
      this.lastT = -1000;
      this.frameStep = 60 / HERO_QUALITY.fps;

      this.buildScene();
      this.resize();

      window.addEventListener('resize', () => this.resize());
      host.addEventListener('pointermove', (e) => {
        const r = this.canvas.getBoundingClientRect();
        this.pointer.tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
        this.pointer.ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
      });
      host.addEventListener('pointerleave', () => {
        this.pointer.tx = 0;
        this.pointer.ty = 0;
      });
      // 클릭 위치에서 여러 갈래의 빛 광선(Streaks)과 파동 링이 바깥쪽으로 뻗어나가도록 구현
      host.addEventListener('click', (e) => {
        const r = this.canvas.getBoundingClientRect();
        const cx = e.clientX - r.left;
        const cy = e.clientY - r.top;
        this.pulses.push({ x: cx, y: cy, r: 10, a: 0.92 });
        const burstN = HERO_QUALITY.burst;
        if (this.streaks.length > HERO_QUALITY.maxStreaks) return;
        for (let i = 0; i < burstN; i++) {
          const angle = (Math.PI * 2 * i) / burstN + (Math.random() - 0.5) * 0.22;
          const speed = (4.2 + Math.random() * 4.5) * 0.4;
          this.streaks.push({
            x: cx + Math.cos(angle) * 18,
            y: cy + Math.sin(angle) * 18,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            len: 50 + Math.random() * 60,
            width: 1.8 + Math.random() * 1.2,
            alpha: 0.95 * 0.7,
            fade: 1,
            angle,
            speed,
            color: i % 2 === 0 ? '174, 110, 255' : '110, 224, 255',
            burst: true
          });
        }
      });
      new IntersectionObserver(([en]) => { this.visible = en.isIntersecting; }).observe(host);
    }

    createAmbientStreak(w, h, randomProgress = false) {
      // 광선은 구체 중심에서 시작해 처음 정한 방향으로만 곧게 바깥쪽으로 뻗습니다.
      // 진행 중 선회·역방향 이동·포인터에 의한 궤도 변경은 적용하지 않습니다.
      const cx = w * 0.5;
      const cy = h * 0.49;
      const angle = Math.random() * Math.PI * 2;
      const startDist = Math.min(w, h) * (0.20 + Math.random() * 0.12);
      const hasHexHead = Math.random() < 0.28;
      // 빠르게 튀는 느낌을 줄이고, 구체 중심에서 바깥으로 일정하게 이동
      const speed = 1.35 + Math.random() * 0.75;
      const vx = Math.cos(angle) * speed;
      const vy = Math.sin(angle) * speed;
      const palette = [
        '176, 108, 255', // 밝은 바이올렛
        '130, 226, 255', // 시안 라이트
        '194, 224, 255'  // 아이스 화이트 블루
      ];
      const color = palette[Math.floor(Math.random() * palette.length)];
      const len = 62 + Math.random() * 78;

      const streak = {
        x: cx + Math.cos(angle) * startDist,
        y: cy + Math.sin(angle) * startDist,
        vx,
        vy,
        len,
        // 선을 약간 굵게 (빛 머리와 같은 무게감)
        width: 1.7 + Math.random() * 1.5,
        alpha: (0.55 + Math.random() * 0.45) * 0.7,
        color,
        hasHexHead,
        burst: false,
        // 고정 진행 방향과 일정 속도: 생성 시 정한 각도를 끝까지 유지
        angle,
        speed,
        fade: randomProgress ? 1 : 0
      };

      if (randomProgress) {
        const steps = Math.floor(Math.random() * 45);
        streak.x += vx * steps;
        streak.y += vy * steps;
      }
      return streak;
    }

    buildScene() {
      const total = HERO_QUALITY.dots;
      const goldenAngle = Math.PI * (3 - Math.sqrt(5));
      for (let i = 0; i < total; i++) {
        const y = 1 - (i / (total - 1)) * 2;
        const radiusAtY = Math.sqrt(Math.max(0, 1 - y * y));
        const theta = goldenAngle * i;
        const x = Math.cos(theta) * radiusAtY;
        const z = Math.sin(theta) * radiusAtY;

        const wave = Math.sin(x * 3.2 + y * 2.4) + Math.cos(z * 3.1 - y * 2.1);
        const isBright = wave > 0.25 || i % 9 === 0;
        const color = i % 4 === 0
          ? '158, 102, 245'
          : (isBright ? '186, 218, 248' : '82, 196, 224');

        this.dots.push({
          x, y, z,
          size: isBright ? 1.95 : 1.25,
          color,
          bright: isBright,
          // 과하게 밝은 입자 일부는 밝기를 낮춤
          tone: isBright ? (i % 3 === 0 ? 0.62 : 0.84) : 1,
          phase: i * 0.17
        });
      }

      // 구체 뒤쪽(가장자리 안쪽)에서 생겨나 바깥으로 번지듯 퍼지는 육각형 빛 노드들
      // ratio = 구체 반경 대비 거리 (0.8 = 구체 뒤, 1.0 = 구체 가장자리, 1.75 = 소멸)
      this.hexNodes = Array.from({ length: HERO_QUALITY.hex }, (_, idx) => this.createHexNode(idx, true));
    }

    createHexNode(idx, randomProgress) {
      const colors = ['182, 122, 255', '118, 226, 255', '212, 185, 255'];
      return {
        angle: Math.random() * Math.PI * 2,
        ratio: randomProgress ? 0.8 + Math.random() * 0.95 : 0.8 + Math.random() * 0.08,
        drift: 0.00035 + Math.random() * 0.00055,
        orbit: (Math.random() - 0.5) * 0.0006,
        spin: Math.random() * Math.PI,
        spinSpeed: (Math.random() - 0.5) * 0.0008,
        size: 0.011 + Math.random() * 0.021,
        base: 0.28 + Math.random() * 0.34,
        color: colors[(idx + Math.floor(Math.random() * 3)) % 3]
      };
    }

    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, HERO_QUALITY.dpr);
      const r = this.canvas.getBoundingClientRect();
      // 모바일에서 주소창이 접히며 높이만 조금 바뀌는 경우에는 다시 만들지 않습니다.
      if (this.w && Math.abs(r.width - this.w) < 1 && Math.abs(r.height - this.h) < 120) return;
      this.w = Math.max(1, r.width);
      this.h = Math.max(1, r.height);
      this.canvas.width = this.w * dpr;
      this.canvas.height = this.h * dpr;
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      this.stars = Array.from({ length: HERO_QUALITY.stars }, () => ({
        x: Math.random() * this.w,
        y: Math.random() * this.h,
        r: Math.random() * 1.5 + 0.35,
        p: Math.random() * Math.PI * 2
      }));

      this.streaks = Array.from({ length: HERO_QUALITY.streaks }, () => this.createAmbientStreak(this.w, this.h, true));
    }

    project(x, y, z, cx, cy, radius, cosY, sinY, cosX, sinX) {
      const x1 = x * cosY - z * sinY;
      const z1 = z * cosY + x * sinY;
      const y2 = y * cosX - z1 * sinX;
      const z2 = z1 * cosX + y * sinX;

      const fov = 2.6;
      const scale = fov / (fov - z2 * 0.72);
      return {
        sx: cx + x1 * radius * scale,
        sy: cy + y2 * radius * scale,
        z: z2,
        scale
      };
    }

    drawHexagon(g, x, y, r) {
      g.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i - Math.PI / 6;
        const px = x + Math.cos(a) * r;
        const py = y + Math.sin(a) * r;
        if (i === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      }
      g.closePath();
    }

    draw(t) {
      if (!this.visible) return;
      // 모바일·저사양은 30fps로 제한 (움직임 속도는 frameStep으로 보정해 같은 속도로 보입니다)
      if (HERO_QUALITY.fps < 60 && t - this.lastT < 1000 / HERO_QUALITY.fps - 2) return;
      this.lastT = t;
      const g = this.ctx;
      const w = this.w;
      const h = this.h;
      const fs = this.frameStep;
      const sp = (reduceMotion ? 0.15 : 1) * fs;

      g.clearRect(0, 0, w, h);

      this.pointer.nx += (this.pointer.tx - this.pointer.nx) * 0.05;
      this.pointer.ny += (this.pointer.ty - this.pointer.ny) * 0.05;

      this.rotY += (0.0026 + this.pointer.nx * 0.0045) * sp;
      const tiltX = 0.24 + this.pointer.ny * 0.32;

      const cx = w * 0.5 + this.pointer.nx * 20;
      const cy = h * 0.47 + this.pointer.ny * 16;
      const radius = Math.min(w, h) * (w < 640 ? 0.34 : 0.33);

      // 1) 배경 원거리 미세 별빛 입자
      this.stars.forEach((s) => {
        const a = 0.2 + 0.28 * Math.sin(t * 0.0015 + s.p);
        g.fillStyle = `rgba(186, 218, 248, ${a})`;
        g.beginPath();
        g.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        g.fill();
      });

      g.globalCompositeOperation = 'lighter';

      // 2) 구체 중심에서 바깥쪽으로 퍼져나가는 방사형 빛 확산 글로우
      const radialBurst = g.createRadialGradient(cx, cy, radius * 0.2, cx, cy, Math.max(w, h) * 0.65);
      radialBurst.addColorStop(0, 'rgba(147, 90, 226, 0.16)');
      radialBurst.addColorStop(0.32, 'rgba(77, 177, 192, 0.11)');
      radialBurst.addColorStop(0.68, 'rgba(147, 90, 226, 0.05)');
      radialBurst.addColorStop(1, 'rgba(2, 2, 7, 0)');
      g.fillStyle = radialBurst;
      g.fillRect(0, 0, w, h);

      // 구체 코어 & 외곽 대기 발광
      // 외곽 보라색 글로우를 더 넓고 부드럽게 (반경 1.22 → 1.34, 경계 위치는 동일하게 유지하고 감쇠 구간을 완만하게)
      const coreGrad = g.createRadialGradient(cx - radius * 0.22, cy - radius * 0.22, radius * 0.05, cx, cy, radius * 1.34);
      coreGrad.addColorStop(0, 'rgba(92, 116, 198, 0.26)');
      coreGrad.addColorStop(0.5, 'rgba(32, 46, 92, 0.24)');
      coreGrad.addColorStop(0.78, 'rgba(82, 196, 224, 0.18)');
      coreGrad.addColorStop(0.87, 'rgba(164, 102, 250, 0.18)');
      coreGrad.addColorStop(0.94, 'rgba(164, 102, 250, 0.08)');
      coreGrad.addColorStop(1, 'rgba(2, 2, 7, 0)');
      g.fillStyle = coreGrad;
      g.beginPath();
      g.arc(cx, cy, radius * 1.34, 0, Math.PI * 2);
      g.fill();

      // 3) 3D 구체 입자 투영
      const cosY = Math.cos(this.rotY);
      const sinY = Math.sin(this.rotY);
      const cosX = Math.cos(tiltX);
      const sinX = Math.sin(tiltX);

      const projected = this.dots.map((d) => {
        const p = this.project(d.x, d.y, d.z, cx, cy, radius, cosY, sinY, cosX, sinX);
        p.dot = d;
        return p;
      });
      projected.sort((a, b) => a.z - b.z);

      projected.forEach((item) => {
        const { sx, sy, z, scale, dot } = item;
        const depthAlpha = z > 0 ? 0.38 + z * 0.62 : 0.08 + (z + 1) * 0.14;
        const pulse = dot.bright ? 0.85 + 0.15 * Math.sin(t * 0.003 + dot.phase) : 1;
        const alpha = Math.min(1, depthAlpha * pulse * dot.tone);
        const r = dot.size * scale;

        // [수정] 둥근 점 + 둥근 빛 번짐 → '작은 육각형' 또는 '아주 작은 네모 빛 조각'으로 교체
        //  - 밝은 점(dot.bright): 속이 찬 작은 육각형 / 나머지: 아주 작은 점
        //  - 둥근 후광(glow)은 그리지 않습니다 (둥근 원이 촘촘히 모여 보이는 것을 방지)
        g.fillStyle = `rgba(${dot.color}, ${alpha})`;
        if (dot.bright) {
          this.drawHexagon(g, sx, sy, r * 1.9);
          g.fill();
        } else {
          const s2 = r * 1.7;
          g.fillRect(sx - s2 / 2, sy - s2 / 2, s2, s2);
        }
      });

      // 4) 구체 주변에서 사방으로 길게 뻗어나가는 빛의 광선 & 꼬리(Light Streaks)
      const nextStreaks = [];
      for (let i = 0; i < this.streaks.length; i++) {
        const st = this.streaks[i];
        // 구체 중심에서 바깥쪽으로 향하는 광선만 허용합니다.
        // 혹시라도 중심 방향으로 향하는 선이 섞이면 진행 방향을 바깥쪽으로 뒤집습니다.
        if (!st.burst) {
          const radialX = st.x - cx;
          const radialY = st.y - cy;
          const outwardDot = st.vx * radialX + st.vy * radialY;
          if (outwardDot < 0) {
            st.vx *= -1;
            st.vy *= -1;
            st.angle = Math.atan2(st.vy, st.vx);
          }
        }
        // 생성 시 정해진 각도와 속도를 유지하며 한 방향으로 직선 이동합니다.
        // 마우스 위치나 시간에 따라 방향이 휘거나 반대로 바뀌지 않습니다.
        st.x += st.vx * sp;
        st.y += st.vy * sp;
        // 부드러운 등장
        if (st.fade < 1) st.fade = Math.min(1, st.fade + 0.012 * sp);

        if (st.burst) {
          st.alpha *= Math.pow(0.974, fs);
          st.len *= Math.pow(0.988, fs);
        } else {
          // 바깥쪽으로 갈수록 부드럽게 페이드아웃
          const distFromCenter = Math.hypot(st.x - cx, st.y - cy);
          const maxDist = Math.max(w, h) * 0.58;
          if (distFromCenter > maxDist || st.x < -160 || st.x > w + 160 || st.y < -160 || st.y > h + 160) {
            nextStreaks.push(this.createAmbientStreak(w, h, false));
            continue;
          }
        }

        if (st.alpha <= 0.02) continue;
        nextStreaks.push(st);

        const dirX = Math.cos(st.angle);
        const dirY = Math.sin(st.angle);
        const tailX = st.x - dirX * st.len;
        const tailY = st.y - dirY * st.len;

        // 바깥 가장자리에 다다르면 서서히 사라지도록 (갑작스러운 소멸 방지)
        let edgeFade = 1;
        if (!st.burst) {
          const dd = Math.hypot(st.x - cx, st.y - cy) / (Math.max(w, h) * 0.58);
          if (dd > 0.78) edgeFade = Math.max(0, 1 - (dd - 0.78) / 0.22);
        }
        const a = st.alpha * st.fade * edgeFade;

        // 꼬리에서 선단까지 이어지는 광선 — 꼬리 쪽도 조금 더 두껍게 남겨 가늘고 긴 느낌을 줄임
        const lineGrad = g.createLinearGradient(tailX, tailY, st.x, st.y);
        lineGrad.addColorStop(0, `rgba(${st.color}, 0)`);
        lineGrad.addColorStop(0.55, `rgba(${st.color}, ${a * 0.4})`);
        lineGrad.addColorStop(1, `rgba(${st.color}, ${a * 0.9})`);

        g.strokeStyle = lineGrad;
        g.lineWidth = st.width;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(tailX, tailY);
        g.lineTo(st.x, st.y);
        g.stroke();
        g.lineCap = 'butt';

        // 선단 발광점 — 기존 대비 약 45% 축소, 선 굵기와 같은 무게감 (선 굵기의 약 1.4배 반경)
        const tr = st.width * 2.9;
        g.globalAlpha = Math.min(1, a);
        g.drawImage(glowSprite(st.color, true), st.x - tr, st.y - tr, tr * 2, tr * 2);
        g.globalAlpha = 1;

        // 일부 광선 선단에 레퍼런스 스타일의 육각형 빛 프레임 배치
        if (st.hasHexHead) {
          g.strokeStyle = `rgba(${st.color}, ${Math.min(1, a * 0.85)})`;
          g.lineWidth = 1.25;
          this.drawHexagon(g, st.x, st.y, 4.6);
          g.stroke();
        }
      }
      this.streaks = nextStreaks;

      // 3D 구체 표면에서 안쪽에 밝은 머리가 남는 광선은 요청에 따라 비활성화(rays: 0)
      // ※ 기존에는 이 코드가 '배경 광선 하나마다' 반복 실행되어(약 68회 × 42개) 가장 큰 부담이었습니다.
      //   이제 프레임당 한 번만 그리고, 겹쳐 그려지던 밝기를 맞추기 위해 투명도를 보정했습니다.
      const rayCount = Math.min(HERO_QUALITY.rays, projected.length);
      const rayStride = Math.max(1, Math.floor(projected.length / rayCount));
      for (let rIdx = 0; rIdx < rayCount; rIdx++) {
        const item = projected[(rIdx * rayStride) % projected.length];
        if (item.z < -0.25) continue;
        const d = item.dot;
        // 구체 표면 광선 길이는 고정해 바깥으로 뻗는 방향성이 뒤로 물러나는 것처럼 보이지 않게 합니다.
        const rayLen = 0.24 * (item.z > 0 ? 1.25 : 0.65);
        const tipProj = this.project(
          d.x * (1 + rayLen), d.y * (1 + rayLen), d.z * (1 + rayLen),
          cx, cy, radius, cosY, sinY, cosX, sinX
        );
        const rAlpha = item.z > 0 ? Math.min(1, 0.55 + item.z * 0.45) : 0.3;
        const rGrad = g.createLinearGradient(item.sx, item.sy, tipProj.sx, tipProj.sy);
        rGrad.addColorStop(0, `rgba(${d.color}, ${rAlpha * 0.85})`);
        rGrad.addColorStop(0.55, `rgba(${d.color}, ${rAlpha * 0.5})`);
        rGrad.addColorStop(1, `rgba(${d.color}, 0)`);
        g.strokeStyle = rGrad;
        g.lineWidth = 1.7 * item.scale;
        g.beginPath();
        g.moveTo(item.sx, item.sy);
        g.lineTo(tipProj.sx, tipProj.sy);
        g.stroke();
      }

      // 5) 구체 뒤에서 번지듯 바깥으로 퍼져나가는 육각형 빛 입자
      //    - 구체 가장자리 안쪽(뒤)에서는 아주 흐리게 시작 → 가장자리를 넘으며 밝아졌다 → 멀어질수록 사라집니다.
      //    - 번짐(glow)은 미리 만들어 둔 스프라이트를 낮은 투명도로만 사용해 과한 블룸을 피합니다.
      for (let i = 0; i < this.hexNodes.length; i++) {
        const hn = this.hexNodes[i];
        hn.ratio += hn.drift * sp * 16;
        hn.angle += hn.orbit * sp;
        hn.spin += hn.spinSpeed * sp;
        if (hn.ratio > 1.75) { this.hexNodes[i] = this.createHexNode(i, false); continue; }

        const life = (hn.ratio - 0.8) / 0.95;                       // 0 → 1
        const env = Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, life))), 1.3);
        const behind = hn.ratio < 1 ? 0.45 + 0.55 * Math.max(0, (hn.ratio - 0.8) / 0.2) : 1;
        const twinkle = 0.85 + 0.15 * Math.sin(t * 0.0021 + hn.spin * 3);
        const dist = radius * hn.ratio;
        const hx = cx + Math.cos(hn.angle) * dist * 1.1;
        const hy = cy + Math.sin(hn.angle) * dist * 0.94;

        // 타이틀·부제·버튼이 있는 중앙 텍스트 영역에서는 육각형을 크게 흐리게 해서 글자 가독성을 지킵니다.
        const tz = Math.hypot((hx - cx) / (w * 0.27), (hy - cy) / (h * 0.30));
        const tk = Math.min(1, Math.max(0, (tz - 0.75) / 0.6));
        const textFade = 0.12 + 0.88 * (tk * tk * (3 - 2 * tk));

        const alpha = hn.base * env * behind * twinkle * textFade;
        if (alpha < 0.01) continue;

        const hr = Math.min(13, Math.max(3.5, radius * hn.size));

        // 은은한 후광 (낮은 투명도)
        const gr = hr * 2.2;
        g.globalAlpha = alpha * 0.35;
        g.drawImage(glowSprite(hn.color, false), hx - gr, hy - gr, gr * 2, gr * 2);
        g.globalAlpha = 1;

        g.strokeStyle = `rgba(${hn.color}, ${alpha})`;
        g.lineWidth = 1.1;
        this.drawHexagon(g, hx, hy, hr);
        g.stroke();
      }

      // 6) 클릭 시 바깥쪽으로 퍼져나가는 빛의 파동 링
      this.pulses = this.pulses.filter((p) => p.a > 0.02);
      this.pulses.forEach((p) => {
        p.r += 5.5 * sp;
        p.a *= Math.pow(0.962, fs);
        g.strokeStyle = `rgba(176, 108, 255, ${p.a})`;
        g.lineWidth = 2;
        g.beginPath();
        g.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        g.stroke();
      });

      g.globalCompositeOperation = 'source-over';
    }
  }

  /* ---------------------------------------------------------
     3-B. ZONE 01 · 02 · 03 — 공간마다 서로 다른 인터랙션
     - ZONE 01 자연 : 반딧불처럼 떠오르는 빛 · 마우스 바람에 쓸림 · 클릭하면 빛줄기가 가지처럼 자라며 꽃이 핌
     - ZONE 02 시간 : 남는 잔상(꼬리) · 속도가 다른 4겹 레이어가 어긋나며 따라옴 · 시계처럼 도는 궤도 · 클릭하면 '기억 조각'이 남음
     - ZONE 03 감정 : 오로라 빛 덩어리 · 마우스 속도에 따라 색이 바뀜(느림=차가운 색 / 빠름=따뜻한 색) · 클릭하면 물감처럼 번짐
     [수정 가이드] 각 클래스(NatureCanvas / TimeCanvas / EmotionCanvas)의 setup()·render() 안
     숫자(개수·속도·색조 hue)를 바꾸면 분위기를 조절할 수 있습니다. 모바일은 개수가 자동으로 줄어듭니다.
  --------------------------------------------------------- */
  const rand = (a, b) => a + Math.random() * (b - a);

  // 색조(hue)별 빛 번짐 이미지를 한 번만 만들어 재사용합니다 (매 프레임 그라데이션 생성 방지)
  const hueSprites = {};
  function hueSprite(hue, light) {
    const h = ((Math.round(hue / 6) * 6) % 360 + 360) % 360;
    const key = h + '|' + light;
    if (hueSprites[key]) return hueSprites[key];
    const c = document.createElement('canvas');
    c.width = c.height = 96;
    const x = c.getContext('2d');
    const gr = x.createRadialGradient(48, 48, 0, 48, 48, 48);
    gr.addColorStop(0, `hsla(${h}, 95%, ${light}%, 1)`);
    gr.addColorStop(0.4, `hsla(${h}, 95%, ${light}%, 0.35)`);
    gr.addColorStop(1, `hsla(${h}, 95%, ${light}%, 0)`);
    x.fillStyle = gr;
    x.fillRect(0, 0, 96, 96);
    hueSprites[key] = c;
    return c;
  }
  function stamp(g, hue, x, y, size, alpha, light) {
    g.globalAlpha = Math.max(0, Math.min(1, alpha));
    g.drawImage(hueSprite(hue, light), x - size, y - size, size * 2, size * 2);
  }
  function hexPath(g, x, y, r, rot) {
    g.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i + rot;
      if (i === 0) g.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
      else g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    }
    g.closePath();
  }

  // 세 ZONE이 함께 쓰는 공통 뼈대 (크기 조절 · 마우스 추적 · 화면 밖 일시정지 · 프레임 제한)
  class ZoneCanvas {
    constructor(canvas, host) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.host = host;
      this.visible = true;
      this.lastT = -1000;
      this.frameStep = 60 / HERO_QUALITY.fps;
      this.w = 0;
      this.h = 0;
      this.ptr = { x: 0, y: 0, px: 0, py: 0, vx: 0, vy: 0, speed: 0, inside: false };
      this.resize();

      window.addEventListener('resize', () => this.resize());
      host.addEventListener('pointermove', (e) => {
        const p = this.local(e);
        if (!this.ptr.inside) { this.ptr.px = p.x; this.ptr.py = p.y; }
        this.ptr.x = p.x;
        this.ptr.y = p.y;
        this.ptr.inside = true;
      });
      host.addEventListener('pointerleave', () => { this.ptr.inside = false; });
      host.addEventListener('click', (e) => {
        const p = this.local(e);
        this.onClick(p.x, p.y);
      });
      new IntersectionObserver(([en]) => { this.visible = en.isIntersecting; }).observe(host);
    }

    local(e) {
      const r = this.canvas.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    }

    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, HERO_QUALITY.dpr);
      const r = this.canvas.getBoundingClientRect();
      if (this.w && Math.abs(r.width - this.w) < 1 && Math.abs(r.height - this.h) < 1) return;
      this.w = Math.max(1, r.width);
      this.h = Math.max(1, r.height);
      this.canvas.width = this.w * dpr;
      this.canvas.height = this.h * dpr;
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.setup();
    }

    // 마우스 이동 속도(프레임당 이동 거리)를 부드럽게 계산
    track() {
      const p = this.ptr;
      if (p.inside) { p.vx = p.x - p.px; p.vy = p.y - p.py; }
      else { p.vx *= 0.8; p.vy *= 0.8; }
      p.px = p.x;
      p.py = p.y;
      p.speed += (Math.hypot(p.vx, p.vy) - p.speed) * 0.2;
    }

    draw(t) {
      if (!this.visible) return;
      if (HERO_QUALITY.fps < 60 && t - this.lastT < 1000 / HERO_QUALITY.fps - 2) return;
      this.lastT = t;
      const fs = this.frameStep;
      this.track();
      this.render(t, (reduceMotion ? 0.2 : 1) * fs, fs);
      this.ctx.globalAlpha = 1;
      this.ctx.globalCompositeOperation = 'source-over';
    }

    setup() {}
    onClick() {}
    render() {}
  }

  /* ZONE 01 · NATURE OF LIGHT — 반딧불 · 바람 · 빛의 가지가 자라 꽃이 피는 클릭 */
  class NatureCanvas extends ZoneCanvas {
    setup() {
      const n = Math.round((this.w * this.h) / (HERO_LITE ? 15000 : 9000));
      this.flyBase = n;
      this.flies = Array.from({ length: n }, () => this.newFly(true));
      this.branches = [];
      this.glows = [];
    }

    newFly(anywhere) {
      return {
        x: rand(0, this.w), y: anywhere ? rand(0, this.h) : this.h + 12,
        vy: -rand(0.12, 0.42), sway: rand(0, 6.28), r: rand(0.8, 2.2),
        hue: rand(105, 175), phase: rand(0, 6.28), wx: 0, wy: 0
      };
    }

    newBranch(x, y, ang, depth, max) {
      return { pts: [{ x, y }], x, y, ang, depth, max, len: 0, speed: rand(1.6, 2.6), hue: rand(110, 170), life: 1, split: false, bloomed: false };
    }

    onClick(x, y) {
      const n = HERO_LITE ? 5 : 7;
      if (this.branches.length > 36) this.branches.splice(0, n);
      for (let i = 0; i < n; i++) {
        this.branches.push(this.newBranch(x, y, (Math.PI * 2 * i) / n + rand(-0.3, 0.3), 0, rand(55, 110)));
      }
      this.glows.push({ x, y, r: 8, a: 0.9 });
    }

    render(t, sp, fs) {
      const g = this.ctx, w = this.w, h = this.h, p = this.ptr;
      g.clearRect(0, 0, w, h);
      g.globalCompositeOperation = 'lighter';

      // 마우스 주변에 은은히 따라다니는 빛
      if (p.inside) stamp(g, 150, p.x, p.y, 70, 0.22, 62);

      // 반딧불: 천천히 떠오르며 좌우로 흔들리고, 마우스가 지나가면 바람에 쓸립니다
      const damp = Math.pow(0.94, fs);
      for (const f of this.flies) {
        if (p.inside) {
          const dx = f.x - p.x, dy = f.y - p.y, d = Math.hypot(dx, dy);
          if (d < 130) { const k = 1 - d / 130; f.wx += p.vx * 0.04 * k; f.wy += p.vy * 0.04 * k; }
        }
        f.wx *= damp;
        f.wy *= damp;
        f.sway += 0.014 * sp;
        f.x += (Math.sin(f.sway) * 0.35 + f.wx) * sp;
        f.y += (f.vy + f.wy) * sp;
        if (f.y < -14 || f.y > h + 30 || f.x < -20 || f.x > w + 20) Object.assign(f, this.newFly(false));
        const a = 0.3 + 0.55 * (0.5 + 0.5 * Math.sin(t * 0.002 + f.phase));
        stamp(g, f.hue, f.x, f.y, f.r * 5.5, a, 66);
      }

      // 클릭: 빛줄기가 가지처럼 뻗다가 끝에서 꽃가루(빛 입자)로 피어납니다
      const next = [];
      g.lineCap = 'round';
      for (const b of this.branches) {
        if (b.len < b.max) {
          const step = b.speed * sp;
          b.ang += rand(-0.2, 0.2) * Math.min(sp, 1.5);
          b.x += Math.cos(b.ang) * step;
          b.y += Math.sin(b.ang) * step;
          b.len += step;
          b.pts.push({ x: b.x, y: b.y });
          if (!b.split && b.depth < 1 && b.len > b.max * 0.55 && this.branches.length < 60) {
            b.split = true;
            next.push(this.newBranch(b.x, b.y, b.ang - 0.7, 1, b.max * 0.55));
            next.push(this.newBranch(b.x, b.y, b.ang + 0.7, 1, b.max * 0.55));
          }
        } else {
          if (!b.bloomed) {
            b.bloomed = true;
            for (let k = 0; k < 3 && this.flies.length < this.flyBase + 40; k++) {
              this.flies.push({ x: b.x, y: b.y, vy: -rand(0.1, 0.3), sway: rand(0, 6.28), r: rand(1.2, 2.4), hue: b.hue + rand(10, 40), phase: rand(0, 6.28), wx: rand(-1.2, 1.2), wy: rand(-1.2, 1.2) });
            }
            this.glows.push({ x: b.x, y: b.y, r: 4, a: 0.6 });
          }
          b.life -= 0.01 * fs;
        }
        if (b.life <= 0) continue;
        g.globalAlpha = 1;
        g.strokeStyle = `hsla(${b.hue}, 85%, 72%, ${(b.life * 0.75).toFixed(3)})`;
        g.lineWidth = b.depth ? 1 : 1.5;
        g.beginPath();
        g.moveTo(b.pts[0].x, b.pts[0].y);
        for (let i = 1; i < b.pts.length; i++) g.lineTo(b.pts[i].x, b.pts[i].y);
        g.stroke();
        if (b.len < b.max) stamp(g, b.hue, b.x, b.y, 9, b.life * 0.9, 75);
        next.push(b);
      }
      this.branches = next;

      // 꽃이 피는 순간의 부드러운 빛 번짐
      this.glows = this.glows.filter((o) => o.a > 0.03);
      for (const o of this.glows) {
        o.r += 2.4 * sp;
        o.a *= Math.pow(0.95, fs);
        stamp(g, 150, o.x, o.y, o.r, o.a * 0.6, 66);
      }
    }
  }

  /* ZONE 02 · FRAGMENTS OF TIME — 잔상 · 어긋나는 4겹 레이어 · 시계 궤도 · 기억 조각 */
  class TimeCanvas extends ZoneCanvas {
    setup() {
      this.orbits = [
        { k: 0.30, v: 0.021, n: 1, hue: 270 },
        { k: 0.48, v: -0.014, n: 2, hue: 255 },
        { k: 0.68, v: 0.0095, n: 2, hue: 285 },
        { k: 0.90, v: -0.0063, n: 3, hue: 205 }
      ].map((o) => Object.assign(o, { ang: rand(0, 6.28) }));
      // 마우스를 서로 다른 속도로 따라오는 4겹 (k가 작을수록 더 늦게 따라옴 → 시간차 어긋남)
      this.followers = [
        { k: 0.22, size: 11, a: 0.95, hue: 275 },
        { k: 0.12, size: 15, a: 0.65, hue: 262 },
        { k: 0.07, size: 20, a: 0.45, hue: 250 },
        { k: 0.04, size: 27, a: 0.30, hue: 238 }
      ].map((f) => Object.assign(f, { x: this.w / 2, y: this.h / 2 }));
      this.frags = [];
    }

    onClick(x, y) {
      if (this.frags.length > 10) this.frags.shift();
      this.frags.push({ x, y, age: 0, a: 1, rot: rand(0, 6.28) });
    }

    render(t, sp, fs) {
      const g = this.ctx, w = this.w, h = this.h, p = this.ptr;
      const cx = w / 2, cy = h / 2, base = Math.min(w, h) / 2;

      // 잔상: 이전 프레임을 완전히 지우지 않고 조금씩만 지웁니다 (0.88 → 작을수록 꼬리가 길어짐)
      const fade = 1 - Math.pow(0.88, fs);
      g.globalCompositeOperation = 'destination-out';
      g.fillStyle = `rgba(0, 0, 0, ${fade})`;
      g.fillRect(0, 0, w, h);
      g.globalCompositeOperation = 'lighter';

      // 시계처럼 서로 다른 속도·방향으로 도는 궤도
      for (const o of this.orbits) {
        o.ang += o.v * sp;
        const r = base * o.k;
        g.globalAlpha = 1;
        g.strokeStyle = 'rgba(185, 160, 245, 0.022)';
        g.lineWidth = 1;
        g.beginPath();
        g.arc(cx, cy, r, 0, Math.PI * 2);
        g.stroke();
        for (let i = 0; i < o.n; i++) {
          const a = o.ang + (Math.PI * 2 * i) / o.n;
          stamp(g, o.hue, cx + Math.cos(a) * r, cy + Math.sin(a) * r, 9, 0.85, 68);
        }
      }

      // 마우스(없으면 스스로 그리는 궤적)를 시간차를 두고 따라오는 레이어
      const tx = p.inside ? p.x : cx + Math.cos(t * 0.0007) * w * 0.3;
      const ty = p.inside ? p.y : cy + Math.sin(t * 0.0011) * h * 0.28;
      for (const f of this.followers) {
        const k = 1 - Math.pow(1 - f.k, fs);
        f.x += (tx - f.x) * k;
        f.y += (ty - f.y) * k;
        stamp(g, f.hue, f.x, f.y, f.size, f.a, 70);
      }
      stamp(g, 265, cx, cy, 14, 0.5 + 0.2 * Math.sin(t * 0.003), 70);

      // 클릭: 그 순간이 '기억 조각'(육각형 + 퍼지는 시간의 고리)으로 남았다가 서서히 사라집니다
      this.frags = this.frags.filter((f) => f.a > 0.03);
      for (const f of this.frags) {
        f.age += sp;
        f.a *= Math.pow(0.988, fs);
        f.rot += 0.01 * sp;
        const al = f.a * fade * 1.1; // 잔상 지움과 균형을 맞춘 밝기
        g.globalAlpha = 1;
        g.strokeStyle = `hsla(268, 90%, 80%, ${al.toFixed(3)})`;
        g.lineWidth = 1.6;
        hexPath(g, f.x, f.y, 16, f.rot);
        g.stroke();
        g.beginPath();
        g.arc(f.x, f.y, 5, 0, Math.PI * 2);
        g.stroke();
        for (let i = 0; i < 3; i++) {
          g.strokeStyle = `hsla(${255 + i * 14}, 90%, 78%, ${(al * (0.6 - i * 0.15)).toFixed(3)})`;
          g.lineWidth = 1.2;
          g.beginPath();
          g.arc(f.x, f.y, 14 + f.age * (0.5 + i * 0.45), 0, Math.PI * 2);
          g.stroke();
        }
        stamp(g, 270, f.x, f.y, 22, f.a * fade * 2, 70);
      }
    }
  }

  /* ZONE 03 · COLORS OF EMOTION — 오로라 빛 · 속도에 반응하는 색 · 물감 번짐 */
  class EmotionCanvas extends ZoneCanvas {
    setup() {
      // cool = 평소(차가운 색) / warm = 마우스가 빠를 때(따뜻한 색) 색조(hue)
      this.blobs = [
        { cool: 190, warm: 330, ax: 0.30, ay: 0.22, fx: 0.00031, fy: 0.00043, ph: 0.0, pull: 0.55 },
        { cool: 270, warm: 350, ax: 0.26, ay: 0.28, fx: 0.00042, fy: 0.00029, ph: 1.7, pull: 0.35 },
        { cool: 250, warm: 380, ax: 0.34, ay: 0.20, fx: 0.00027, fy: 0.00051, ph: 3.1, pull: 0.25 },
        { cool: 215, warm: 400, ax: 0.22, ay: 0.30, fx: 0.00036, fy: 0.00038, ph: 4.4, pull: 0.15 },
        { cool: 285, warm: 345, ax: 0.28, ay: 0.26, fx: 0.00033, fy: 0.00047, ph: 5.6, pull: 0.45 }
      ];
      this.spark = [];
      this.bleeds = [];
      this.pull = { x: 0, y: 0 };
      this.warm = 0;
    }

    onClick(x, y) {
      const base = 190 + 140 * this.warm;
      if (this.bleeds.length > 12) this.bleeds.splice(0, 3);
      for (let i = 0; i < 3; i++) {
        this.bleeds.push({ x: x + rand(-10, 10), y: y + rand(-10, 10), r: 10, a: 0.8, hue: base + i * 55 + rand(-10, 10) });
      }
    }

    render(t, sp, fs) {
      const g = this.ctx, w = this.w, h = this.h, p = this.ptr;
      g.clearRect(0, 0, w, h);
      g.globalCompositeOperation = 'lighter';

      // 마우스가 빠를수록 따뜻한 색(핑크·오렌지), 느리면 차가운 색(시안·바이올렛)
      const targetWarm = p.inside ? Math.min(1, p.speed / 16) : 0;
      this.warm += (targetWarm - this.warm) * (1 - Math.pow(0.95, fs));
      this.pull.x += ((p.inside ? p.x - w / 2 : 0) - this.pull.x) * (1 - Math.pow(0.96, fs));
      this.pull.y += ((p.inside ? p.y - h / 2 : 0) - this.pull.y) * (1 - Math.pow(0.96, fs));

      // 오로라처럼 천천히 흐르는 빛 덩어리 (마우스 쪽으로 살짝 끌려옴)
      const size0 = Math.min(w, h) * 0.55;
      for (const b of this.blobs) {
        const x = w * (0.5 + b.ax * Math.sin(t * b.fx + b.ph)) + this.pull.x * b.pull;
        const y = h * (0.5 + b.ay * Math.sin(t * b.fy * 1.3 + b.ph * 1.7)) + this.pull.y * b.pull;
        const hue = b.cool + (b.warm - b.cool) * this.warm;
        stamp(g, hue, x, y, size0 * (1 + 0.08 * Math.sin(t * 0.001 + b.ph)), 0.5, 60);
      }
      if (p.inside) stamp(g, 190 + 140 * this.warm, p.x, p.y, 40, 0.35, 75);

      // 마우스를 움직이면 색 입자가 흩날립니다
      const cap = HERO_LITE ? 30 : 70;
      if (p.inside && p.speed > 1.5) {
        const n = Math.min(3, Math.ceil(p.speed / 10));
        for (let i = 0; i < n && this.spark.length < cap; i++) {
          this.spark.push({
            x: p.x + rand(-6, 6), y: p.y + rand(-6, 6),
            vx: rand(-0.7, 0.7) + p.vx * 0.05, vy: rand(-0.7, 0.7) + p.vy * 0.05,
            a: 1, r: rand(3, 7), hue: 190 + 140 * this.warm + rand(-25, 25)
          });
        }
      }
      this.spark = this.spark.filter((s) => s.a > 0.05);
      for (const s of this.spark) {
        s.x += s.vx * sp;
        s.y += s.vy * sp;
        s.a *= Math.pow(0.94, fs);
        stamp(g, s.hue, s.x, s.y, s.r * 2.2, s.a * 0.9, 75);
      }

      // 클릭: 색이 물감처럼 번지며 퍼졌다가 사라집니다
      const maxR = Math.min(w, h) * 0.7;
      this.bleeds = this.bleeds.filter((b) => b.a > 0.03);
      for (const b of this.bleeds) {
        b.r += (maxR - b.r) * (1 - Math.pow(0.955, fs));
        b.a *= Math.pow(0.978, fs);
        stamp(g, b.hue, b.x, b.y, b.r, b.a * 0.7, 62);
      }
    }
  }

  const canvases = [];
  const heroHost = $('[data-ripple="hero"]');
  const natureHost = $('[data-zone-motion="nature"]');
  const timeHost = $('[data-zone-motion="time"]');
  const zoneHost = $('[data-ripple="zone"]');

  if (heroHost) canvases.push(new HeroGlobeCanvas($('.hero__canvas', heroHost), heroHost));
  if (natureHost) canvases.push(new NatureCanvas($('.zone__canvas--nature', natureHost), natureHost));
  if (timeHost) canvases.push(new TimeCanvas($('.zone__canvas--time', timeHost), timeHost));
  if (zoneHost) canvases.push(new EmotionCanvas($('.zone__canvas', zoneHost), zoneHost));

  if (reduceMotion) {
    canvases.forEach((c) => c.draw(0));
  } else {
    (function loop(t) {
      canvases.forEach((c) => c.draw(t));
      requestAnimationFrame(loop);
    })(0);
  }

  /* ---------------------------------------------------------
     모달 공통 (열기/닫기, ESC, 키보드 화살표 탐색)
  --------------------------------------------------------- */
  let lastFocus = null;
  function openModal(modal, focusKey) {
    lastFocus = document.activeElement;
    modal.hidden = false;
    requestAnimationFrame(() => modal.classList.add('is-open'));
    document.body.classList.add('modal-open');
    document.body.style.overflow = 'hidden';
    if (fab) fab.classList.remove('is-visible');
    const focusMap = { date: '#bkDate', time: '#slots button', people: '.counter button' };
    const focusTarget = (focusKey && modal.querySelector(focusMap[focusKey])) || modal.querySelector('input:not([disabled]), button:not([disabled]):not([data-close]), select:not([disabled]), textarea:not([disabled])');
    if (focusTarget) focusTarget.focus();
  }
  function closeModal(modal) {
    modal.classList.remove('is-open');
    modal.hidden = true;
    document.body.classList.remove('modal-open');
    document.body.style.overflow = '';
    if (lastFocus) lastFocus.focus();
    onScroll();
  }
  $$('.modal').forEach((modal) => {
    $$('[data-close]', modal).forEach((btn) => btn.addEventListener('click', () => closeModal(modal)));
  });
  document.addEventListener('keydown', (e) => {
    const open = $('.modal:not([hidden])');
    if (!open) return;
    if (e.key === 'Escape') closeModal(open);
    if (e.key === 'Tab') {
      const focusables = $$('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])', open).filter((el) => el.offsetParent !== null);
      if (focusables.length) {
        const first = focusables[0], last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    }
    if (open.id === 'lightbox' && e.key === 'ArrowLeft') showLightbox(lbIndex - 1);
    if (open.id === 'lightbox' && e.key === 'ArrowRight') showLightbox(lbIndex + 1);
  });

  /* ---------------------------------------------------------
     4. Gallery — 카테고리 필터(전체/자연/시간/감정) & 라이트박스
  --------------------------------------------------------- */
  const tiles = $$('.tile');
  const filterBtns = $$('.filters .pill');
  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const f = btn.dataset.filter;
      filterBtns.forEach((b) => {
        const on = b === btn;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', on);
      });
      tiles.forEach((tile) => tile.classList.toggle('is-hidden', f !== 'all' && tile.dataset.cat !== f));
    });
  });

  const lightbox = $('#lightbox');
  const lbArt = $('#lbArt'), lbZone = $('#lbZone'), lbTitle = $('#lbTitle'), lbDesc = $('#lbDesc');
  let lbIndex = 0;
  const visibleTiles = () => tiles.filter((t) => !t.classList.contains('is-hidden'));

  function showLightbox(i) {
    const list = visibleTiles();
    if (!list.length) return;
    lbIndex = (i + list.length) % list.length;
    const tile = list[lbIndex];
    const art = $('.tile__art', tile);
    const zone = $('.tile__cap em', tile);
    lbArt.className = 'lightbox__art ' + Array.from(art.classList).filter((c) => c !== 'tile__art').join(' ');
    lbArt.innerHTML = art.innerHTML;
    lbZone.textContent = zone.textContent;
    lbZone.className = 'lightbox__zone ' + zone.className;
    lbTitle.textContent = tile.dataset.title;
    lbDesc.textContent = tile.dataset.desc;
  }
  tiles.forEach((tile) => {
    tile.addEventListener('click', () => {
      showLightbox(visibleTiles().indexOf(tile));
      openModal(lightbox);
    });
  });
  $('#lbPrev').addEventListener('click', () => showLightbox(lbIndex - 1));
  $('#lbNext').addEventListener('click', () => showLightbox(lbIndex + 1));

  /* ---------------------------------------------------------
     6. 사전 예매 모달 — 날짜·회차·인원 선택 & 할인가 자동 계산 (시연용)
  --------------------------------------------------------- */
  const PRICE = { adult: 20000, adultEarly: 16000, youth: 15000 };
  const OPEN = '2027-03-01', CLOSE = '2027-05-31';
  const DAYS = ['일', '월', '화', '수', '목', '금', '토'];
  const HOLIDAY_MONDAYS = ['2027-03-01'];

  const booking = $('#booking');
  const form = $('#bookingForm');
  const doneBox = $('#bookingDone');
  const dateInput = $('#bkDate');
  const dateMsg = $('#dateMsg');
  const submitBtn = $('#submitBtn');
  const state = { date: '', dateOk: false, slot: '', adult: 1, youth: 0 };

  $$('.js-open-booking').forEach((btn) => btn.addEventListener('click', (e) => {
    e.stopPropagation();
    openModal(booking, btn.dataset.focusTarget || 'date');
  }));

  dateInput.addEventListener('change', () => {
    const v = dateInput.value;
    state.date = v;
    state.dateOk = false;
    dateMsg.className = 'field__msg';
    const isMonday = v && new Date(v + 'T00:00:00').getDay() === 1;
    const isHolidayMonday = HOLIDAY_MONDAYS.includes(v);

    if (!v) {
      dateMsg.textContent = '전시 기간 2027.03.01 — 05.31 · 매주 월요일 휴관(공휴일 제외)';
    } else if (v < OPEN || v > CLOSE) {
      dateMsg.textContent = '전시 기간(2027.03.01 — 05.31) 내 날짜를 선택해 주세요.';
      dateMsg.classList.add('is-error');
    } else if (isMonday && !isHolidayMonday) {
      dateMsg.textContent = '월요일은 정기 휴관일입니다(공휴일 제외). 다른 날짜를 선택해 주세요.';
      dateMsg.classList.add('is-error');
    } else {
      state.dateOk = true;
      dateMsg.textContent = isHolidayMonday ? '공휴일 정상 운영일입니다. 선택 가능합니다.' : '선택 가능한 날짜입니다.';
      dateMsg.classList.add('is-ok');
    }
    update();
  });

  $$('.slot').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.slot = btn.dataset.slot;
      $$('.slot').forEach((b) => {
        const on = b === btn;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', on);
      });
      update();
    });
  });

  $$('.counter').forEach((counter) => {
    const type = counter.dataset.type;
    $$('[data-step]', counter).forEach((btn) => {
      btn.addEventListener('click', () => {
        state[type] = Math.max(0, Math.min(10, state[type] + Number(btn.dataset.step)));
        update();
      });
    });
  });

  function totals() {
    const list = state.adult * PRICE.adult + state.youth * PRICE.youth;
    const discount = state.adult * (PRICE.adult - PRICE.adultEarly);
    return { list, discount, pay: list - discount };
  }

  function update() {
    const t = totals();
    $('#adultCount').textContent = state.adult;
    $('#youthCount').textContent = state.youth;
    $('#listTotal').textContent = won(t.list) + '원';
    $('#discount').textContent = '−' + won(t.discount) + '원';
    $('#payTotal').innerHTML = won(t.pay) + '<small>원</small>';
    submitBtn.disabled = !(state.dateOk && state.slot && state.adult + state.youth > 0);
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (submitBtn.disabled) return;
    const t = totals();
    const day = DAYS[new Date(state.date + 'T00:00:00').getDay()];
    $('#doneSummary').textContent =
      state.date.replace(/-/g, '.') + ' (' + day + ') ' + state.slot + ' 회차 · 일반 ' + state.adult + '명 · 청소년 ' + state.youth + '명';
    $('#donePrice').textContent = won(t.pay) + '원';
    form.hidden = true;
    doneBox.hidden = false;
  });

  $('#resetBooking').addEventListener('click', () => {
    Object.assign(state, { date: '', dateOk: false, slot: '', adult: 1, youth: 0 });
    dateInput.value = '';
    dateMsg.className = 'field__msg';
    dateMsg.textContent = '전시 기간 2027.03.01 — 05.31 · 매주 월요일 휴관(공휴일 제외)';
    $$('.slot').forEach((b) => { b.classList.remove('is-active'); b.setAttribute('aria-pressed', 'false'); });
    doneBox.hidden = true;
    form.hidden = false;
    update();
  });

  update();
})();