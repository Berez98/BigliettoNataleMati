const COLORI = ["#7B1E26", "#D4AF37", "#FAF3E0", "#1E4D3B"];
const NUMERO_FIOCCHI = 48;

export function creaEffetti(canvas) {
  const ridotto = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const ctx = canvas.getContext("2d");
  let larghezza = 0;
  let altezza = 0;
  let fiocchi = [];
  let coriandoli = [];
  let raf = null;

  function ridimensiona() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    larghezza = window.innerWidth;
    altezza = window.innerHeight;
    canvas.width = Math.round(larghezza * dpr);
    canvas.height = Math.round(altezza * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function creaFiocco(giaInSchermo) {
    const dorato = Math.random() < 0.22;
    return {
      x: Math.random() * larghezza,
      y: giaInSchermo ? Math.random() * altezza : -8,
      r: dorato ? 1.1 + Math.random() * 1.9 : 1.3 + Math.random() * 2.5,
      v: 16 + Math.random() * 28,
      deriva: Math.random() * 2 * Math.PI,
      velocitaDeriva: 0.4 + Math.random() * 0.8,
      dorato
    };
  }

  function disegna(dt) {
    ctx.clearRect(0, 0, larghezza, altezza);
    for (const f of fiocchi) {
      if (!ridotto) {
        f.deriva += f.velocitaDeriva * dt;
        f.y += f.v * dt;
        f.x += Math.sin(f.deriva) * 12 * dt;
        if (f.y > altezza + 8) Object.assign(f, creaFiocco(false));
        if (f.x < -10) f.x = larghezza + 8;
        if (f.x > larghezza + 10) f.x = -8;
      }
      ctx.globalAlpha = f.dorato ? 0.34 + (f.r / 3.8) * 0.36 : 0.45 + (f.r / 3.8) * 0.45;
      ctx.fillStyle = f.dorato ? "#EBD07A" : "#FFFBF0";
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (let i = coriandoli.length - 1; i >= 0; i--) {
      const c = coriandoli[i];
      c.vy += 260 * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.rotazione += c.velocitaRot * dt;
      if (c.y > altezza + 20) {
        coriandoli.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rotazione);
      ctx.fillStyle = c.colore;
      ctx.fillRect(-c.l / 2, -c.h / 2, c.l, c.h);
      ctx.restore();
    }
  }

  const ciclo = (istante) => {
    if (ciclo.precedente === null) ciclo.precedente = istante;
    const dt = Math.min((istante - ciclo.precedente) / 1000, 0.05);
    ciclo.precedente = istante;
    disegna(dt);
    raf = requestAnimationFrame(ciclo);
  };
  ciclo.precedente = null;

  function avvia() {
    if (ridotto) return;
    if (raf !== null) cancelAnimationFrame(raf);
    ciclo.precedente = null;
    raf = requestAnimationFrame(ciclo);
  }

  function ferma() {
    if (raf !== null) {
      cancelAnimationFrame(raf);
      raf = null;
    }
  }

  ridimensiona();
  fiocchi = Array.from({ length: NUMERO_FIOCCHI }, () => creaFiocco(true));
  disegna(0);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) ferma();
    else avvia();
  });
  window.addEventListener("resize", () => {
    ridimensiona();
    if (ridotto) disegna(0);
  });
  avvia();

  const gestione = {
    ridotto,
    conteggio: () => coriandoli.length,
    nevicata: () => fiocchi.length,
    burst() {
      if (ridotto) return;
      for (let i = 0; i < 140; i++) {
        coriandoli.push({
          x: larghezza / 2 + (Math.random() - 0.5) * 80,
          y: altezza * 0.25 + Math.random() * 40,
          vx: (Math.random() - 0.5) * 340,
          vy: -(60 + Math.random() * 260),
          l: 6 + Math.random() * 6,
          h: 8 + Math.random() * 8,
          rotazione: Math.random() * Math.PI,
          velocitaRot: (Math.random() - 0.5) * 12,
          colore: COLORI[i % COLORI.length]
        });
      }
    }
  };
  canvas.__effetti = gestione;
  return gestione;
}
