(() => {
  // Guard against double injection and restricted special documents
  if (window.__TAB_PET_MOUNTED__ || document.contentType === 'application/pdf') return;
  if (!document.body || window.top !== window.self) return;
  window.__TAB_PET_MOUNTED__ = true;

  const STORAGE_KEY = 'tab-pet:settings:v1';
  const COATS = {"ginger-tabby":{"base":"#C87D4B","shade":"#9A582F","highlight":"#E7B387","belly":"#F0DFC9","stripe":"#7C3E1D","nose":"#D88D82","innerEar":"#E2B4A6","eyeOuter":"#7E8F3E","eyeInner":"#D4B34F","pattern":"tabby"},"charcoal-smoke":{"base":"#3D424A","shade":"#23272D","highlight":"#6E7580","belly":"#575E68","stripe":"#1E2228","nose":"#6B6066","innerEar":"#8E7980","eyeOuter":"#6D8C5B","eyeInner":"#C9C46C","pattern":"smoke"},"cream-siamese":{"base":"#DDD2C3","shade":"#B9AA96","highlight":"#F1EAE0","belly":"#EFE8DE","stripe":"#533E33","nose":"#6E5046","innerEar":"#9E8176","eyeOuter":"#3F6C8D","eyeInner":"#7FAFD1","pattern":"siamese"},"tuxedo":{"base":"#282C33","shade":"#16191D","highlight":"#4D5460","belly":"#ECEEF1","stripe":"#121518","nose":"#C88D8C","innerEar":"#CFA4A6","eyeOuter":"#6F8B3C","eyeInner":"#C6C85A","pattern":"tuxedo"},"russian-blue":{"base":"#6C7886","shade":"#4B5561","highlight":"#A2AEBC","belly":"#8E99A7","stripe":"#4A5461","nose":"#686A74","innerEar":"#A88E96","eyeOuter":"#347A5E","eyeInner":"#7FC08F","pattern":"solid"},"calico":{"base":"#EBE6DE","shade":"#C6BFB4","highlight":"#F7F4EF","belly":"#F4F1EC","stripe":"#463E38","nose":"#D99B92","innerEar":"#E2B9B4","eyeOuter":"#84743A","eyeInner":"#D4B65E","pattern":"calico"}};
  const MAX_DT = 0.05;
  const HOLD_SEC = 0.24;

  const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let settings = {
    name: 'Milo',
    species: 'cat',
    coat: 'ginger-tabby',
    accessory: 'none',
    quietMode: prefersReduced,
    visible: true,
    ageDays: 1,
    installedAt: Date.now()
  };

  function sanitizeName(raw) {
    if (typeof raw !== 'string') return 'Milo';
    const clean = raw.replace(/<[^>]*>/g, '').replace(/[\u0000-\u001F]/g, '').trim().slice(0, 20);
    return clean || 'Milo';
  }

  function applySettings(raw) {
    if (!raw || typeof raw !== 'object') return;
    settings = {
      ...settings,
      name: sanitizeName(raw.name),
      coat: COATS[raw.coat] ? raw.coat : 'ginger-tabby',
      accessory: ['none', 'hat', 'glasses', 'both'].includes(raw.accessory) ? raw.accessory : 'none',
      quietMode: typeof raw.quietMode === 'boolean' ? raw.quietMode : settings.quietMode,
      visible: typeof raw.visible === 'boolean' ? raw.visible : true,
      installedAt: Number.isFinite(raw.installedAt) ? raw.installedAt : settings.installedAt
    };
    host.style.display = settings.visible ? 'block' : 'none';
  }

  if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
    chrome.storage.local.get(STORAGE_KEY, (data) => applySettings(data && data[STORAGE_KEY]));
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === 'local' && changes[STORAGE_KEY]) applySettings(changes[STORAGE_KEY].newValue);
    });
  }

  // Isolated Shadow DOM mount so host site CSS can never affect the pet
  const host = document.createElement('div');
  host.id = 'tab-pet-extension-host';
  host.style.cssText = 'position:fixed;left:0;bottom:0;width:100vw;height:148px;z-index:2147483640;pointer-events:none;margin:0;padding:0;border:0;background:transparent;';
  const shadow = host.attachShadow({ mode: 'open' });
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'display:block;width:100%;height:100%;background:transparent;pointer-events:none;';
  shadow.appendChild(canvas);
  document.documentElement.appendChild(host);

  const ctx = canvas.getContext('2d');
  let W = window.innerWidth;
  let H = 148;
  let floorY = H - 14;
  let scale = W < 480 ? 0.8 : 1;

  function resize() {
    W = Math.max(240, window.innerWidth);
    H = 148;
    floorY = H - 14;
    scale = W < 480 ? 0.8 : 1;
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    st.x = Math.min(W - 44, Math.max(44, st.x));
    st.y = Math.min(floorY, st.y);
  }

  const st = {
    x: Math.min(window.innerWidth * 0.65, window.innerWidth - 90),
    y: floorY,
    vx: 0,
    vy: 0,
    facing: -1,
    behavior: 'greet',
    timer: 0,
    dur: 3.0,
    targetX: null,
    walk: 0,
    breath: 0,
    blinkT: 3,
    blinkP: 0,
    headYaw: 0,
    headPitch: 0,
    idle: 0,
    time: 0,
    sqX: 1,
    sqY: 1,
    tail: Array.from({ length: 6 }, (_, i) => ({ x: 100 - i * 8, y: floorY - 24 - i * 4 })),
    ball: { active: false, held: false, x: 200, y: floorY - 11, vx: 0, vy: 0, r: 10.5, a: 0, spin: 0 },
    pointer: { x: 0, y: 0, down: false, onPet: false, downSec: 0, inside: false, vx: 0, vy: 0, prevX: 0, prevY: 0 },
    whisper: null,
    confetti: []
  };

  function say(text, sec = 5.2) {
    st.whisper = { text, rem: sec, total: sec };
  }

  const hour = new Date().getHours();
  const isNight = hour >= 22 || hour < 5;
  say(hour >= 5 && hour < 12
    ? 'Good morning. ' + settings.name + ' is ready.'
    : isNight
      ? 'Getting late. ' + settings.name + ' is sleepy.'
      : settings.name + ' is keeping watch.');

  function hit(px, py) {
    const localY = py - (window.innerHeight - H);
    const dx = (px - st.x) / (44 * scale);
    const dy = (localY - (st.y - 28 * scale)) / (36 * scale);
    return dx * dx + dy * dy <= 1.1;
  }

  // Only intercept pointerdown when directly on the pet — rest of page stays 100% clickable
  window.addEventListener('pointermove', (e) => {
    const lx = e.clientX;
    const ly = e.clientY - (window.innerHeight - H);
    st.pointer.vx = st.pointer.vx * 0.72 + Math.max(-420, Math.min(420, (lx - st.pointer.prevX) * 28)) * 0.28;
    st.pointer.vy = st.pointer.vy * 0.72 + Math.max(-420, Math.min(420, (ly - st.pointer.prevY) * 28)) * 0.28;
    st.pointer.prevX = lx;
    st.pointer.prevY = ly;
    st.pointer.x = lx;
    st.pointer.y = ly;
    st.pointer.inside = true;
    st.idle = Math.max(0, st.idle - 0.35);
    if (st.behavior === 'sleep' && Math.hypot(lx - st.x, ly - st.y) < 180) {
      st.behavior = 'sit'; st.timer = 0; st.dur = 2.6;
    }
  }, { passive: true });

  window.addEventListener('pointerdown', (e) => {
    if (hit(e.clientX, e.clientY)) {
      st.pointer.down = true;
      st.pointer.onPet = true;
      st.pointer.downSec = 0;
      st.idle = 0;
    }
  }, { passive: true });

  function releasePointer() {
    if (st.ball.held) {
      st.ball.held = false;
      st.ball.vx = Math.max(-460, Math.min(460, Math.abs(st.pointer.vx) > 40 ? st.pointer.vx * 0.8 : st.facing * 220));
      st.ball.vy = -260;
      st.ball.spin = st.ball.vx * 0.06;
      st.behavior = settings.quietMode ? 'sit' : 'chase';
      st.timer = 0; st.dur = 5;
    } else if (st.pointer.onPet && st.pointer.downSec < HOLD_SEC && st.y >= floorY - 2) {
      st.vy = settings.quietMode ? -260 : -410;
      st.sqX = 0.85; st.sqY = 1.18;
      st.behavior = 'jump'; st.timer = 0; st.dur = 0.9;
    }
    st.pointer.down = false;
    st.pointer.onPet = false;
    st.pointer.downSec = 0;
  }

  window.addEventListener('pointerup', releasePointer, { passive: true });
  window.addEventListener('pointercancel', releasePointer, { passive: true });
  window.addEventListener('blur', releasePointer);
  window.addEventListener('resize', resize, { passive: true });

  if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.onMessage) {
    chrome.runtime.onMessage.addListener((msg) => {
      if (!msg || !msg.type) return;
      if (msg.type === 'TAB_PET_WATER') say('Drink a glass of water.');
      if (msg.type === 'TAB_PET_BREAK') say('Rest your eyes for a moment.');
      if (msg.type === 'TAB_PET_DROP_BALL') {
        st.ball.active = true; st.ball.held = false;
        st.ball.x = Math.min(W - 30, Math.max(30, st.x + st.facing * 130));
        st.ball.y = 28; st.ball.vx = -st.facing * 45; st.ball.vy = -40;
        st.behavior = 'chase'; st.timer = 0; st.dur = 5;
      }
      if (msg.type === 'TAB_PET_CHEER') {
        say('Nice work finishing that task.');
        st.vy = settings.quietMode ? -200 : -340;
        for (let i = 0; i < 20; i++) {
          st.confetti.push({
            x: st.x, y: st.y - 42,
            vx: (Math.random() - 0.5) * 280, vy: -120 - Math.random() * 190,
            c: ['#1F5A5B', '#C87D4B', '#D4A84F', '#4E7988'][i % 4],
            life: 0, max: 1.8
          });
        }
      }
    });
  }

  function step(rawDt) {
    const dt = Math.min(MAX_DT, Math.max(0, Number.isFinite(rawDt) ? rawDt : 0));
    if (dt === 0) return;
    st.time += dt; st.breath += dt * (st.behavior === 'sleep' ? 0.95 : 1.55);
    st.timer += dt; st.idle += dt;

    if (st.pointer.down && st.pointer.onPet) {
      st.pointer.downSec += dt;
      if (st.pointer.downSec >= HOLD_SEC && !st.ball.held) {
        st.ball.active = true; st.ball.held = true; st.behavior = 'hold';
      }
    }

    if (st.whisper) {
      st.whisper.rem -= dt;
      if (st.whisper.rem <= 0) st.whisper = null;
    }

    st.sqX += (1 - st.sqX) * Math.min(1, 10 * dt);
    st.sqY += (1 - st.sqY) * Math.min(1, 10 * dt);

    st.blinkT -= dt;
    if (st.blinkT <= 0) {
      st.blinkP += dt * 7;
      if (st.blinkP >= Math.PI) { st.blinkP = 0; st.blinkT = 3 + Math.random() * 3.5; }
    }

    const sleepAt = isNight ? 10 : 20;
    if (st.behavior === 'walk' || st.behavior === 'chase') {
      const tx = st.behavior === 'chase' && st.ball.active ? st.ball.x : (st.targetX ?? st.x + st.facing * 90);
      const diff = tx - st.x;
      if (Math.abs(diff) < (st.behavior === 'chase' ? 28 : 10) || st.timer > st.dur) {
        if (st.behavior === 'chase' && Math.abs(diff) < 34) { st.ball.vx = st.facing * 130; st.ball.vy = -120; }
        st.behavior = 'sit'; st.timer = 0; st.dur = 3.5; st.vx = 0;
      } else {
        st.facing = diff >= 0 ? 1 : -1;
        const spd = (st.behavior === 'chase' ? 165 : 74) * (settings.quietMode ? 0.55 : 1);
        st.vx += (st.facing * spd - st.vx) * Math.min(1, 8 * dt);
        st.walk += dt * (st.behavior === 'chase' ? 12 : 7.5);
      }
    } else if (st.behavior === 'hold') {
      const dx = st.pointer.x - st.x;
      if (Math.abs(dx) > 16) st.facing = dx >= 0 ? 1 : -1;
      st.vx += (Math.max(-110, Math.min(110, dx * 2.2)) - st.vx) * Math.min(1, 5 * dt);
      st.walk += dt * Math.abs(st.vx) * 0.08;
    } else if (st.behavior !== 'sleep' && st.behavior !== 'jump' && st.timer > st.dur) {
      if (st.idle > sleepAt) { st.behavior = 'sleep'; st.vx = 0; }
      else {
        const r = Math.random();
        if (r < 0.45) {
          st.targetX = 54 + Math.random() * Math.max(80, W - 108);
          st.behavior = 'walk'; st.timer = 0; st.dur = 4;
        } else { st.behavior = r < 0.72 ? 'sit' : 'loaf'; st.timer = 0; st.dur = 4.2; }
      }
    }

    st.x = Math.min(W - 44, Math.max(44, st.x + st.vx * dt));
    st.vy += 1200 * dt;
    st.y += st.vy * dt;
    if (st.y >= floorY) {
      st.y = floorY;
      if (st.vy > 180) { st.sqX = 1.13; st.sqY = 0.89; }
      st.vy = 0;
      if (st.behavior === 'jump' && st.timer > 0.14) { st.behavior = 'sit'; st.timer = 0; st.dur = 2.4; }
    }

    if (st.ball.active) {
      const b = st.ball;
      if (b.held) {
        b.x = st.x + st.facing * 32 * scale + Math.sin(st.time * 6) * 2.5;
        b.y = st.y - 34 * scale;
      } else {
        b.vy += 1080 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.spin * dt;
        if (b.x < b.r + 8) { b.x = b.r + 8; b.vx = Math.abs(b.vx) * 0.7; }
        if (b.x > W - b.r - 8) { b.x = W - b.r - 8; b.vx = -Math.abs(b.vx) * 0.7; }
        if (b.y > floorY - b.r) {
          b.y = floorY - b.r;
          if (Math.abs(b.vy) > 55) { b.vy = -Math.abs(b.vy) * 0.62; b.vx *= 0.86; }
          else { b.vy = 0; b.vx *= Math.pow(0.28, dt); }
          b.spin = b.vx * 0.08;
        }
      }
    }

    st.confetti = st.confetti.filter((p) => {
      p.life += dt; p.vy += 260 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      return p.life < p.max;
    });

    // Tail spline follow
    st.tail[0].x = st.x - st.facing * 20 * scale;
    st.tail[0].y = st.y - (st.behavior === 'sleep' || st.behavior === 'loaf' ? 12 : 24) * scale;
    for (let i = 1; i < st.tail.length; i++) {
      const prev = st.tail[i - 1], n = st.tail[i];
      const sway = Math.sin(st.time * (settings.quietMode ? 1.5 : 3.2) - i * 0.6) * 3.5 * scale;
      const dx = (prev.x - st.facing * 6 * scale + sway) - n.x;
      const dy = (prev.y - (st.behavior === 'sleep' ? -1 : 7) * scale) - n.y;
      n.x += dx * Math.min(1, 12 * dt); n.y += dy * Math.min(1, 12 * dt);
      const len = Math.hypot(n.x - prev.x, n.y - prev.y) || 1;
      n.x = prev.x + ((n.x - prev.x) / len) * 9.5 * scale;
      n.y = Math.min(floorY - 3, prev.y + ((n.y - prev.y) / len) * 9.5 * scale);
    }
  }

  function render() {
    ctx.clearRect(0, 0, W, H);
    if (!settings.visible) return;
    const coat = COATS[settings.coat] || COATS['ginger-tabby'];
    const s = scale, f = st.facing;
    const blink = st.blinkP > 0 ? Math.max(0, 1 - Math.sin(st.blinkP)) : 1;
    const open = st.behavior === 'sleep' ? 0 : (isNight ? 0.72 : 1) * blink;

    // Ground shadow
    ctx.save();
    ctx.fillStyle = 'rgba(18,22,28,0.16)';
    ctx.beginPath(); ctx.ellipse(st.x, floorY + 1, 30 * s, 4.5 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // Ball behind when loose
    if (st.ball.active && !st.ball.held) drawBall(st.ball);

    // Tail
    ctx.save(); ctx.lineCap = 'round';
    for (let i = 0; i < st.tail.length - 1; i++) {
      ctx.strokeStyle = coat.pattern === 'tabby' && i % 2 === 1 ? coat.stripe : coat.base;
      ctx.lineWidth = (7.8 - i * 0.9) * s;
      ctx.beginPath(); ctx.moveTo(st.tail[i].x, st.tail[i].y); ctx.lineTo(st.tail[i + 1].x, st.tail[i + 1].y); ctx.stroke();
    }
    ctx.restore();

    // Cat body
    ctx.save(); ctx.translate(st.x, st.y); ctx.scale(f * st.sqX, st.sqY);
    const breath = Math.sin(st.breath) * 1.2 * s;
    const isSleep = st.behavior === 'sleep', isLoaf = st.behavior === 'loaf';
    const walking = st.behavior === 'walk' || st.behavior === 'chase' || (st.behavior === 'hold' && Math.abs(st.vx) > 8);
    const stride = walking ? Math.sin(st.walk) * 9 * s : 0;

    if (!isSleep && !isLoaf) {
      ctx.strokeStyle = coat.shade; ctx.lineWidth = 5.4 * s; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-15 * s, -18 * s); ctx.lineTo(-15 * s - stride, -2 * s); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(14 * s, -18 * s); ctx.lineTo(14 * s + stride, -2 * s); ctx.stroke();
    }

    const g = ctx.createLinearGradient(0, -38 * s, 0, -6 * s);
    g.addColorStop(0, coat.highlight); g.addColorStop(0.3, coat.base); g.addColorStop(1, coat.shade);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(0, (isSleep ? -14 : isLoaf ? -14 : -24) * s - breath * 0.4, (isSleep ? 26 : 23) * s, (isSleep ? 14 : 12.5) * s + breath * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();

    // Head
    ctx.save(); ctx.translate((isSleep ? 16 : 19) * s, (isSleep ? -15 : isLoaf ? -26 : -38) * s - breath * 0.6);
    ctx.fillStyle = coat.pattern === 'siamese' ? coat.stripe : coat.base;
    ctx.beginPath(); ctx.moveTo(-8 * s, -7 * s); ctx.lineTo(-3 * s, -19 * s); ctx.lineTo(3 * s, -8 * s); ctx.fill();
    ctx.beginPath(); ctx.moveTo(1 * s, -7 * s); ctx.lineTo(7 * s, -18 * s); ctx.lineTo(10 * s, -5 * s); ctx.fill();
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(1 * s, 0, 12.5 * s, 10.5 * s, 0, 0, Math.PI * 2); ctx.fill();
    if (open <= 0.14) {
      ctx.strokeStyle = '#181C22'; ctx.lineWidth = 1.4 * s;
      ctx.beginPath(); ctx.arc(4 * s, 0, 2.5 * s, 0.2, Math.PI - 0.2); ctx.stroke();
    } else {
      ctx.fillStyle = coat.eyeInner; ctx.beginPath(); ctx.ellipse(4 * s, -1 * s, 2.8 * s, 3 * s * open, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#14171A'; ctx.beginPath(); ctx.ellipse(4.4 * s, -1 * s, 1 * s, 2.6 * s * open, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(3.3 * s, -2.1 * s, 0.9 * s, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = coat.nose; ctx.beginPath(); ctx.arc(12 * s, 2.6 * s, 1.5 * s, 0, Math.PI * 2); ctx.fill();
    if (settings.accessory === 'hat' || settings.accessory === 'both') {
      ctx.fillStyle = '#2B3139'; ctx.beginPath(); ctx.arc(0, -10.5 * s, 7.5 * s, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#1F5A5B'; ctx.fillRect(-7.5 * s, -12 * s, 15 * s, 2 * s);
      ctx.strokeStyle = '#2B3139'; ctx.lineWidth = 2.4 * s;
      ctx.beginPath(); ctx.moveTo(-11 * s, -10.2 * s); ctx.lineTo(11 * s, -10.2 * s); ctx.stroke();
    }
    if (settings.accessory === 'glasses' || settings.accessory === 'both') {
      ctx.strokeStyle = '#3B281E'; ctx.lineWidth = 1.3 * s;
      ctx.beginPath(); ctx.arc(3.5 * s, -0.5 * s, 3.8 * s, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
    ctx.restore();

    if (st.ball.active && st.ball.held) drawBall(st.ball);

    for (const p of st.confetti) {
      ctx.save(); ctx.globalAlpha = Math.max(0, 1 - p.life / p.max);
      ctx.fillStyle = p.c; ctx.fillRect(p.x, p.y, 5, 3); ctx.restore();
    }

    if (st.whisper) {
      const a = Math.min(1, st.whisper.rem * 2, (st.whisper.total - st.whisper.rem) * 4);
      ctx.save(); ctx.globalAlpha = Math.max(0, a);
      ctx.font = '500 12px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      const tw = ctx.measureText(st.whisper.text).width;
      const bw = tw + 24, bh = 30;
      const bx = Math.max(12, Math.min(W - bw - 12, st.x - bw / 2));
      const by = Math.max(8, st.y - 88 * s);
      ctx.fillStyle = 'rgba(255,255,255,0.96)'; ctx.strokeStyle = 'rgba(24,28,34,0.12)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 9); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#181C22'; ctx.textBaseline = 'middle';
      ctx.fillText(st.whisper.text, bx + 12, by + bh / 2);
      ctx.restore();
    }
  }

  function drawBall(b) {
    ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.a);
    ctx.fillStyle = '#C8BFAF'; ctx.beginPath(); ctx.arc(0, 0, b.r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#1F5A5B'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(-b.r * 0.7, 0, b.r * 0.85, -0.8, 0.8); ctx.stroke();
    ctx.restore();
  }

  resize();
  let last = performance.now();
  function loop(now) {
    const dt = (now - last) / 1000;
    last = now;
    if (!document.hidden) { step(dt); render(); }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
