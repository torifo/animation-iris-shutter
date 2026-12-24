/* ────────────────────────────────────────────
   A·Tr · Iris Shutter
   - 羽根は SVG の面。縁の支点で回り、囲まれて残った所が絞りの穴になる
   - 閉じる → swap → 開く：el._iris.transition(swap)
   - 一点だけを残して絞る：el._iris.spot(node)
   - 作品一覧：横になぞる・絵を押す・札・PREV / NEXT・← →
   ──────────────────────────────────────────── */

(() => {
  const NS = 'http://www.w3.org/2000/svg';
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const wait = (ms) => new Promise((done) => setTimeout(done, ms));
  const PIVOT = 106;   // 羽根の支点。中心からいちばん遠い角までを 100 とした長さ（style.css の transform-origin と同じ値）

  // ════════════ 絞り ════════════
  function createIris(root) {
    const target = root.querySelector('[data-iris-target]');
    if (!target || root._iris) return;

    const num = (key, base, min, max) => {
      const n = parseInt(root.dataset[key], 10);
      return Number.isNaN(n) ? base : Math.min(max, Math.max(min, n));
    };
    const blades  = num('irisBlades', 6, 3, 12);
    const closeMs = num('irisClose', 440, 80, 2000);
    const holdMs  = num('irisHold', 120, 0, 1200);
    const openMs  = num('irisOpen', 520, 80, 2000);
    const lag     = Math.min(num('irisStagger', 12, 0, 200), Math.min(closeMs, openMs) / blades);   // 遅れを足しても総時間に収める

    // 羽根 1 枚＝縁の支点で回る広い面。全部の面に囲まれた残りが、多角形の穴になる。
    // 面を描き終えてから縁の光を重ねる（最後の 1 枚だけが上に乗って見えるのを防ぐ）
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'iris-svg');
    svg.setAttribute('aria-hidden', 'true');
    const ring = (shape) => Array.from({ length: blades }, (_, i) =>
      `<g transform="rotate(${(360 / blades) * i})"><g class="blade">${shape}</g></g>`).join('');
    svg.innerHTML = '<g>' + ring('<path class="leaf" d="M-999 0H999V999H-999Z"/>')
      + ring('<path class="sheen" d="M0 0H999V158Z"/><path class="edge" d="M0 0H999"/>')
      + '<circle class="dot" r="2.2"/></g>';
    const lens = svg.firstChild;   // 羽根の全部。置き場所と大きさは aim() が決める
    svg.querySelectorAll('.blade').forEach((b, i) => b.style.setProperty('--iris-dly', `${(i % blades) * lag}ms`));

    let state, pos, turnNo = 0, x = 0, y = 0, r = 0;
    const set = (s) => { state = s; root.setAttribute('data-iris-state', s); };

    // p：0 で開き切り、1 で閉じ切り。穴の半径が p に比例して縮む
    const turn = (p) => {
      pos = p;
      svg.style.setProperty('--iris-a', `${-Math.asin(((1 - p) * 100) / PIVOT)}rad`);
    };

    // 残りの角度に合った長さで回し、全部の羽根が止まるまで待つ
    const run = (p, ms) => {
      const span = Math.max(0.4, Math.abs(p - pos)) * ms;
      svg.style.setProperty('--iris-d', `${Math.max(80, span - lag * (blades - 1))}ms`);
      turn(p);
      return Promise.allSettled(svg.getAnimations({ subtree: true }).map((a) => a.finished));
    };

    // 絞りの中心と大きさを決める。測るのは動き始めの 1 回だけ。
    // 閉じるときは画面に見えている所を測る（画面より高い枠でも、すぐ羽根が見える）。開くとき（whole）は枠の全部を測る
    function aim(whole, at) {
      const f = target.getBoundingClientRect();
      const top = Math.max(0, -f.top), end = Math.min(f.height, window.innerHeight - f.top), seen = end > top;
      if (at) [x, y] = [at.x - f.left, at.y - f.top];
      else if (!whole || y < top || y > end) [x, y] = [f.width / 2, seen ? (top + end) / 2 : f.height / 2];
      const [a, b] = whole || !seen ? [0, f.height] : [top, end];
      r = Math.hypot(Math.max(x, f.width - x), Math.max(y - a, b - y));
      lens.setAttribute('transform', `translate(${x} ${y}) scale(${r / 100})`);
    }

    async function open(no = ++turnNo) {
      set('opening');
      await run(0, openMs);
      if (no !== turnNo) return false;
      set('open');
      return true;
    }

    // 閉じる → swap → 開く。途中でもう一度呼ばれたら、あとの swap だけを使う（前の回は false で終わる）
    async function transition(swap, at) {
      const change = async () => { try { await swap?.(); } catch (err) { console.error(err); } };   // 失敗しても閉じたままにしない
      if (reduce.matches || document.hidden) { await change(); return true; }
      const no = ++turnNo;
      if (state === 'open') aim(false, at);
      set('closing');
      await run(1, closeMs);
      if (no !== turnNo) return false;
      set('closed');
      lens.lastChild.animate({ scale: [0, 1.4, 2.4], opacity: [1, 0.7, 0] }, { duration: holdMs + 160, easing: 'ease-out' });
      await change();
      await wait(holdMs);
      if (no !== turnNo) return false;
      aim(true);
      return open(no);
    }

    // node のまわりだけを残して絞り、ひと呼吸おいて開く
    async function spot(node, ms = 900) {
      if (state !== 'open' || reduce.matches) return;
      const no = ++turnNo, b = node.getBoundingClientRect();
      aim(false, { x: b.left + b.width / 2, y: b.top + b.height / 2 });
      set('spot');
      await run(1 - Math.min(0.95, (Math.hypot(b.width, b.height) / 2 + 14) / r), closeMs);
      await wait(ms);
      if (no === turnNo) await open(no);
    }

    // 指に付けて閉じる（p は 0〜1）。離したら release() で戻すか、transition() で最後まで閉じる
    function scrub(p) {
      if (reduce.matches) return;
      if (state === 'open') { turnNo++; aim(false); set('drag'); }
      if (state === 'drag') turn(Math.min(1, p));
    }
    const release = () => { if (state === 'drag') open(); };

    root._iris = { get busy() { return state !== 'open'; }, transition, spot, scrub, release };

    // 画面の中ほどまで来ているか
    const near = (f) => f.top < window.innerHeight * 0.6 && f.bottom > window.innerHeight * 0.4;
    const f = target.getBoundingClientRect(), ready = reduce.matches || near(f);
    turn(ready ? 0 : 1);
    set(ready ? 'open' : 'closed');
    target.append(svg);
    if (ready) { transition(); return; }   // はじめから見えているときは、いちど閉じて開く

    // 画面の外にあるうちに閉じて待ち、入ってきたら 1 回だけ開いて見せる
    const place = (f) => aim(true, { x: f.left + f.width / 2, y: Math.max(0, f.top) + Math.min(f.height / 2, window.innerHeight * 0.2) });
    place(f);
    const io = new IntersectionObserver((list) => {
      const e = list.at(-1);
      if (turnNo) return io.disconnect();   // 先に transition() が呼ばれていたら任せる
      // 頁の終わりにある背の低い枠は中ほどまで来ないので、全部見えたら開く
      if (!e.isIntersecting || !(near(e.boundingClientRect) || e.intersectionRatio > 0.98)) return;
      io.disconnect();
      place(e.boundingClientRect);
      open();
    }, { threshold: [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1] });
    io.observe(target);
  }

  // ════════════ 作品一覧 ════════════
  const reels = [];

  function createReel(root) {
    const iris = root._iris;
    const frame = root.querySelector('[data-iris-target]');
    const films = [...root.querySelectorAll('[data-film]')];
    if (!iris || films.length < 2 || reels.some((a) => a.root === root)) return;

    const thumbs = [...root.querySelectorAll('[data-film-idx]')];
    const titles = films.map((f) => f.querySelector('[data-reveal]'));
    const names = titles.map((t) => (t ? splitTitle(t) : ''));
    let idx = Math.max(0, films.findIndex((f) => f.classList.contains('is-active')));   // 選んでいる 1 本
    let shown = idx;                                                                    // いま枠に映っている 1 本

    const put = (sel, text) => { const el = root.querySelector(sel); if (el) el.textContent = text; };
    function mark() {
      put('[data-counter-current]', String(idx + 1).padStart(2, '0'));
      put('[data-counter-total]', String(films.length).padStart(2, '0'));
      put('[data-counter-title]', ` ${names[idx]}`);
      root.querySelector('[data-progress-bar]')?.style.setProperty('--rp', (idx + 1) / films.length);
      thumbs.forEach((t) => t.setAttribute('aria-current', Number(t.dataset.filmIdx) === idx));
    }

    // 閉じ切ったところで fn。絵が画面の上へ出ていたら、閉じている間に枠の頭へ戻す
    function change(fn, at) {
      const f = frame.getBoundingClientRect(), lost = f.top < -f.height / 2;
      iris.transition(() => {
        fn();
        if (lost) frame.scrollIntoView({ block: 'start', behavior: 'instant' });
      }, at);
    }

    function go(n, at) {
      n = (n + films.length) % films.length;
      if (n === idx) return;
      idx = n;
      mark();   // 数字と札は、閉じ切るのを待たずに替える
      change(() => {
        const held = films[shown].contains(document.activeElement);
        films[shown].classList.remove('is-active', 'is-playing');
        films[idx].classList.add('is-active');
        shown = idx;
        if (held && titles[idx]) { titles[idx].tabIndex = -1; titles[idx].focus({ preventScroll: true }); }   // 隠れた作品にいた選択を、次の題名へ移す
      }, at);
    }

    // ── 横になぞる：指の動きに合わせて羽根が閉じ、離した所でめくるか戻すかを決める
    let drag = null, moved = false;
    frame.addEventListener('pointerdown', (e) => {
      moved = false;
      if (!e.isPrimary || e.button > 0) return;
      if (e.pointerType === 'mouse' && !e.target.closest('.film-visual')) return;   // マウスは絵の上だけ。文字は選べるまま
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, live: !iris.busy };
    });
    frame.addEventListener('pointermove', (e) => {
      if (drag?.id !== e.pointerId) return;
      const dx = Math.abs(e.clientX - drag.x);
      if (!moved) {
        if (dx < 8 || dx < Math.abs(e.clientY - drag.y)) return;
        moved = true;
        drag.reach = Math.min(280, frame.clientWidth * 0.6);
        frame.setPointerCapture(e.pointerId);
      }
      if (drag.live) iris.scrub(dx / drag.reach);
    });
    const drop = (e) => {
      if (drag?.id !== e.pointerId) return;
      const { x, t, reach, live } = drag, dx = e.clientX - x, far = Math.abs(dx);
      drag = null;
      if (!moved) return;
      const quick = far > 24 && far / (e.timeStamp - t) > 0.4;
      if (e.type === 'pointerup' && (far > reach * 0.35 || quick)) go(idx - Math.sign(dx));
      else if (live) iris.release();
    };
    frame.addEventListener('pointerup', drop);
    frame.addEventListener('pointercancel', drop);

    // ── 押す：札・PREV / NEXT・作品の中のボタン・絵
    root.addEventListener('click', (e) => {
      const on = (sel) => e.target.closest(sel);
      let b;
      if ((b = on('[data-film-idx]'))) go(Number(b.dataset.filmIdx));
      else if (on('[data-iris-prev]')) go(idx - 1);
      else if (on('[data-iris-next]')) go(idx + 1);
      else if ((b = on('[data-iris-toggle]'))) change(() => b.closest('[data-film]').classList.toggle(b.dataset.irisToggle));
      else if ((b = on('[data-iris-spot]'))) {
        const node = b.closest('[data-film]').querySelector(b.dataset.irisSpot);
        node.tabIndex = -1;
        node.focus({ preventScroll: true });
        node.scrollIntoView({ block: 'nearest', behavior: 'instant' });
        iris.spot(node);
      }
      else if (!moved && on('.film-visual')) go(idx + 1, { x: e.clientX, y: e.clientY });   // 押した所へ向かって閉じる
    });

    // 予告編が終わったら、止まった絵に戻す
    root.addEventListener('animationend', (e) => {
      if (e.animationName === 'reel-trailer') e.target.closest('[data-film]').classList.remove('is-playing');
    });

    mark();
    reels.push({ root, step: (d) => go(idx + d) });
  }

  // 題名を 1 文字ずつの span にする。英単語の途中では折れず、読み上げは元の文のまま。戻り値は元の文
  function splitTitle(el) {
    const name = el.textContent.replace(/\s+/g, ' ').trim();
    let i = 0;
    const span = (cls, ...inner) => {
      const s = document.createElement('span');
      s.className = cls;
      s.append(...inner);
      return s;
    };
    for (const node of [...el.childNodes]) {
      if (node.nodeType !== Node.TEXT_NODE) continue;
      node.replaceWith(...node.data.split(/(\s+)/).map((word) => {
        if (!word.trim()) return word && ' ';
        const w = span(/\w/.test(word) ? 'w' : '', ...[...word].map((c) => {
          const ch = span('ch', c);
          ch.style.setProperty('--i', i++);
          return ch;
        }));
        w.setAttribute('aria-hidden', 'true');
        return w;
      }));
    }
    el.setAttribute('aria-label', name);
    return name;
  }

  // ← →：選んでいる場所が一覧の中ならその一覧を、どこも選んでいなければ画面に見えている一覧を送る
  document.addEventListener('keydown', (e) => {
    const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!d || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (e.target.closest('input,textarea,select,[contenteditable]')) return;
    const here = reels.find(({ root }) => {
      if (e.target !== document.body) return root.contains(e.target);
      const r = root.getBoundingClientRect();
      return r.top < window.innerHeight * 0.6 && r.bottom > window.innerHeight * 0.4;
    });
    if (!here) return;
    e.preventDefault();
    here.step(d);
  });

  // ════════════ boot ════════════
  function boot() {
    document.querySelectorAll('[data-iris]').forEach((root) => {
      createIris(root);
      createReel(root);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();
