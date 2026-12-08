// Kamieniarstwo Fary - interaktywność wg wzoru kmk-dachy.pl: menu mobilne, cień paska po przewinięciu,
// wjazd sekcji przy przewijaniu (fade + przesunięcie), galeria z podglądem.
(function () {
  // ---- NAV mobilne ----
  var toggle = document.getElementById('navToggle');
  var links = document.getElementById('navLinks');
  var nav = document.getElementById('nav');
  var backdrop = document.createElement('div');
  backdrop.className = 'nav-backdrop';
  document.body.appendChild(backdrop);
  function closeMenu(){ links.classList.remove('open'); toggle.classList.remove('open'); toggle.setAttribute('aria-expanded','false'); backdrop.classList.remove('show'); document.body.classList.remove('menu-open'); }
  function openMenu(){ links.classList.add('open'); toggle.classList.add('open'); toggle.setAttribute('aria-expanded','true'); backdrop.classList.add('show'); document.body.classList.add('menu-open'); }
  if (toggle && links) {
    toggle.addEventListener('click', function(){ links.classList.contains('open') ? closeMenu() : openMenu(); });
    backdrop.addEventListener('click', closeMenu);
    links.querySelectorAll('a').forEach(function(a){ a.addEventListener('click', closeMenu); });
  }

  // ---- cień navbara po przewinięciu ----
  function onScroll(){ if (!nav) return; if (window.scrollY > 10) nav.classList.add('scrolled'); else nav.classList.remove('scrolled'); }
  window.addEventListener('scroll', onScroll, { passive:true });
  requestAnimationFrame(onScroll);

  // ---- reveal on scroll ----
  var els = [].slice.call(document.querySelectorAll('.reveal'));
  if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    els.forEach(function(el){ el.classList.add('in'); });
  } else {
    // po wjeździe (0,7 s) klocek wraca do szybkiej reakcji na kursor (0,2 s)
    var pokazEl = function (el) { el.classList.add('in'); setTimeout(function(){ el.classList.add('done'); }, 800); };
    var io = new IntersectionObserver(function(entries){
      entries.forEach(function(e){ if (e.isIntersecting){ pokazEl(e.target); io.unobserve(e.target); } });
    }, { threshold:.12, rootMargin:'0px 0px -40px 0px' });
    els.forEach(function(el){ io.observe(el); });
    // bezpiecznik: karta otwarta w tle potrafi uśpić IntersectionObserver - dosłaniamy to, co jest w kadrze
    var odslonWidoczne = function () {
      els.forEach(function (el) {
        if (el.classList.contains('in')) return;
        var r = el.getBoundingClientRect();
        if (r.top < window.innerHeight * 1.15 && r.bottom > -40) { pokazEl(el); io.unobserve(el); }
      });
    };
    window.addEventListener('scroll', odslonWidoczne, { passive: true });
    window.addEventListener('resize', odslonWidoczne, { passive: true });
    document.addEventListener('visibilitychange', odslonWidoczne);
    setTimeout(odslonWidoczne, 900);
  }

  // ---- galeria lightbox ----
  var lb = document.getElementById('lightbox');
  if (lb) {
    var lbImg = document.getElementById('lbImg');
    var lbCap = document.getElementById('lbCap');
    var tiles = [].slice.call(document.querySelectorAll('.gallery .tile'));
    var idx = 0;
    function show(i){ idx = (i + tiles.length) % tiles.length; var t = tiles[idx]; lbImg.src = t.getAttribute('href'); lbImg.alt = t.getAttribute('data-cap') || ''; lbCap.textContent = t.getAttribute('data-cap') || ''; }
    function openLb(i){ show(i); lb.classList.add('open'); lb.setAttribute('aria-hidden','false'); document.body.style.overflow = 'hidden'; }
    function closeLb(){ lb.classList.remove('open'); lb.setAttribute('aria-hidden','true'); document.body.style.overflow = ''; }
    tiles.forEach(function(t,i){ t.addEventListener('click', function(ev){ ev.preventDefault(); openLb(i); }); });
    document.getElementById('lbClose').addEventListener('click', closeLb);
    document.getElementById('lbPrev').addEventListener('click', function(){ show(idx-1); });
    document.getElementById('lbNext').addEventListener('click', function(){ show(idx+1); });
    lb.addEventListener('click', function(e){ if (e.target === lb) closeLb(); });
    document.addEventListener('keydown', function(e){
      if (!lb.classList.contains('open')) return;
      if (e.key === 'Escape') closeLb();
      if (e.key === 'ArrowLeft') show(idx-1);
      if (e.key === 'ArrowRight') show(idx+1);
    });
  }
})();

// LICZNIK WAŻNOŚCI DEMA (K. 09.08: pełne odliczanie dni/godzin/minut/sekund).
// Element wstrzykuje multipage TYLKO w dema. Nie wita klienta przy wejściu - wjeżdża
// po zejściu z pierwszego ekranu i chowa się po powrocie na górę.
(function () {
  var el = document.querySelector('.demo-wazne');
  if (!el || !el.getAttribute('data-do')) return;
  var koniec = new Date(el.getAttribute('data-do') + 'T23:59:59');
  if (isNaN(koniec)) return;
  var txt = el.querySelector('.dw-txt') || el;
  var dwa = function (n) { return (n < 10 ? '0' : '') + n; };

  var cykl = parseInt(el.getAttribute('data-cykl') || '0', 10);   // dni; 0 = brak wznowienia
  function tyka() {
    var teraz = new Date(), ms = koniec - teraz;
    // po wygaśnięciu licznik rusza od nowa (K. 10.08) - dema i tak zostają, a odliczanie
    // ma dawać klientowi realne poczucie, że sprawa ma termin.
    while (ms <= 0 && cykl > 0) {
      koniec = new Date(koniec.getTime() + cykl * 86400000);
      ms = koniec - teraz;
    }
    if (ms <= 0) { txt.innerHTML = 'Wersja pokazowa wygasła'; el.classList.add('is-koniec'); return false; }
    var s = Math.floor(ms / 1000), d = Math.floor(s / 86400);
    var g = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60), sek = s % 60;
    var zegar = dwa(g) + ':' + dwa(m) + ':' + dwa(sek);
    txt.innerHTML = d > 0
      ? 'Wersja pokazowa · <b>' + d + ' dni</b> <span class="dw-zeg">' + zegar + '</span>'
      : 'Wersja pokazowa · <b class="dw-pilne">' + zegar + '</b>';
    el.classList.toggle('is-pilne', d === 0);
    return true;
  }
  if (tyka() !== false) setInterval(tyka, 1000);
  el.hidden = false;

  var tick = false;
  function stan() {
    el.classList.toggle('is-on', (window.scrollY || 0) > window.innerHeight * 0.55);
    tick = false;
  }
  window.addEventListener('scroll', function () {
    if (tick) return; tick = true; requestAnimationFrame(stan);
  }, { passive: true });
  stan();
})();

/* === OKNO NA NIERUCHOME ZDJĘCIE: tło przypina się dopiero, gdy sekcja jest blisko kadru === */
(function () {
  var s = document.querySelectorAll('.stopklatka');
  if (!s.length || !('IntersectionObserver' in window)) return;
  var io = new IntersectionObserver(function (w) {
    w.forEach(function (e) { e.target.classList.toggle('on', e.isIntersecting); });
  }, { rootMargin: '50% 0px 50% 0px' });
  s.forEach(function (el) { io.observe(el); });
})();

/* === DOLNY PASEK MOBILE: chowa się, gdy w kadrze jest stopka albo sekcja z tymi samymi przyciskami === */
(function () {
  try {
    var pasek = document.querySelector('.sticky-call');
    if (!pasek) return;
    // pasek wjeżdża dopiero po zejściu z pierwszego ekranu - nie zasłania nagłówków na starcie
    var pokaz = function () { pasek.classList.toggle('pokaz', (window.scrollY || 0) > window.innerHeight * 0.35); };
    window.addEventListener('scroll', pokaz, { passive: true });
    pokaz();
    if (!('IntersectionObserver' in window)) { pasek.classList.add('pokaz'); return; }
    var cele = document.querySelectorAll('footer, .ctaband, .contact');
    if (!cele.length) return;
    var widoczne = 0;
    var io = new IntersectionObserver(function (wpisy) {
      wpisy.forEach(function (w) { widoczne += w.isIntersecting ? 1 : -1; });
      if (widoczne < 0) widoczne = 0;
      pasek.classList.toggle('schowany', widoczne > 0);
    }, { threshold: 0.01 });
    cele.forEach(function (el) { io.observe(el); });
  } catch (e) {}
})();

/* === licznik otwarć demo (buy-signal) v3 — geo po stronie serwera === */
(function(){try{if(String(location.protocol).indexOf('http')!==0)return;try{if(/[?&#]team=1/.test(location.search+location.hash)){localStorage.setItem('nb_team','1');}}catch(e){}try{if(localStorage.getItem('nb_team')==='1')return;}catch(e){}if(/crm-newbeginning|crm\.impulseo\.pl/.test(document.referrer||''))return;try{if(navigator.webdriver)return;}catch(e){}try{if(/^https?:\/\/(kris20032|impulseo-pl)\.github\.io\/?$/i.test(document.referrer||''))return;}catch(e){}if(sessionStorage.getItem('_dv'))return;sessionStorage.setItem('_dv','1');var seg=(location.pathname.split('/').filter(Boolean)[0])||'';var base=location.origin+(seg?('/'+seg):'');var ua='';try{ua=(navigator.userAgent||'').slice(0,300);}catch(e){}var EP='https://zngfubfinbojfgaxdrbf.supabase.co/functions/v1/demo-view';try{fetch(EP,{method:'POST',keepalive:true,headers:{'Content-Type':'text/plain'},body:JSON.stringify({demo_url:base,page:location.pathname,referrer:(document.referrer||null),user_agent:(ua||null)})}).catch(function(){});}catch(e){}}catch(e){}})();
