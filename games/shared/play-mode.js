/* Full screen / play mode, shared by every game page.
 *
 * Adds a "full screen" button to the page's top bar. Turning it on:
 *   - asks the browser for real full screen where it can (Android, tablets, desktop);
 *   - hides the title and keyboard help so the game gets the room;
 *   - locks the page so dragging on the game never scrolls it up or down.
 * On iPhone, where web pages can't go full screen, the lock still works, and a
 * one-time tip suggests "Add to Home Screen" for an app-style full screen.
 *
 * Include with: <script src="/games/shared/play-mode.js" defer></script>
 */
(function(){
  var doc = document, root = doc.documentElement;
  var KEY = 'mini-games-play-mode';
  var on = false, viaApi = false, btn = null, tipShown = false;

  var EXPAND = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var SHRINK = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  var css =
    // 100vh is taller than what a phone shows while its address bar is out,
    // which is what lets the page slide up and down: use the visible height
    'html.play-mode, html.play-mode body{ overscroll-behavior:none; }' +
    'html.play-mode body{ min-height:100dvh; }' +
    'html.play-mode .hero, html.play-mode .keys-help, html.play-mode .touch-help,' +
    'html.play-mode .site-footer, html.play-mode footer{ display:none !important; }' +
    '.fs-btn svg{ width:18px; height:18px; }' +
    'a.fs-btn{ margin-left:auto; cursor:pointer; -webkit-tap-highlight-color:transparent; }' +
    'a.fs-btn svg{ width:14px; height:14px; }' +
    'a.fs-btn:hover{ transform:none !important; }' +
    '.fs-tip{ position:fixed; left:50%; bottom:calc(16px + env(safe-area-inset-bottom)); z-index:9999;' +
    '  transform:translateX(-50%); max-width:min(92vw, 360px); box-sizing:border-box;' +
    '  padding:10px 16px; border-radius:14px; background:rgba(20,20,35,.92); color:#fff;' +
    '  font:600 14px/1.4 Quicksand, system-ui, sans-serif; text-align:center;' +
    '  box-shadow:0 8px 24px rgba(0,0,0,.25); transition:opacity .4s ease; }';

  function fsElement(){ return doc.fullscreenElement || doc.webkitFullscreenElement || null; }
  function canFullscreen(){
    return !!(doc.fullscreenEnabled || doc.webkitFullscreenEnabled) &&
      !!(root.requestFullscreen || root.webkitRequestFullscreen);
  }
  function standalone(){
    return (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  }
  function save(v){ try { localStorage.setItem(KEY, v ? '1' : '0'); } catch(e){} }
  function saved(){ try { return localStorage.getItem(KEY) === '1'; } catch(e){ return false; } }

  // where the playing happens: a drag that starts here never moves the page
  var SURFACE = 'canvas, .board-wrap, .board-frame, .board, #board, #table, .table, ' +
    '.shelf-wrap, .well-wrap, .arena, .pad, .dock, .overlay, [data-play-surface]';

  // a drag may still scroll something that really scrolls (a long help card, a level list)
  function scrollsInside(el){
    for (; el && el !== doc.body && el !== root; el = el.parentElement){
      var s = getComputedStyle(el);
      if (/(auto|scroll)/.test(s.overflowY) && el.scrollHeight > el.clientHeight + 1) return true;
      if (/(auto|scroll)/.test(s.overflowX) && el.scrollWidth > el.clientWidth + 1) return true;
    }
    return false;
  }
  // on a small phone some pages are still a little taller than the screen:
  // then dragging outside the game (top bar, settings below) scrolls as usual
  function pageOverflows(){ return root.scrollHeight > window.innerHeight + 1; }
  function onSurface(el){ return !!(el && el.closest && el.closest(SURFACE)); }

  doc.addEventListener('touchmove', function(e){
    if (!on || !e.cancelable) return;
    if (e.touches.length === 1){
      if (scrollsInside(e.target)) return;
      if (pageOverflows() && !onSurface(e.target)) return;
    }
    e.preventDefault();
  }, { passive:false });

  function relayout(){
    window.scrollTo(0, 0);
    // games size their boards on resize; give them a nudge once the layout settles
    requestAnimationFrame(function(){ window.dispatchEvent(new Event('resize')); });
  }

  function paint(){
    if (!btn) return;
    var label = on ? 'Exit full screen' : 'Full screen';
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    btn.setAttribute('aria-label', label);
    btn.title = label;
    btn.innerHTML = (on ? SHRINK : EXPAND) + (btn.tagName === 'A' ? '<span class="fs-label">' + (on ? 'Exit' : 'Full screen') + '</span>' : '');
  }

  function setMode(v){
    on = v;
    root.classList.toggle('play-mode', v);
    paint();
    relayout();
  }

  function showTip(){
    if (tipShown || standalone()) return;
    tipShown = true;
    var tip = doc.createElement('div');
    tip.className = 'fs-tip';
    tip.setAttribute('role', 'status');
    tip.textContent = 'Screen locked for play. For true full screen, tap Share → Add to Home Screen.';
    doc.body.appendChild(tip);
    setTimeout(function(){ tip.style.opacity = '0'; }, 4200);
    setTimeout(function(){ tip.remove(); }, 4700);
  }

  function enter(){
    setMode(true);
    save(true);
    if (canFullscreen()){
      var req = root.requestFullscreen ? root.requestFullscreen({ navigationUI:'hide' }) : root.webkitRequestFullscreen();
      viaApi = true;
      if (req && req.catch) req.catch(function(){ viaApi = false; });
    } else {
      showTip();
    }
  }

  function exit(){
    viaApi = false;
    save(false);
    if (fsElement()){
      if (doc.exitFullscreen) doc.exitFullscreen().catch(function(){});
      else if (doc.webkitExitFullscreen) doc.webkitExitFullscreen();
    }
    setMode(false);
  }

  function onFsChange(){
    // left full screen with the back button / Esc: leave play mode too
    if (!fsElement() && viaApi && on){ viaApi = false; save(false); setMode(false); }
  }
  doc.addEventListener('fullscreenchange', onFsChange);
  doc.addEventListener('webkitfullscreenchange', onFsChange);

  function init(){
    var style = doc.createElement('style');
    style.textContent = css;
    doc.head.appendChild(style);

    var nav = doc.querySelector('.site-nav');
    if (nav){
      if (nav.querySelector('.icon-btn')){
        btn = doc.createElement('button');
        btn.type = 'button';
        btn.className = 'icon-btn fs-btn';
      } else {
        // pages whose top bar only has the "All games" pill: borrow its look
        btn = doc.createElement('a');
        btn.href = '#';
        btn.setAttribute('role', 'button');
        btn.className = 'fs-btn';
      }
      btn.addEventListener('click', function(e){
        e.preventDefault();
        if (on) exit(); else enter();
        btn.blur();
      });
      nav.appendChild(btn);
    }

    // the scroll lock survives a reload; real full screen needs a fresh tap
    if (saved()) setMode(true); else paint();
  }

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init);
  else init();
})();
