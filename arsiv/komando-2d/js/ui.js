// Menüler ve ekranlar

const $ = (id) => document.getElementById(id);
const UI_API = (() => {
  let heroId = Store.get('hero', 'yekta');
  let levelIdx = 0;

  const progress = () => ({
    unlocked: Store.get('unlocked', 0),
    stars: Store.get('stars', [0, 0, 0, 0, 0]),
    best: Store.get('best', [0, 0, 0, 0, 0]),
  });

  function show(id) {
    document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('active', s.id === id));
    $('pauseBtn').classList.toggle('show', id === null && !!G);
  }

  function refreshToggles() {
    ['sndBtn', 'sndBtn2'].forEach((id) => { const b = $(id); b.textContent = SFX.enabled ? '🔊 Ses açık' : '🔇 Ses kapalı'; b.classList.toggle('on', SFX.enabled); });
    ['aimBtn', 'aimBtn2'].forEach((id) => { const b = $(id); b.textContent = autoAim ? '🎯 Otomatik nişan: AÇIK' : '🎯 Otomatik nişan: kapalı'; b.classList.toggle('on', autoAim); });
  }

  function refreshMenu() {
    const pr = progress();
    const total = pr.stars.reduce((a, b) => a + b, 0);
    const best = Math.max(...pr.best);
    $('bestTxt').textContent = best > 0 ? '🏆 Rekor: ' + best + '   ⭐ ' + total + '/15' : '';
  }

  function heroCards() {
    const box = $('heroCards');
    box.innerHTML = '';
    const maxHp = Math.max(...HEROES.map((h) => h.hp));
    const maxSp = Math.max(...HEROES.map((h) => h.speed));
    const maxPw = Math.max(...HEROES.map((h) => h.power));
    HEROES.forEach((h) => {
      const card = document.createElement('div');
      card.className = 'card' + (h.id === heroId ? ' sel' : '');
      const cv = document.createElement('canvas');
      cv.width = 240; cv.height = 240;
      const c = cv.getContext('2d');
      c.scale(3.2, 3.2);
      drawSoldier(c, 37, 36, -Math.PI / 4, h, 'pistol', 0, false);
      card.appendChild(cv);
      card.insertAdjacentHTML('beforeend',
        '<div class="nm">' + h.name + '</div><div class="rk">' + h.rank + '</div><div class="ds">' + h.desc + '</div>' +
        '<div class="bars"><span>Can</span><div class="bar"><i style="width:' + (h.hp / maxHp * 100) + '%"></i></div>' +
        '<span>Hız</span><div class="bar"><i style="width:' + (h.speed / maxSp * 100) + '%"></i></div>' +
        '<span>Güç</span><div class="bar"><i style="width:' + (h.power / maxPw * 100) + '%"></i></div></div>');
      card.onclick = () => {
        SFX.init(); SFX.click();
        heroId = h.id; Store.set('hero', heroId);
        levelCards();
        show('levels');
      };
      box.appendChild(card);
    });
  }

  function levelCards() {
    const box = $('levelCards');
    const pr = progress();
    box.innerHTML = '';
    LEVELS.forEach((L, i) => {
      const locked = i > pr.unlocked;
      const card = document.createElement('div');
      card.className = 'card lvl' + (locked ? ' locked' : '');
      const st = pr.stars[i] || 0;
      card.innerHTML = '<div class="no">' + (i + 1) + '</div>' +
        '<div class="sw" style="background:repeating-linear-gradient(45deg,' + L.theme.ground + ' 0 14px,' + L.theme.ground2 + ' 14px 28px);box-shadow:inset 0 0 0 10px ' + L.theme.block + '"></div>' +
        '<div class="nm" style="font-size:18px">' + L.name + '</div>' +
        '<div class="rk">Boss: ' + BOSSES[L.boss].name + '</div>' +
        '<div class="st">' + '⭐'.repeat(st) + '<span style="opacity:.3">' + '⭐'.repeat(3 - st) + '</span></div>' +
        (pr.best[i] ? '<div class="rk">Rekor: ' + pr.best[i] + '</div>' : '');
      card.onclick = () => {
        if (locked) return;
        SFX.click();
        openBrief(i);
      };
      box.appendChild(card);
    });
  }

  function openBrief(i) {
    levelIdx = i;
    const L = LEVELS[i];
    $('briefNo').textContent = 'GÖREV ' + (i + 1) + ' / ' + LEVELS.length;
    $('briefName').textContent = L.name;
    $('briefTxt').textContent = L.brief;
    $('briefBoss').textContent = '💥 Boss: ' + BOSSES[L.boss].name;
    show('brief');
  }

  function startLevel() {
    SFX.init();
    newGame(levelIdx, heroId);
    show(null);
  }

  function togglePause() {
    if (!G || G.phase === 'ended') return;
    G.paused = !G.paused;
    Input.reset();
    refreshToggles();
    show(G.paused ? 'pause' : null);
  }

  function finish(won) {
    const pr = progress();
    const li = G.li;
    const freed = G.map.hostages.filter((h) => h.freed).length;
    let stars = 0;
    if (won) {
      stars = 1 + (freed === 3 ? 1 : 0) + (G.player.hp >= G.player.maxHp * 0.5 ? 1 : 0);
      pr.stars[li] = Math.max(pr.stars[li] || 0, stars);
      pr.unlocked = Math.max(pr.unlocked, Math.min(LEVELS.length - 1, li + 1));
    }
    const newRecord = G.score > (pr.best[li] || 0);
    if (newRecord) pr.best[li] = G.score;
    Store.set('stars', pr.stars);
    Store.set('unlocked', pr.unlocked);
    Store.set('best', pr.best);

    const last = li === LEVELS.length - 1;
    $('resTitle').textContent = won ? (last ? 'DÜNYA KURTULDU!' : 'GÖREV TAMAM!') : 'AH, YAKALANDIN!';
    $('resStars').innerHTML = [0, 1, 2].map((k) => '<span class="' + (k < stars ? '' : 'off') + '">⭐</span>').join('');
    $('resStars').style.display = won ? '' : 'none';
    $('resTxt').textContent = won
      ? (last ? 'Dr. Vida yenildi ve robot ordusu dağıldı. ' + G.hero.name + ' bir kahraman!' : BOSSES[G.L.boss].name + ' yenildi! Sıradaki görev açıldı.')
      : 'Robotlar bu sefer kazandı ama pes etmek yok! Sandıklardan silah toplamayı unutma.';
    $('resStats').innerHTML =
      '<span>Puan</span><span class="v">' + G.score + (newRecord ? ' 🏆' : '') + '</span>' +
      '<span>Yok edilen robot</span><span class="v">' + G.kills + '</span>' +
      '<span>Kurtarılan rehine</span><span class="v">' + freed + ' / 3</span>' +
      (won ? '<span>Kalan can</span><span class="v">' + Math.ceil(G.player.hp) + '</span>' : '');

    const btns = $('resBtns');
    btns.innerHTML = '';
    const add = (label, cls, fn) => { const b = document.createElement('button'); b.className = 'btn ' + cls; b.textContent = label; b.onclick = () => { SFX.click(); fn(); }; btns.appendChild(b); };
    if (won && !last) add('Sonraki Görev ▶', 'big', () => openBrief(li + 1));
    add(won ? '↻ Tekrar Oyna' : '↻ Tekrar Dene', won && !last ? 'alt' : 'big', () => startLevel());
    add('⌂ Menü', 'alt', goMenu);
    show('result');
  }

  function goMenu() {
    G = null;
    refreshMenu();
    refreshToggles();
    show('menu');
  }

  // düğmeler
  $('playBtn').onclick = () => { SFX.init(); SFX.click(); heroCards(); show('heroes'); };
  $('briefGo').onclick = () => { SFX.click(); startLevel(); };
  $('helpBtn').onclick = () => { SFX.click(); show('help'); };
  $('pauseBtn').onclick = togglePause;
  $('resumeBtn').onclick = togglePause;
  $('restartBtn').onclick = () => { SFX.click(); startLevel(); };
  $('quitBtn').onclick = () => { SFX.click(); goMenu(); };
  ['sndBtn', 'sndBtn2'].forEach((id) => { $(id).onclick = () => { SFX.init(); SFX.enabled = !SFX.enabled; SFX.click(); refreshToggles(); }; });
  ['aimBtn', 'aimBtn2'].forEach((id) => { $(id).onclick = () => { autoAim = !autoAim; Store.set('autoAim', autoAim); SFX.click(); refreshToggles(); }; });
  document.querySelectorAll('[data-back]').forEach((b) => { b.onclick = () => { SFX.click(); const to = b.dataset.back; if (to === 'heroes') heroCards(); if (to === 'menu') refreshMenu(); show(to); }; });

  refreshMenu();
  refreshToggles();
  return { togglePause, finish };
})();
