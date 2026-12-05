/* =========================================================
   Guilherme Almeida · Landing page v2
   GSAP 3.13 (ScrollTrigger, SplitText, DrawSVG, Flip) + Lenis (desktop)
   Three.js só no fundo do hero, no desktop, depois do carregamento.
   ========================================================= */
(() => {
  'use strict';

  const WA_NUMBER = '5514991373688';
  const MSG_DEFAULT = 'Olá, Guilherme! Vim pelo site e quero agendar uma consulta.';
  const DESK = '(min-width: 1024px)';
  const MOBILE = '(max-width: 1023px)';

  const root = document.documentElement;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const isDesk = () => window.matchMedia(DESK).matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* =======================================================
     1. Funciona sem animação: links, rastreio, toggle, nav
     ======================================================= */
  const year = $('#year');
  if (year) year.textContent = new Date().getFullYear();

  const waUrl = (msg) => `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(msg)}`;
  $$('[data-wa]').forEach((a) => { a.href = waUrl(MSG_DEFAULT); });

  let period = 'tri';
  const periodLabel = { tri: 'trimestral', sem: 'semestral' };
  const planMessage = (plan) => (plan === 'Consulta Avaliativa'
    ? 'Olá, Guilherme! Vim pelo site e quero agendar uma consulta (Consulta Avaliativa).'
    : `Olá, Guilherme! Vim pelo site e quero agendar uma consulta. Tenho interesse no ${plan} ${periodLabel[period]}.`);
  const updatePlanLinks = () => $$('[data-wa-plan]').forEach((a) => { a.href = waUrl(planMessage(a.dataset.waPlan)); });
  updatePlanLinks();

  /* Rastreio de cliques no WhatsApp por origem (GA4 + Meta Pixel quando instalados) */
  function trackWhatsApp(origin, plan) {
    const params = { wa_origin: origin };
    if (plan) params.wa_plan = plan;
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ event: 'whatsapp_click', ...params });
    if (typeof window.gtag === 'function') window.gtag('event', 'whatsapp_click', params);
    if (typeof window.fbq === 'function') window.fbq('track', 'Contact', { content_name: origin, content_category: plan || 'geral' });
  }
  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-wa-origin]');
    if (!a) return;
    const plan = a.dataset.waPlan
      ? (a.dataset.waPlan === 'Consulta Avaliativa' ? a.dataset.waPlan : `${a.dataset.waPlan} ${periodLabel[period]}`)
      : undefined;
    trackWhatsApp(a.dataset.waOrigin, plan);
  });

  /* Nav e botão flutuante */
  const nav = $('#nav');
  const waFloat = $('.wa-float');
  let lastY = 0;
  const onScroll = (y) => {
    nav.classList.toggle('is-scrolled', y > 20);
    if (y > 400 && y > lastY + 4) nav.classList.add('is-hidden');
    else if (y < lastY - 4 || y <= 400) nav.classList.remove('is-hidden');
    if (waFloat) waFloat.classList.toggle('is-visible', y > window.innerHeight * 0.7);
    lastY = y;
  };
  window.addEventListener('scroll', () => onScroll(window.scrollY), { passive: true });
  onScroll(window.scrollY);

  /* Toggle trimestral/semestral: radiogroup com setas */
  let onPeriodChange = (targets, swap) => swap();
  (function initToggle() {
    const toggle = $('.toggle');
    if (!toggle) return;
    const btns = $$('.toggle__btn', toggle);
    const select = (btn, focus) => {
      btns.forEach((b) => {
        const on = b === btn;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-checked', String(on));
        b.tabIndex = on ? 0 : -1;
      });
      if (focus) btn.focus();
      if (btn.dataset.period === period) return;
      period = btn.dataset.period;
      toggle.dataset.active = period;
      const targets = $$('[data-tri]');
      onPeriodChange(targets, () => targets.forEach((t) => { t.textContent = t.dataset[period]; }));
      updatePlanLinks();
    };
    btns.forEach((btn) => btn.addEventListener('click', () => select(btn, false)));
    toggle.addEventListener('keydown', (e) => {
      const i = btns.indexOf(document.activeElement);
      if (i < 0) return;
      let n = null;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') n = (i + 1) % btns.length;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') n = (i - 1 + btns.length) % btns.length;
      if (e.key === 'Home') n = 0;
      if (e.key === 'End') n = btns.length - 1;
      if (n === null) return;
      e.preventDefault();
      select(btns[n], true);
    });
  })();

  /* =======================================================
     2. Animação: só com GSAP e sem "reduzir movimento"
     ======================================================= */
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasGsap = !!(window.gsap && window.ScrollTrigger && window.SplitText && window.DrawSVGPlugin);
  const late = performance.now() > 3300; // failsafes do CSS já mostraram o conteúdo

  if (!hasGsap || reduce || late) {
    root.classList.add('no-anim');
    root.classList.remove('hero-pending', 'intro-on');
    const intro = $('.intro');
    if (intro) intro.remove();
    initAccordionsBasic();
    return;
  }

  root.classList.add('anim-ready');
  gsap.registerPlugin(ScrollTrigger, SplitText, DrawSVGPlugin);
  if (window.Flip) gsap.registerPlugin(Flip);
  ScrollTrigger.config({ ignoreMobileResize: true });
  const EASE = 'expo.out';

  const loadScript = (src) => new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src; s.async = true; s.onload = resolve; s.onerror = reject;
    document.head.appendChild(s);
  });
  const idle = (fn) => ('requestIdleCallback' in window ? requestIdleCallback(fn, { timeout: 2000 }) : setTimeout(fn, 800));

  /* Geometria da linha: x da "trilha" à esquerda do conteúdo */
  const contentLeft = () => {
    const c = $('.hero .container');
    return c.getBoundingClientRect().left + parseFloat(getComputedStyle(c).paddingLeft);
  };
  const railX = () => contentLeft() - (isDesk() ? 40 : 10);
  const NS = 'http://www.w3.org/2000/svg';
  function makeStrand(host, light, count = 1) {
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'strand' + (light ? ' strand--light' : ''));
    svg.setAttribute('aria-hidden', 'true');
    const paths = [];
    for (let i = 0; i < count; i++) { const p = document.createElementNS(NS, 'path'); svg.appendChild(p); paths.push(p); }
    host.appendChild(svg);
    return { svg, paths };
  }

  /* Linha desenhada por stroke-dasharray: mede uma vez por refresh (DrawSVG fica na abertura) */
  function lineDraw(path) {
    const L = { p: 0, len: 1 };
    L.measure = () => { L.len = path.getTotalLength() || 1; L.apply(); };
    L.apply = () => { path.style.strokeDasharray = `${(L.p * L.len).toFixed(1)} ${(L.len + 2).toFixed(1)}`; };
    return L;
  }

  /* Lenis só no desktop; no celular a rolagem é nativa */
  let lenis = null;
  if (isDesk()) {
    loadScript('vendor/lenis.min.js').then(() => {
      if (!window.Lenis) return;
      lenis = new Lenis({ duration: 1.1, smoothWheel: true });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add((t) => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    }).catch(() => {});
  }
  $$('a[href^="#"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const id = a.getAttribute('href');
      const target = id.length > 1 && $(id);
      if (!target) return;
      e.preventDefault();
      if (lenis) lenis.scrollTo(target, { offset: id === '#topo' ? 0 : -40, duration: 1.3 });
      else target.scrollIntoView({ behavior: 'smooth' });
      if (id === '#conteudo' || id === '#topo') return;
      target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
    });
  });

  const fontsReady = Promise.race([
    document.fonts ? document.fonts.ready : Promise.resolve(),
    new Promise((r) => setTimeout(r, 1200)),
  ]);

  const yieldToMain = () => new Promise((r) => setTimeout(r, 0));
  fontsReady.then(async () => {
    const introDone = runIntro();
    initHero(introDone);
    await yieldToMain();
    initManifesto();
    await yieldToMain();
    initFoco();
    initProcesso();
    await yieldToMain();
    initRulerAndProgress();
    initAccordions();
    initPeriodAnimation();
    if (finePointer) { initCursor(); initMagnetic(); }
    await yieldToMain();
    initGenericReveals();
    await yieldToMain();
    ScrollTrigger.refresh();
  });

  /* =======================================================
     Abertura: símbolo da Alros se desenha e abre o hero (≤1,5 s)
     ======================================================= */
  function runIntro() {
    const intro = $('.intro');
    if (!intro || !root.classList.contains('intro-on')) { if (intro) intro.remove(); return Promise.resolve(); }
    const rays = $$('.intro__rays path', intro);
    const star = $('.intro__star', intro);
    return new Promise((resolve) => {
      const finish = () => { intro.remove(); root.classList.remove('intro-on'); resolve(); };
      const tl = gsap.timeline({ onComplete: finish });
      tl.fromTo(rays, { drawSVG: '0%' }, { drawSVG: '100%', duration: 0.5, stagger: 0.035, ease: 'power2.inOut' }, 0)
        .fromTo(star, { drawSVG: '0%', scale: 0.4, transformOrigin: '50% 50%' }, { drawSVG: '100%', scale: 1, duration: 0.4, ease: 'power2.out' }, 0.1)
        .to([...rays, star], { fillOpacity: 1, strokeOpacity: 0, duration: 0.25, ease: 'none' }, 0.55)
        .to('.intro__sym', { scale: 0.86, rotation: 22.5, duration: 0.35, ease: 'power3.in', transformOrigin: '50% 50%' }, 0.75)
        .to(intro, { yPercent: -100, duration: 0.5, ease: 'expo.inOut' }, 0.9);
      const skip = () => tl.progress(1);
      intro.addEventListener('pointerdown', skip, { once: true });
      window.addEventListener('keydown', skip, { once: true });
    });
  }

  /* =======================================================
     Hero
     ======================================================= */
  function initHero(introDone) {
    const hero = $('.hero');
    const title = $('.hero__title', hero);
    const frame = $('.hero__frame', hero);
    const img = $('img', frame);
    const scale = $('.hero__scale', hero);
    const caliper = $('.hero__caliper span', hero);
    const btn = $('.hero__actions .btn', hero);

    /* Linha da estratégia: nasce ao lado do botão */
    const { svg, paths: [path] } = makeStrand(hero);
    const dot = document.createElementNS(NS, 'circle');
    dot.setAttribute('class', 'strand__dot'); dot.setAttribute('r', '3.5');
    svg.appendChild(dot);
    const build = () => {
      const h = hero.getBoundingClientRect();
      const b = btn.getBoundingClientRect();
      const rx = railX() - h.left;
      const y0 = b.top - h.top + b.height / 2;
      const x0 = b.left - h.left - 12;
      const H = hero.offsetHeight;
      const r = Math.min(14, (x0 - rx) / 2);
      path.setAttribute('d', r > 4
        ? `M${x0} ${y0} H${rx + r} Q${rx} ${y0} ${rx} ${y0 + r} V${H}`
        : `M${rx} ${y0} V${H}`);
      dot.setAttribute('cx', r > 4 ? x0 : rx);
      dot.setAttribute('cy', y0);
    };
    const L = lineDraw(path);
    build(); L.measure();
    ScrollTrigger.addEventListener('refreshInit', () => { build(); L.measure(); });
    gsap.set(dot, { scale: 0, transformOrigin: '50% 50%' });

    const mm = gsap.matchMedia();

    /* Desktop: título letra a letra + profundidade com o mouse */
    mm.add(DESK, () => {
      const split = SplitText.create(title, { type: 'words,chars', mask: 'words' });
      gsap.set(split.chars, { yPercent: 110 });
      root.classList.remove('hero-pending');
      gsap.set(img, { scale: 1.08 });

      introDone.then(() => {
        const tl = gsap.timeline({ defaults: { ease: EASE } });
        tl.to(split.chars, { yPercent: 0, duration: 1.1, stagger: 0.016 }, 0)
          .from(img, { scale: 1.22, duration: 1.8 }, 0)
          .from(scale, { clipPath: 'inset(100% 0% 0% 0%)', duration: 1.4, ease: 'expo.inOut' }, 0.2)
          .from(caliper, { scaleX: 0, duration: 1.2, ease: 'expo.inOut' }, 0.4);
        birthLine(0.5);
      });

      if (!finePointer) return () => split.revert();
      gsap.set(frame, { transformPerspective: 1100 });
      const q = (el, prop) => gsap.quickTo(el, prop, { duration: 0.9, ease: 'power3.out' });
      const rx = q(frame, 'rotationX'), ry = q(frame, 'rotationY');
      const ix = q(img, 'x'), iy = q(img, 'y');
      const sx = q(scale, 'x'), sy = q(scale, 'y');
      const move = (e) => {
        const r = hero.getBoundingClientRect();
        const nx = (e.clientX - r.left) / r.width - 0.5;
        const ny = (e.clientY - r.top) / r.height - 0.5;
        ry(nx * 7); rx(-ny * 5); ix(-nx * 16); iy(-ny * 12); sx(nx * 14); sy(ny * 10);
        heroMouse.x = nx; heroMouse.y = ny;
      };
      const leave = () => { rx(0); ry(0); ix(0); iy(0); sx(0); sy(0); heroMouse.x = 0.15; heroMouse.y = -0.1; };
      hero.addEventListener('pointermove', move);
      hero.addEventListener('pointerleave', leave);
      return () => {
        hero.removeEventListener('pointermove', move);
        hero.removeEventListener('pointerleave', leave);
        split.revert();
      };
    });

    /* Celular: título já visível (LCP); só a linha nasce */
    mm.add(MOBILE, () => {
      root.classList.remove('hero-pending');
      introDone.then(() => birthLine(0.1));
    });

    function birthLine(delay) {
      gsap.to(dot, { scale: 1, duration: 0.5, delay, ease: 'back.out(3)' });
      gsap.fromTo(L, { p: 0 }, {
        p: 0.22, duration: 1.2, delay: delay + 0.1, ease: 'power3.inOut', onUpdate: L.apply,
        onComplete: () => {
          gsap.fromTo(L, { p: 0.22 }, {
            p: 1, ease: 'none', onUpdate: L.apply,
            scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom 60%', scrub: true },
          });
        },
      });
    }

    /* Three.js: luz suave no fundo, só desktop com mouse */
    window.addEventListener('load', () => idle(() => {
      if (!isDesk() || !finePointer) return;
      loadScript('vendor/three.min.js').then(() => initHeroGL(hero)).catch(() => {});
    }));
  }

  const heroMouse = { x: 0.15, y: -0.1 };
  function initHeroGL(hero) {
    if (!window.THREE) return;
    const canvas = $('.hero__gl', hero);
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, premultipliedAlpha: false, powerPreference: 'low-power' });
    } catch (e) { return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const uniforms = {
      uTime: { value: 0 },
      uMouse: { value: new THREE.Vector2(0.65, 0.55) },
      uAspect: { value: 1 },
    };
    const material = new THREE.ShaderMaterial({
      uniforms, transparent: true, depthWrite: false,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position, 1.0); }',
      fragmentShader: `
        precision mediump float;
        varying vec2 vUv;
        uniform float uTime; uniform vec2 uMouse; uniform float uAspect;
        float glow(vec2 p, vec2 c, float r){ float d = length(p - c); return exp(-d * d / (r * r)); }
        void main(){
          vec2 p = vec2(vUv.x * uAspect, vUv.y);
          float t = uTime * 0.05;
          vec2 c1 = vec2((0.74 + 0.05 * sin(t * 1.3)) * uAspect, 0.62 + 0.05 * cos(t * 1.1));
          vec2 c2 = vec2((0.18 + 0.06 * cos(t * 0.9)) * uAspect, 0.22 + 0.05 * sin(t * 1.4));
          vec2 m  = vec2(uMouse.x * uAspect, uMouse.y);
          float a = glow(p, c1, 0.55) * 0.55 + glow(p, c2, 0.42) * 0.32 + glow(p, m, 0.30) * 0.30;
          vec3 caramel = vec3(0.812, 0.722, 0.588);
          vec3 terra = vec3(0.824, 0.667, 0.580);
          vec3 col = mix(caramel, terra, 0.5 + 0.5 * sin(t * 2.0 + vUv.x * 2.0));
          float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
          gl_FragColor = vec4(col, clamp(a * 0.42 + grain * 0.025, 0.0, 1.0));
        }`,
    });
    scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material));
    const resize = () => {
      const w = hero.clientWidth, h = hero.clientHeight;
      renderer.setSize(w, h, false);
      uniforms.uAspect.value = w / h;
    };
    resize();
    window.addEventListener('resize', resize);
    let visible = true;
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(hero);
    const target = new THREE.Vector2();
    gsap.ticker.add((time) => {
      if (!visible) return;
      uniforms.uTime.value = time;
      target.set(0.5 + heroMouse.x, 0.5 - heroMouse.y);
      uniforms.uMouse.value.lerp(target, 0.04);
      renderer.render(scene, camera);
    });
    gsap.to(canvas, { opacity: 1, duration: 1.8, ease: 'power2.out' });
  }

  /* =======================================================
     Manifesto: palco fixo, frases em tela cheia,
     "estratégia" cresce e vira a transição
     ======================================================= */
  function initManifesto() {
    const sec = $('.manifesto');
    if (!sec) return;
    const stage = $('.manifesto__stage', sec);
    const fa = $('.manifesto__frame--a', sec);
    const fb = $('.manifesto__frame--b', sec);
    const key = $('.manifesto__key', sec);
    const burst = $('.manifesto__burst', sec);

    const mm = gsap.matchMedia();
    mm.add({ desk: DESK, mob: MOBILE }, (ctx) => {
      const { desk } = ctx.conditions;
      root.classList.add('m-pin');
      const sa = SplitText.create(fa, { type: 'words' });
      const sb = SplitText.create(fb, { type: 'words' });
      const others = sb.words.filter((w) => !key.contains(w));

      const { svg, paths: [path] } = makeStrand(stage, true);
      const L = lineDraw(path);
      const build = () => {
        const rx = railX() - stage.getBoundingClientRect().left;
        path.setAttribute('d', `M${rx} 0 V${stage.offsetHeight}`);
        L.measure();
      };
      build();
      ScrollTrigger.addEventListener('refreshInit', build);

      /* entrada firme: o palco "fecha a guarda" e assume a tela */
      gsap.fromTo(stage, { clipPath: 'inset(9% 5% 0% 5% round 28px)' }, {
        clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'power3.inOut',
        scrollTrigger: { trigger: sec, start: 'top bottom', end: 'top top', scrub: true },
      });
      gsap.fromTo(L, { p: 0 }, {
        p: 0.6, ease: 'none', onUpdate: L.apply,
        scrollTrigger: { trigger: sec, start: 'top 60%', end: 'top top', scrub: true },
      });

      gsap.set(sa.words, { opacity: 0.14 });
      gsap.set(sb.words, { opacity: 0.14 });
      gsap.set(fb, { autoAlpha: 0 });

      const keyOffset = () => {
        const k = key.getBoundingClientRect();
        const s = stage.getBoundingClientRect();
        return {
          x: s.left + s.width / 2 - (k.left + k.width / 2 - gsap.getProperty(key, 'x')),
          y: s.top + s.height / 2 - (k.top + k.height / 2 - gsap.getProperty(key, 'y')),
        };
      };
      const S = () => Math.min(desk ? 3.1 : 2.4, (window.innerWidth * 0.84) / key.offsetWidth);

      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: stage, start: 'top top', end: () => '+=' + window.innerHeight * (desk ? 3 : 2.3),
          pin: true, scrub: 0.5, invalidateOnRefresh: true, anticipatePin: 1,
        },
      });
      tl.fromTo(L, { p: 0.6 }, { p: 1, duration: 0.6, onUpdate: L.apply, immediateRender: false }, 0)
        .to(sa.words, { opacity: 1, stagger: 0.12, duration: 0.3 }, 0.05)
        .to(fa, { autoAlpha: 0, y: -50, duration: 0.45, ease: 'power2.in' }, 1.1)
        .set(fb, { autoAlpha: 1 }, 1.5)
        .to(sb.words, { opacity: 1, stagger: 0.09, duration: 0.25 }, 1.5)
        .to(others, { opacity: 0, y: -24, stagger: 0.02, duration: 0.35, ease: 'power2.in' }, 2.9)
        .to(key, {
          x: () => keyOffset().x, y: () => keyOffset().y, scale: () => S(),
          duration: 0.9, ease: 'power2.inOut',
        }, 3.15)
        /* finalização: a palavra vira a transição */
        .fromTo(burst, { clipPath: 'circle(0% at 50% 50%)' }, { clipPath: 'circle(80% at 50% 50%)', duration: 0.7, ease: 'power3.in' }, 3.95)
        .to(key, { color: '#2C3137', duration: 0.3 }, 4.25)
        .to(burst, { backgroundColor: '#F5EFE6', duration: 0.5 }, 4.7)
        .to(key, { autoAlpha: 0, scale: () => S() * 1.12, duration: 0.45, ease: 'power2.in' }, 4.75)
        .to(path, { stroke: '#B89B6E', duration: 0.3 }, 4.8)
        .to({}, { duration: 0.25 });

      return () => {
        ScrollTrigger.removeEventListener('refreshInit', build);
        svg.remove();
        sa.revert(); sb.revert();
        root.classList.remove('m-pin');
      };
    });
  }

  /* =======================================================
     Foco (etapa 2 refaz a seção): a linha atravessa
     ======================================================= */
  function initFoco() {
    const sec = $('.destino');
    if (!sec) return;
    const { paths: [path] } = makeStrand(sec);
    const L = lineDraw(path);
    const build = () => {
      const rx = railX() - sec.getBoundingClientRect().left;
      path.setAttribute('d', `M${rx} 0 V${sec.offsetHeight}`);
      L.measure();
    };
    build();
    ScrollTrigger.addEventListener('refreshInit', build);
    gsap.fromTo(L, { p: 0 }, {
      p: 1, ease: 'none', onUpdate: L.apply,
      scrollTrigger: { trigger: sec, start: 'top 60%', end: 'bottom 60%', scrub: true },
    });
  }

  /* =======================================================
     Processo: horizontal fixado no desktop, pilha no celular
     ======================================================= */
  function initProcesso() {
    const sec = $('.processo');
    if (!sec) return;
    const pin = $('.processo__pin', sec);
    const track = $('.processo__track', sec);
    const head = $('.processo__head', sec);
    const steps = $$('.step', sec);
    const markers = $$('.step__marker', sec);
    const stats = $('.stats', sec);

    const mm = gsap.matchMedia();

    mm.add(DESK, () => {
      root.classList.add('hpin');
      const { svg, paths: [p1, p2] } = makeStrand(track, false, 2);
      const geo = { m1x: 0, endTurn: 0, total: 1, horiz: 1, mx: [] };
      const dist = () => Math.max(0, track.scrollWidth - window.innerWidth);

      const build = () => {
        const t = track.getBoundingClientRect();
        const H = track.offsetHeight;
        const m = markers.map((el) => {
          const r = el.getBoundingClientRect();
          return { x: r.left - t.left + r.width / 2, y: r.top - t.top + r.height / 2 };
        });
        const ly = m[0].y;
        const statsLeft = stats.getBoundingClientRect().left - t.left;
        const r = 16;
        const endX = statsLeft + railX();
        geo.m1x = m[0].x;
        geo.endTurn = endX - r;
        geo.mx = m.map((p) => p.x);
        p1.setAttribute('d', `M${railX()} 0 V${ly - r} Q${railX()} ${ly} ${railX() + r} ${ly} H${geo.m1x}`);
        p2.setAttribute('d', `M${geo.m1x} ${ly} H${geo.endTurn} Q${endX} ${ly} ${endX} ${ly + r} V${H}`);
        geo.total = p2.getTotalLength();
        geo.horiz = geo.endTurn - geo.m1x;
        p2.style.strokeDasharray = `0 ${geo.total + 2}`;
      };
      const L1 = lineDraw(p1);
      const rebuild = () => { build(); L1.measure(); };
      rebuild();
      ScrollTrigger.addEventListener('refreshInit', rebuild);

      const lit = markers.map(() => false);
      gsap.set(steps, { opacity: 0.32 });
      const drawP2 = (p) => {
        const vw = window.innerWidth;
        const D = dist() || 1;
        const tipAt = vw * 0.56;
        const tip = tipAt + p * D;
        let drawn;
        if (tip <= geo.endTurn) drawn = Math.max(0, tip - geo.m1x);
        else {
          const pe = clamp((geo.endTurn - tipAt) / D, 0, 0.999);
          drawn = geo.horiz + ((p - pe) / (1 - pe)) * (geo.total - geo.horiz);
        }
        drawn = clamp(drawn, 0, geo.total);
        p2.style.strokeDasharray = `${drawn} ${geo.total + 2}`;
        geo.mx.forEach((x, i) => {
          const on = drawn >= x - geo.m1x - 1;
          if (on === lit[i]) return;
          lit[i] = on;
          markers[i].classList.toggle('is-on', on);
          gsap.to(steps[i], { opacity: on ? 1 : 0.32, duration: 0.5, ease: 'power2.out', overwrite: true });
          gsap.to(markers[i], { scale: on ? 1.45 : 1, backgroundColor: on ? '#B89B6E' : '#EDE4D7', duration: 0.45, ease: 'back.out(3)', overwrite: true });
        });
      };

      /* a linha entra pela trilha e desce até a primeira etapa */
      gsap.fromTo(L1, { p: 0 }, {
        p: 1, ease: 'none', onUpdate: L1.apply,
        scrollTrigger: { trigger: sec, start: 'top 60%', end: 'top top', scrub: true },
      });
      const split = SplitText.create($('.h2', head), { type: 'words', mask: 'words' });
      gsap.from(split.words, {
        yPercent: 110, duration: 1.1, ease: EASE, stagger: 0.05,
        scrollTrigger: { trigger: sec, start: 'top 65%', once: true },
      });
      gsap.from([$('.eyebrow', head), $('.muted', head)], {
        autoAlpha: 0, y: 24, duration: 1, ease: EASE, stagger: 0.1,
        scrollTrigger: { trigger: sec, start: 'top 65%', once: true },
      });

      gsap.to(track, {
        x: () => -dist(), ease: 'none',
        scrollTrigger: {
          trigger: pin, start: 'top top', end: () => '+=' + dist(),
          pin: true, scrub: 0.6, invalidateOnRefresh: true, anticipatePin: 1,
        },
        onUpdate() { drawP2(this.progress()); },
      });

      return () => {
        ScrollTrigger.removeEventListener('refreshInit', rebuild);
        svg.remove();
        split.revert();
        markers.forEach((m) => m.classList.remove('is-on'));
        root.classList.remove('hpin');
      };
    });

    mm.add(MOBILE, () => {
      const { svg, paths: [path] } = makeStrand(track);
      const L = lineDraw(path);
      const build = () => {
        const rx = railX() - track.getBoundingClientRect().left;
        path.setAttribute('d', `M${rx} 0 V${track.offsetHeight}`);
        L.measure();
      };
      build();
      ScrollTrigger.addEventListener('refreshInit', build);
      gsap.fromTo(L, { p: 0 }, {
        p: 1, ease: 'none', onUpdate: L.apply,
        scrollTrigger: { trigger: sec, start: 'top 60%', end: 'bottom 60%', scrub: true },
      });
      gsap.from(head.children, {
        autoAlpha: 0, y: 28, duration: 1, ease: EASE, stagger: 0.1,
        scrollTrigger: { trigger: head, start: 'top 85%', once: true },
      });
      steps.forEach((step, i) => {
        gsap.from(step, {
          autoAlpha: 0, y: 32, duration: 0.9, ease: EASE,
          scrollTrigger: { trigger: step, start: 'top 88%', once: true },
        });
        ScrollTrigger.create({
          trigger: step, start: 'top+=42 60%',
          onToggle: (self) => gsap.to(markers[i], {
            scale: self.isActive || self.progress > 0 ? 1.4 : 1,
            backgroundColor: self.isActive || self.progress > 0 ? '#B89B6E' : '#EDE4D7',
            duration: 0.4, ease: 'back.out(3)', overwrite: true,
          }),
          end: 'max',
        });
      });
      gsap.from(stats.children, {
        autoAlpha: 0, y: 28, duration: 0.9, ease: EASE, stagger: 0.1,
        scrollTrigger: { trigger: stats, start: 'top 88%', once: true },
      });
      return () => {
        ScrollTrigger.removeEventListener('refreshInit', build);
        svg.remove();
      };
    });
  }

  /* =======================================================
     Régua lateral (desktop) e barra de progresso (celular)
     ======================================================= */
  function initRulerAndProgress() {
    const pointer = $('.ruler__pointer');
    const label = $('.ruler__label');
    const ruler = $('.ruler');
    const bar = $('.progress');
    const barFill = $('.progress span');
    bar.classList.add('is-on');
    const setY = gsap.quickSetter(pointer, 'y', 'px');
    const setX = gsap.quickSetter(barFill, 'scaleX');
    ScrollTrigger.create({
      start: 0, end: 'max',
      onUpdate: (self) => {
        if (isDesk()) setY(self.progress * ruler.offsetHeight);
        else setX(self.progress);
      },
    });
    $$('[data-label]').forEach((sec) => {
      ScrollTrigger.create({
        trigger: sec, start: 'top 50%', end: 'bottom 50%',
        onToggle: (self) => { if (self.isActive) label.textContent = sec.dataset.label; },
      });
    });
  }

  /* =======================================================
     Revelações genéricas (seções da etapa 2)
     ======================================================= */
  function initGenericReveals() {
    $$('[data-reveal]').forEach((el) => {
      gsap.fromTo(el, { autoAlpha: 0, y: 40 }, {
        autoAlpha: 1, y: 0, duration: 1.2, ease: EASE,
        scrollTrigger: { trigger: el, start: 'top 88%', once: true },
      });
    });
    $$('[data-stagger]').forEach((group) => {
      gsap.fromTo(group.children, { autoAlpha: 0, y: 46 }, {
        autoAlpha: 1, y: 0, duration: 1.1, ease: EASE, stagger: 0.11,
        scrollTrigger: { trigger: group, start: 'top 85%', once: true },
      });
    });
    $$('[data-split]').forEach((el) => {
      const split = SplitText.create(el, { type: 'words', mask: 'words' });
      gsap.from(split.words, {
        yPercent: 110, duration: 1.2, ease: EASE, stagger: 0.05,
        scrollTrigger: { trigger: el, start: 'top 88%', once: true },
      });
    });
    $$('[data-mask]').forEach((fig) => {
      const img = $('img', fig);
      gsap.timeline({ scrollTrigger: { trigger: fig, start: 'top 82%', once: true } })
        .fromTo(fig, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.4, ease: 'expo.inOut' })
        .fromTo(img, { scale: 1.3 }, { scale: 1, duration: 2, ease: EASE }, 0);
    });
    $$('[data-parallax]').forEach((img) => {
      const box = img.closest('figure, .clinic__bg') || img.parentElement;
      gsap.fromTo(img, { yPercent: 0 }, {
        yPercent: parseFloat(img.dataset.parallax) || -8, ease: 'none',
        scrollTrigger: { trigger: box, start: 'top bottom', end: 'bottom top', scrub: true },
      });
    });
  }

  /* Troca de período (etapa 2 usa Flip nos cards) */
  function initPeriodAnimation() {
    onPeriodChange = (targets, swap) => {
      gsap.timeline()
        .to(targets, { yPercent: -60, opacity: 0, duration: 0.22, ease: 'power2.in', onComplete: swap })
        .fromTo(targets, { yPercent: 60, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.45, ease: EASE });
    };
  }

  /* =======================================================
     Accordions (FAQ e comparativo)
     ======================================================= */
  function initAccordions() {
    $$('.faq__item, .compare').forEach((det) => {
      const summary = $('summary', det);
      const body = $('.faq__body, .compare__body', det);
      summary.addEventListener('click', (e) => {
        e.preventDefault();
        if (det.open) {
          gsap.to(body, {
            height: 0, opacity: 0, duration: 0.55, ease: 'expo.inOut',
            onComplete: () => { det.open = false; gsap.set(body, { clearProps: 'all' }); ScrollTrigger.refresh(); },
          });
        } else {
          if (det.classList.contains('faq__item')) {
            $$('.faq__item[open]').forEach((o) => o !== det && $('summary', o).click());
          }
          det.open = true;
          gsap.fromTo(body, { height: 0, opacity: 0 }, {
            height: 'auto', opacity: 1, duration: 0.75, ease: EASE,
            onComplete: () => { gsap.set(body, { clearProps: 'height' }); ScrollTrigger.refresh(); },
          });
        }
      });
    });
  }
  function initAccordionsBasic() { /* <details> nativo já funciona sem JS */ }

  /* =======================================================
     Desktop: cursor e botões magnéticos
     ======================================================= */
  function initCursor() {
    const mm = gsap.matchMedia();
    mm.add(DESK, () => {
      const cursor = $('.cursor');
      const dot = $('.cursor__dot', cursor);
      const ring = $('.cursor__ring', cursor);
      root.classList.add('has-cursor');
      gsap.set([dot, ring], { x: -100, y: -100 });
      const dx = gsap.quickTo(dot, 'x', { duration: 0.12, ease: 'power3' });
      const dy = gsap.quickTo(dot, 'y', { duration: 0.12, ease: 'power3' });
      const rx = gsap.quickTo(ring, 'x', { duration: 0.5, ease: 'power3' });
      const ry = gsap.quickTo(ring, 'y', { duration: 0.5, ease: 'power3' });
      const move = (e) => { dx(e.clientX); dy(e.clientY); rx(e.clientX); ry(e.clientY); };
      const over = (e) => {
        const hit = e.target.closest('a, button, summary, [role="radio"]');
        gsap.to(ring, { scale: hit ? 1.7 : 1, duration: 0.45, ease: 'power3.out', overwrite: 'auto' });
        gsap.to(dot, { scale: hit ? 0 : 1, duration: 0.3, overwrite: 'auto' });
      };
      const down = () => gsap.to(ring, { scale: 0.8, duration: 0.2, overwrite: 'auto' });
      const up = (e) => over(e);
      const hide = () => gsap.to(cursor, { opacity: 0, duration: 0.3 });
      const show = () => gsap.to(cursor, { opacity: 1, duration: 0.3 });
      window.addEventListener('pointermove', move);
      document.addEventListener('pointerover', over);
      window.addEventListener('pointerdown', down);
      window.addEventListener('pointerup', up);
      document.documentElement.addEventListener('pointerleave', hide);
      document.documentElement.addEventListener('pointerenter', show);
      return () => {
        root.classList.remove('has-cursor');
        window.removeEventListener('pointermove', move);
        document.removeEventListener('pointerover', over);
        window.removeEventListener('pointerdown', down);
        window.removeEventListener('pointerup', up);
        document.documentElement.removeEventListener('pointerleave', hide);
        document.documentElement.removeEventListener('pointerenter', show);
      };
    });
  }

  function initMagnetic() {
    $$('.btn').forEach((btn) => {
      const xTo = gsap.quickTo(btn, 'x', { duration: 0.6, ease: 'power3.out' });
      const yTo = gsap.quickTo(btn, 'y', { duration: 0.6, ease: 'power3.out' });
      btn.addEventListener('pointermove', (e) => {
        const r = btn.getBoundingClientRect();
        xTo((e.clientX - r.left - r.width / 2) * 0.2);
        yTo((e.clientY - r.top - r.height / 2) * 0.3);
      });
      btn.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
    });
  }
})();
