/* ============================================================
   محرّك الخريطة — يُستخدم في صفحة الخريطة وفي لوحة المشروع
   FestivalMap.mount(element, options)
   options: {height, panel, layers, deepLink, compact}
   ============================================================ */
(function () {
  var PLAN_W = 1985, PLAN_H = 3575, SAT_W = 1200, SAT_H = 675;
  var CONF = { confirmed: 'مؤكد', approx: 'تقريبي', unknown: 'غير محدد' };
  var CONFCLS = { confirmed: 'c', approx: 'a', unknown: 'u' };
  var pinsPromise = null;

  function fmt(n) { return Number(n).toLocaleString('en-US'); }

  function loadPins() {
    if (!pinsPromise) {
      pinsPromise = fetch('pins4.json?ts=' + Date.now(), { cache: 'no-store' })
        .then(function (r) { return r.json(); });
    }
    return pinsPromise;
  }

  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }

  function mount(root, opts) {
    opts = opts || {};
    var state = {
      layer: 'plan', s: 1, tx: 0, ty: 0,
      items: [], selected: null, filter: 'all', query: '',
      ready: false
    };

    var shell = el('div', 'mapshell' + (opts.panel ? ' with-panel' : ''));
    var mapCard = el('div', 'card map-card');
    var tools = el('div', 'map-tools');

    if (opts.layers !== false) {
      var seg = el('div', 'seg');
      seg.innerHTML =
        '<button data-layer="plan" class="on">مخطط الموقع</button>' +
        '<button data-layer="sat">صورة الأقمار الصناعية</button>';
      tools.appendChild(seg);
    }
    var zoomWrap = el('div', '', '');
    zoomWrap.style.cssText = 'display:flex;gap:6px';
    zoomWrap.innerHTML =
      '<button class="zbtn" data-z="in" title="تكبير">+</button>' +
      '<button class="zbtn" data-z="out" title="تصغير">−</button>' +
      '<button class="zbtn" data-z="fit" title="ملاءمة" style="width:auto;padding:0 10px;font-size:11.5px">ملاءمة</button>';
    tools.appendChild(zoomWrap);
    var countsEl = el('div', 'map-counts');
    countsEl.innerHTML =
      '<span class="k"><i style="background:#1f7a4d"></i>مؤكد <b data-c="confirmed">0</b></span>' +
      '<span class="k"><i style="background:#f0b429"></i>تقريبي <b data-c="approx">0</b></span>' +
      '<span class="k"><i style="background:#9aa3ab"></i>غير محدد <b data-c="unknown">0</b></span>';
    tools.appendChild(countsEl);

    var vp = el('div', 'map-vp');
    if (opts.height) vp.style.setProperty('--map-h', opts.height);
    var stage = el('div', 'map-stage');
    var planImg = el('img');
    planImg.src = 'map.jpg';
    planImg.alt = 'مخطط موقع المهرجان';
    var satImg = el('img');
    satImg.src = 'satellite-v2.jpg';
    satImg.alt = 'صورة الأقمار الصناعية لموقع المهرجان — النسخة المصححة الألوان';
    satImg.style.display = 'none';
    var pinLayer = el('div', 'pin-layer');
    stage.appendChild(planImg); stage.appendChild(satImg); stage.appendChild(pinLayer);
    var hint = el('div', 'map-hint',
      'الصورة الفضائية معروضة كطبقة مرجعية فقط — لا توجد نقاط ربط تربطها بالمخطط، لذلك لا تُعرض الدبابيس عليها.');
    var popup = el('div', 'map-popup');
    vp.appendChild(stage); vp.appendChild(hint); vp.appendChild(popup);

    var legend = el('div', 'map-legend');
    legend.innerHTML =
      '<span class="k"><i style="background:#1f7a4d"></i>مؤكد: الاسم يطابق منطقة في مفتاح المخطط</span>' +
      '<span class="k"><i style="background:#f0b429"></i>تقريبي: الموضع مُستنتج من الاسم أو القسم</span>' +
      '<span class="k"><i style="background:#9aa3ab"></i>غير محدد: لا يوجد ما يحدد الموقع</span>' +
      '<span class="sp">اسحب للتحريك · قرّب بعجلة الفأرة أو بإصبعين</span>';

    mapCard.appendChild(tools); mapCard.appendChild(vp); mapCard.appendChild(legend);
    shell.appendChild(mapCard);

    var listEl = null, listCountEl = null, searchEl = null, filtersEl = null;
    if (opts.panel) {
      var panel = el('aside', 'card map-panel');
      panel.innerHTML =
        '<div class="ph"><span>بنود المشروع 4</span><span style="font-size:11.4px;color:var(--muted)" data-lc></span></div>' +
        '<div class="ps"><input type="search" placeholder="ابحث باسم البند أو رقمه…" data-q></div>' +
        '<div class="pf" data-f>' +
        '<button class="on" data-filter="all">الكل</button>' +
        '<button data-filter="confirmed">مؤكد</button>' +
        '<button data-filter="approx">تقريبي</button>' +
        '<button data-filter="unknown">غير محدد</button>' +
        '</div>' +
        '<div class="pl" data-list></div>';
      shell.appendChild(panel);
      listEl = panel.querySelector('[data-list]');
      listCountEl = panel.querySelector('[data-lc]');
      searchEl = panel.querySelector('[data-q]');
      filtersEl = panel.querySelector('[data-f]');
    }
    root.appendChild(shell);

    /* ---------- تحويل العرض ---------- */
    function dims() { return state.layer === 'plan' ? { w: PLAN_W, h: PLAN_H } : { w: SAT_W, h: SAT_H }; }
    function apply() {
      stage.style.transform = 'translate(' + state.tx + 'px,' + state.ty + 'px) scale(' + state.s + ')';
      stage.style.setProperty('--k', (1 / state.s).toFixed(4));
      vp.classList.toggle('zoomed', state.s > (state.layer === 'plan' ? 0.5 : 0.6));
    }
    function fitContain() {
      var d = dims(), vw = vp.clientWidth, vh = vp.clientHeight;
      state.s = Math.min(vw / d.w, vh / d.h) * 0.98;
      state.tx = (vw - d.w * state.s) / 2;
      state.ty = (vh - d.h * state.s) / 2;
      apply();
    }
    function fitCover() {
      var d = dims(), vw = vp.clientWidth, vh = vp.clientHeight;
      state.s = Math.max(vw / d.w, vh / d.h);
      state.tx = (vw - d.w * state.s) / 2;
      state.ty = (vh - d.h * state.s) / 2;
      apply();
    }
    function fit() { if (state.layer === 'sat') fitCover(); else fitContain(); }
    function zoomAt(px, py, f) {
      var ns = Math.max(0.05, Math.min(9, state.s * f));
      state.tx = px - (px - state.tx) * (ns / state.s);
      state.ty = py - (py - state.ty) * (ns / state.s);
      state.s = ns; apply();
    }
    function centerZoom(f) { zoomAt(vp.clientWidth / 2, vp.clientHeight / 2, f); }

    /* ---------- السحب والتقريب ---------- */
    var pts = new Map(), startDist = 0, startScale = 1, startMid = null, startTx = 0, startTy = 0, moved = 0, downAt = 0, tapStart = null;
    vp.addEventListener('pointerdown', function (e) {
      vp.setPointerCapture(e.pointerId);
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 1) {
        moved = 0; downAt = Date.now(); tapStart = { x: e.clientX, y: e.clientY };
        startTx = state.tx; startTy = state.ty; vp.classList.add('grabbing');
      } else if (pts.size === 2) {
        var a = [], it = pts.values(); a.push(it.next().value, it.next().value);
        startDist = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y);
        startScale = state.s;
        startMid = { x: (a[0].x + a[1].x) / 2, y: (a[0].y + a[1].y) / 2 };
        startTx = state.tx; startTy = state.ty;
      }
    });
    vp.addEventListener('pointermove', function (e) {
      if (!pts.has(e.pointerId)) return;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 1) {
        var dx = e.clientX - tapStart.x, dy = e.clientY - tapStart.y;
        moved = Math.max(moved, Math.hypot(dx, dy));
        state.tx = startTx + dx; state.ty = startTy + dy; apply();
      } else if (pts.size === 2) {
        var a = [], it = pts.values(); a.push(it.next().value, it.next().value);
        var dist = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y);
        var mid = { x: (a[0].x + a[1].x) / 2, y: (a[0].y + a[1].y) / 2 };
        var rect = vp.getBoundingClientRect();
        var ns = Math.max(0.05, Math.min(9, startScale * (dist / (startDist || dist))));
        var k = ns / startScale;
        state.tx = (mid.x - rect.left) - ((startMid.x - rect.left) - startTx) * k;
        state.ty = (mid.y - rect.top) - ((startMid.y - rect.top) - startTy) * k;
        state.s = ns; moved = 99; apply();
      }
    });
    function endPointer(e) {
      if (!pts.has(e.pointerId)) return;
      var wasSingle = pts.size === 1;
      pts.delete(e.pointerId);
      if (pts.size === 0) {
        vp.classList.remove('grabbing');
        if (wasSingle && moved < 9 && Date.now() - downAt < 700) closePopup();
      }
    }
    vp.addEventListener('pointerup', endPointer);
    vp.addEventListener('pointercancel', function (e) { pts.delete(e.pointerId); vp.classList.remove('grabbing'); });
    vp.addEventListener('wheel', function (e) {
      e.preventDefault();
      var r = vp.getBoundingClientRect();
      zoomAt(e.clientX - r.left, e.clientY - r.top, e.deltaY < 0 ? 1.12 : 0.89);
    }, { passive: false });
    vp.addEventListener('dblclick', function (e) {
      var r = vp.getBoundingClientRect();
      zoomAt(e.clientX - r.left, e.clientY - r.top, 1.6);
    });
    window.addEventListener('resize', function () { if (state.ready) fit(); });

    /* ---------- الطبقات ---------- */
    function setLayer(l) {
      state.layer = l;
      var d = dims();
      stage.style.width = d.w + 'px';
      stage.style.height = d.h + 'px';
      planImg.style.display = l === 'plan' ? 'block' : 'none';
      satImg.style.display = l === 'sat' ? 'block' : 'none';
      pinLayer.style.display = l === 'plan' ? 'block' : 'none';
      hint.classList.toggle('show', l === 'sat');
      var btns = tools.querySelectorAll('[data-layer]');
      for (var i = 0; i < btns.length; i++) btns[i].classList.toggle('on', btns[i].getAttribute('data-layer') === l);
      fit(); drawPins();
      if (l !== 'plan') closePopup();
    }

    function placed(it) { return it.confidence !== 'unknown' && it.x != null; }

    function drawPins() {
      pinLayer.innerHTML = '';
      if (state.layer !== 'plan') return;
      state.items.forEach(function (it) {
        if (!placed(it)) return;
        var p = el('div', 'pin ' + (it.confidence === 'confirmed' ? 'cf' : 'ap') + (state.selected === it.no ? ' sel' : ''));
        p.style.left = (it.x * PLAN_W) + 'px';
        p.style.top = (it.y * PLAN_H) + 'px';
        p.innerHTML = '<div class="dot">' + it.no + '</div><div class="lbl">' + CONF[it.confidence] + '</div>';
        p.addEventListener('click', function (ev) { ev.stopPropagation(); select(it.no, false); });
        pinLayer.appendChild(p);
      });
    }

    function renderList() {
      if (!listEl) return;
      var rows = state.items.filter(function (it) {
        if (state.query && !(it.name.indexOf(state.query) > -1 || String(it.no) === state.query)) return false;
        if (state.filter !== 'all' && it.confidence !== state.filter) return false;
        return true;
      });
      listEl.innerHTML = '';
      if (!rows.length) { listEl.innerHTML = '<div class="empty-state" style="margin:12px"><div class="et">لا بنود مطابقة</div></div>'; }
      rows.forEach(function (it) {
        var d = el('div', 'map-item' + (placed(it) ? ' placed' : '') + (it.no === state.selected ? ' on' : ''));
        d.innerHTML = '<div class="n">' + it.no + '</div><div><div class="nm2">' + it.name + '</div>' +
          '<div class="mt2"><span class="conf ' + CONFCLS[it.confidence] + '">' + CONF[it.confidence] + '</span>' +
          (it.area ? ' · ' + it.area : ' · بلا موقع على المخطط') + '</div></div>';
        d.addEventListener('click', function () { select(it.no, true); });
        listEl.appendChild(d);
      });
      if (listCountEl) listCountEl.textContent = rows.length + ' من ' + state.items.length;
    }

    function counts() {
      var c = { confirmed: 0, approx: 0, unknown: 0 };
      state.items.forEach(function (i) { c[i.confidence]++; });
      ['confirmed', 'approx', 'unknown'].forEach(function (k) {
        var b = countsEl.querySelector('[data-c="' + k + '"]');
        if (b) b.textContent = c[k];
      });
    }

    function closePopup() { popup.className = 'map-popup'; }

    function select(no, center) {
      state.selected = no;
      var it = null;
      for (var i = 0; i < state.items.length; i++) if (state.items[i].no === no) it = state.items[i];
      if (!it) return;
      renderList(); drawPins();
      if (state.layer !== 'plan') setLayer('plan');
      if (placed(it) && center) {
        state.s = Math.max(state.s, Math.min(0.85, vp.clientWidth / (PLAN_W * 2.4)));
        state.tx = vp.clientWidth / 2 - it.x * PLAN_W * state.s;
        state.ty = vp.clientHeight / 2 - it.y * PLAN_H * state.s;
        apply();
      }
      popup.className = 'map-popup show';
      popup.innerHTML =
        '<div class="pn">' + it.no + ' · ' + it.name + '</div>' +
        '<div class="pm">' + it.section + '</div>' +
        '<div class="pg">' +
        '<div><span>الكمية:</span> ' + it.qty + ' ' + it.unit + '</div>' +
        '<div><span>السعر:</span> ' + fmt(it.price) + ' ر.س</div>' +
        '<div><span>الموقع:</span> ' + (it.area ? it.area : 'غير محدد') + '</div>' +
        '<div><span>درجة الثقة:</span> ' + CONF[it.confidence] + '</div>' +
        '</div>' +
        '<div class="pw">' + it.why + '</div>' +
        '<a href="item.html?p=4&i=' + it.no + '">بطاقة البند الكاملة ←</a>';
      if (opts.onSelect) opts.onSelect(it);
    }

    /* ---------- ربط الأدوات ---------- */
    var zbtns = tools.querySelectorAll('[data-z]');
    for (var i = 0; i < zbtns.length; i++) {
      zbtns[i].addEventListener('click', function () {
        var z = this.getAttribute('data-z');
        if (z === 'in') centerZoom(1.4);
        else if (z === 'out') centerZoom(0.71);
        else fit();
      });
    }
    var lbtns = tools.querySelectorAll('[data-layer]');
    for (var j = 0; j < lbtns.length; j++) {
      lbtns[j].addEventListener('click', function () { setLayer(this.getAttribute('data-layer')); });
    }
    if (searchEl) searchEl.addEventListener('input', function () { state.query = this.value.trim(); renderList(); });
    if (filtersEl) {
      var fbtns = filtersEl.querySelectorAll('button');
      for (var k = 0; k < fbtns.length; k++) {
        fbtns[k].addEventListener('click', function () {
          for (var m = 0; m < fbtns.length; m++) fbtns[m].classList.remove('on');
          this.classList.add('on');
          state.filter = this.getAttribute('data-filter');
          renderList();
        });
      }
    }

    /* ---------- التحميل ---------- */
    loadPins().then(function (j) {
      state.items = Object.keys(j.items).map(function (k) { return j.items[k]; })
        .sort(function (a, b) { return a.no - b.no; });
      state.ready = true;
      counts(); renderList(); setLayer('plan');
      if (opts.deepLink) {
        var p = new URLSearchParams(location.search).get('i');
        if (p) select(parseInt(p, 10), true);
      }
    }).catch(function () {
      root.innerHTML = '<div class="card pad"><div class="empty-state"><div class="et">تعذر تحميل بيانات المواقع</div>' +
        '<div class="es">ملف pins4.json لم يُقرأ. أعد تحميل الصفحة.</div></div></div>';
    });

    return {
      select: select,
      items: function () { return state.items; }
    };
  }

  window.FestivalMap = { mount: mount };
})();
