// Escena de Tutorial: pista de obstáculos en línea recta con notas en el fondo
// que explican cada control desde lo más básico hasta la línea de meta para volver al menú.
class TutorialScene extends Phaser.Scene {
  constructor() {
    super('TutorialScene');
  }

  create() {
    const C = GAME_CONFIG;
    const W = C.width;
    const H = C.height;
    const worldW = 5400;
    const floorY = H - 64;

    this.cameras.main.setBackgroundColor('#0d1017');
    this.finished = false;
    this.checkpoint = { x: 140, y: floorY - 40 };

    // 1) Fondo sutil con cuadrícula estilo pista de entrenamiento
    const bgGfx = this.add.graphics().setDepth(-50);
    bgGfx.lineStyle(1, 0x1a2232, 0.5);
    for (let gx = 0; gx <= worldW; gx += 80) {
      bgGfx.lineBetween(gx, 0, gx, H);
    }
    for (let gy = 0; gy <= H; gy += 80) {
      bgGfx.lineBetween(0, gy, worldW, gy);
    }

    // 2) Plataformas y obstáculos sólidos
    this.solids = [];
    const addSolid = (x, y, w, h, color = 0x1e2738, stroke = 0x3b4a68) => {
      const r = this.add.rectangle(x, y, w, h, color).setStrokeStyle(2, stroke).setDepth(2);
      this.physics.add.existing(r, true);
      this.solids.push(r);
      return r;
    };

    // Notas pintadas en el fondo de cada sección
    const addNote = (x, y, title, body) => {
      this.add.rectangle(x, y, 360, 126, 0x141a26, 0.82)
        .setStrokeStyle(2, 0x2f3c54)
        .setDepth(-5);
      this.add.text(x, y - 40, title, {
        fontFamily: "'Courier New', monospace",
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#ffd54f',
        align: 'center'
      }).setOrigin(0.5).setDepth(-4);
      this.add.text(x, y + 14, body, {
        fontFamily: "'Courier New', monospace",
        fontSize: '14px',
        color: '#dce4f0',
        align: 'center',
        lineSpacing: 5
      }).setOrigin(0.5).setDepth(-4);
    };

    // ── SECCIÓN 1: Movimiento básico (x: 0 - 700) ──
    addSolid(350, floorY + 32, 700, 64);
    addNote(280, floorY - 210, '1. MOVIMIENTO BÁSICO',
      '[← / →] Caminar\n[Shift] Dash rápido en el suelo\nMantén [Shift] + [← / →] para Correr');

    // ── SECCIÓN 2: Salto variable (x: 700 - 1300) ──
    addSolid(1000, floorY + 32, 600, 64);
    addSolid(830, floorY - 35, 70, 70, 0x263248);   // Obstáculo bajo
    addSolid(1060, floorY - 75, 70, 150, 0x263248); // Obstáculo alto
    addNote(960, floorY - 250, '2. SALTO VARIABLE',
      'Pulsa [Z] brevemente: salto corto\nMantén [Z] pulsado: salto alto');

    // ── SECCIÓN 3: Salto en pared / Wall-Jump (x: 1300 - 1900) ──
    addSolid(1600, floorY + 32, 600, 64);
    addSolid(1430, floorY - 190, 36, 260, 0x2c3a54, 0x5c739e); // Pared izquierda
    addSolid(1610, floorY - 160, 36, 320, 0x2c3a54, 0x5c739e); // Pared derecha
    addSolid(1720, floorY - 260, 190, 28, 0x263248);           // Plataforma superior de salida
    addNote(1520, floorY - 370, '3. SALTO EN PARED',
      'Mantén [← / →] hacia la pared\ny pulsa [Z] para saltar hacia afuera');

    // ── SECCIÓN 4: Air-Dash curveado (x: 1900 - 2550) ──
    addSolid(1960, floorY + 32, 160, 64);
    addSolid(2440, floorY + 32, 220, 64);
    addNote(2190, floorY - 220, '4. AIR-DASH CURVEADO',
      'Salta [Z] y pulsa [Shift] en el aire\npara cruzar el abismo');

    // ── SECCIÓN 5: Roll invencible (x: 2550 - 3100) ──
    addSolid(2825, floorY + 32, 550, 64);
    addNote(2825, floorY - 230, '5. ROLL INVENCIBLE',
      'Pulsa [Shift + ↓] para rodar\nEres invencible y atraviesas barreras');

    // Barrera láser roja que daña si no ruedas
    this.hazards = [];
    const laser = this.add.rectangle(2825, floorY - 75, 22, 150, 0xff1744, 0.78)
      .setStrokeStyle(2, 0xff8a80)
      .setDepth(8);
    this.physics.add.existing(laser, true);
    this.hazards.push(laser);

    // ── SECCIÓN 6: Ataque direccional y Pogo (x: 3100 - 3800) ──
    addSolid(3180, floorY + 32, 160, 64);
    addSolid(3700, floorY + 32, 200, 64);
    addNote(3440, floorY - 250, '6. ATAQUE Y POGO',
      '[X] Atacar   |   [↑ + X] Arriba\nSalta y usa [↓ + X] sobre los orbes\npara rebotar (Pogo) y cruzar');

    this.pogoOrbs = [];
    [3360, 3530].forEach(ox => {
      const orb = this.add.circle(ox, floorY - 60, 22, 0xffb300)
        .setStrokeStyle(3, 0xffffff)
        .setDepth(9);
      this.physics.add.existing(orb, true);
      this.pogoOrbs.push(orb);
    });

    // ── SECCIÓN 7: Disparo / Proyectil (x: 3800 - 4400) ──
    addSolid(4100, floorY + 32, 600, 64);
    addNote(4050, floorY - 230, '7. PROYECTIL A DISTANCIA',
      'Pulsa [Ctrl] para disparar\nRompe el cristal azul para abrir la puerta');

    this.gate = addSolid(4260, floorY - 120, 32, 240, 0x455a64, 0x90a4ae);
    this.crystal = this.add.rectangle(4210, floorY - 150, 28, 38, 0x29b6f6)
      .setStrokeStyle(2, 0xffffff)
      .setDepth(9);
    this.physics.add.existing(this.crystal, true);

    // ── SECCIÓN 8: Parry y Curación (x: 4400 - 5000) ──
    addSolid(4700, floorY + 32, 600, 64);
    addNote(4660, floorY - 240, '8. PARRY Y CURACIÓN',
      '[C] Parry (0.5s): bloquea golpes y cura +1\n[A] Curar +3 vidas (requiere 10 Maná)\nPractica con el muñeco o sigue adelante');

    this.dummy = this.add.rectangle(4860, floorY - 36, 36, 72, 0x7e57c2)
      .setStrokeStyle(2, 0xffffff)
      .setDepth(9);
    this.physics.add.existing(this.dummy, true);
    this.dummyShots = this.physics.add.group({ allowGravity: false });

    this.time.addEvent({
      delay: 2400,
      loop: true,
      callback: () => {
        if (this.finished || !this.dummy.active) return;
        if (Math.abs(this.player.x - this.dummy.x) < 420 && this.player.x < this.dummy.x) {
          const shot = this.add.circle(this.dummy.x - 24, this.dummy.y - 6, 10, 0xff7043).setDepth(11);
          this.dummyShots.add(shot);
          shot.body.setVelocityX(-260);
          this.time.delayedCall(2000, () => { if (shot.active) shot.destroy(); });
        }
      }
    });

    // ── SECCIÓN 9: Línea de Meta (x: 5000 - 5400) ──
    addSolid(5200, floorY + 32, 400, 64);
    addNote(5160, floorY - 230, '¡LÍNEA DE META!',
      'Cruza el arco para terminar\nel tutorial y regresar al menú');

    const finishX = 5240;
    const flagGfx = this.add.graphics().setDepth(6);
    for (let row = 0; row < 10; row++) {
      for (let col = 0; col < 2; col++) {
        flagGfx.fillStyle((row + col) % 2 === 0 ? 0xffffff : 0x111111, 0.95);
        flagGfx.fillRect(finishX - 16 + col * 16, floorY - 160 + row * 16, 16, 16);
      }
    }
    this.finishZone = this.add.zone(finishX, floorY - 80, 40, 160);
    this.physics.add.existing(this.finishZone, true);

    this.checkpoints = [
      { x: 140, y: floorY - 40 },
      { x: 1930, y: floorY - 40 },
      { x: 3150, y: floorY - 40 },
      { x: 3850, y: floorY - 40 }
    ];

    // 3) Jugador
    const pl = C.player;
    const sheet = (C.spritesheets || []).find(sh => sh.key === pl.sheet);
    const usaSheet = !!sheet && this.textures.exists(sheet.key);
    if (!usaSheet && !this.textures.exists('player-placeholder')) {
      const g = this.make.graphics({ x: 0, y: 0, add: false });
      g.fillStyle(0xe8e4d4);
      g.fillRect(0, 0, pl.w, pl.h);
      g.generateTexture('player-placeholder', pl.w, pl.h);
      g.destroy();
    }

    this.player = this.physics.add.sprite(140, floorY - pl.h / 2 - 4, usaSheet ? sheet.key : 'player-placeholder')
      .setDepth(10);
    if (usaSheet) {
      this.player.setScale(pl.scale || 1);
      const hb = pl.hitbox || {};
      const bw = hb.w !== undefined ? hb.w : pl.w;
      const bh = hb.h !== undefined ? hb.h : pl.h;
      this.player.body.setSize(bw, bh, false);
      this.player.body.setOffset(
        hb.offsetX !== undefined ? hb.offsetX : (sheet.frameWidth - bw) / 2,
        hb.offsetY !== undefined ? hb.offsetY : (sheet.frameHeight - bh)
      );
    }
    this.player.setCollideWorldBounds(false);
    this.physics.add.collider(this.player, this.solids);

    // 4) Cámara estilo Hollow Knight
    const cam = this.cameras.main;
    const camZoom = 1.25;
    this.physics.world.setBounds(0, 0, worldW, H + 200);
    cam.setBounds(0, 0, worldW, H);
    cam.setZoom(camZoom);

    this.baseCamY = floorY - 120;
    this.camTarget = this.add.zone(this.player.x, this.baseCamY, 1, 1);
    cam.centerOn(this.player.x, this.baseCamY);
    cam.startFollow(this.camTarget, false, 0.15, 0.15);

    // 5) Controlador del jugador
    this.controller = new PlayerController(this, this.player, this.solids);

    // Colisiones del tutorial
    this.hazards.forEach(hz => {
      this.physics.add.overlap(this.player, hz, () => {
        this.controller.takeDamage(1, hz.x);
      });
    });

    this.physics.add.overlap(this.player, this.dummyShots, (plObj, shot) => {
      const s = (plObj === this.player) ? shot : plObj;
      if (!s || !s.active) return;
      this.controller.takeDamage(1, s.x);
      s.destroy();
    });

    this.physics.add.overlap(this.controller.projectiles, this.crystal, (objA, objB) => {
      const proj = (objA === this.crystal) ? objB : objA;
      if (proj && proj.active) proj.destroy();
      this.breakCrystal();
    });

    this.physics.add.overlap(this.player, this.finishZone, () => {
      this.completeTutorial();
    });

    // 6) HUD y banner de finalización
    const hudX = (W - W / camZoom) / 2 + 24 / camZoom;
    const hudY = (H - H / camZoom) / 2 + 20 / camZoom;
    this.hudText = this.add.text(hudX, hudY, '', {
      fontFamily: "'Cormorant Garamond', Georgia, serif",
      fontSize: '22px',
      color: '#cfd8e3',
      stroke: '#0b0d12',
      strokeThickness: 4
    }).setScrollFactor(0).setScale(1 / camZoom).setDepth(100);

    this.banner = this.add.text(W / 2, H / 2 - 20, '', {
      fontFamily: "'Courier New', monospace",
      fontSize: '58px',
      fontStyle: 'bold',
      color: '#ffd54f',
      stroke: '#0b0d12',
      strokeThickness: 10,
      align: 'center'
    }).setOrigin(0.5).setScrollFactor(0).setScale(1 / camZoom).setDepth(120).setVisible(false);
  }

  breakCrystal() {
    if (!this.crystal || !this.crystal.active) return;
    if (typeof Effects !== 'undefined') {
      Effects.parrySpark(this, this.crystal.x, this.crystal.y);
      Effects.gongHit(this, this.gate.x, this.gate.y);
    }
    this.cameras.main.shake(120, 0.008, true);
    this.crystal.destroy();
    if (this.gate && this.gate.active) this.gate.destroy();
  }

  completeTutorial() {
    if (this.finished) return;
    this.finished = true;
    this.player.setVelocity(0, 0);

    if (typeof Effects !== 'undefined') {
      Effects.gongHit(this, this.player.x, this.player.y - 20);
    }
    this.banner.setText('¡TUTORIAL COMPLETADO!').setVisible(true);

    this.time.delayedCall(1500, () => {
      this.returnToMenu();
    });
  }

  returnToMenu() {
    const onQuit = this.registry.get('onQuit');
    if (typeof onQuit === 'function') {
      onQuit();
    } else {
      this.scene.restart();
    }
  }

  update(time, delta) {
    if (!this.finished) {
      this.controller.update(delta);
    }

    // En el tutorial no te quedas atrapado sin vida ni sin munición
    if (this.controller.dead || this.controller.hp <= 0) {
      this.controller.dead = false;
      this.controller.refillHp();
      this.player.clearTint();
      this.player.setPosition(this.checkpoint.x, this.checkpoint.y);
      this.player.setVelocity(0, 0);
    }
    if (this.controller.ammo <= 0) {
      this.controller.refillAmmo();
    }

    for (const cp of this.checkpoints) {
      if (this.player.x >= cp.x && cp.x > this.checkpoint.x) {
        this.checkpoint = { x: cp.x, y: cp.y };
      }
    }

    if (this.player.y > GAME_CONFIG.height + 60) {
      this.player.setPosition(this.checkpoint.x, this.checkpoint.y);
      this.player.setVelocity(0, 0);
      this.cameras.main.flash(120, 20, 20, 30);
    }

    if (this.player.x < 24) this.player.x = 24;

    const atk = this.controller.attackHitbox;
    if (atk && atk.active) {
      if (!atk.hitSet) atk.hitSet = new Set();

      for (const orb of this.pogoOrbs) {
        if (!orb.active || atk.hitSet.has(orb)) continue;
        if (this.physics.overlap(atk, orb)) {
          atk.hitSet.add(orb);
          if (typeof Effects !== 'undefined') Effects.enemyHit(this, orb.x, orb.y);
          if (atk.attackDir === 'down' && !atk.pogoed) {
            atk.pogoed = true;
            this.controller.pogoBounce();
          }
        }
      }

      if (this.crystal && this.crystal.active && this.physics.overlap(atk, this.crystal)) {
        this.breakCrystal();
      }

      if (this.dummy && this.dummy.active && !atk.hitSet.has(this.dummy)) {
        if (this.physics.overlap(atk, this.dummy)) {
          atk.hitSet.add(this.dummy);
          this.controller.gainMana(2);
          if (typeof Effects !== 'undefined') Effects.enemyHit(this, this.dummy.x, this.dummy.y);
          if (atk.attackDir === 'down' && !atk.pogoed) {
            atk.pogoed = true;
            this.controller.pogoBounce();
          }
        }
      }
    }

    const lookAhead = this.controller.facing * 70;
    const targetY = Math.min(this.baseCamY, this.player.y - 40);
    this.camTarget.x = Phaser.Math.Linear(this.camTarget.x, this.player.x + lookAhead, 0.1);
    this.camTarget.y = Phaser.Math.Linear(this.camTarget.y, targetY, 0.1);

    const c = this.controller;
    this.hudText.setText(
      `TUTORIAL  |  Esc: pausa  |  Vida: ${c.hp}/${c.cfg.maxHp}  |  Maná: ${c.mana}/${c.cfg.maxMana}  |  Munición: ${c.ammo}/${c.cfg.maxAmmo}`
    );
  }
}
