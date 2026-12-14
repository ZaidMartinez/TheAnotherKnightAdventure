// Escena del juego: jugador en el centro, suelo fijo y cámara estable estilo Hollow Knight,
// enemigos, rondas infinitas, polvo de spawn, descanso cada 3 rondas y efectos visuales.
class GameScene extends Phaser.Scene {
  constructor() {
    super('GameScene');
  }

  preload() {
    const C = GAME_CONFIG;
    this.load.on('loaderror', f => console.warn('No se pudo cargar:', f.src));
    [...C.backgrounds, ...C.props].forEach(a => this.load.image(a.key, a.path));

    (C.spritesheets || []).forEach(sh => this.load.spritesheet(sh.key, sh.path, {
      frameWidth: sh.frameWidth,
      frameHeight: sh.frameHeight,
      margin: sh.margin || 0,
      spacing: sh.spacing || 0
    }));
  }

  create() {
    const C = GAME_CONFIG;
    const W = C.width;
    const H = C.height;
    const worldW = C.worldWidth || W;

    this.mode = this.registry.get('mode') || 'play';
    if (this.mode === 'tutorial') {
      this.scene.start('TutorialScene');
      return;
    }
    this.cameras.main.setBackgroundColor('#0b0d12');

    // 1) Fondos
    C.backgrounds.forEach((bg, i) => {
      if (!this.textures.exists(bg.key)) return;
      if (bg.pixel) this.textures.get(bg.key).setFilter(Phaser.Textures.FilterMode.NEAREST);
      const img = this.add.image(worldW / 2, H, bg.key)
        .setOrigin(0.5, 1)
        .setScrollFactor(1)
        .setDepth(-100 + i);
      img.setScale(Math.max(worldW / img.width, H / img.height));
    });

    // 2) Decoración suelta
    C.props.forEach(p => {
      if (!this.textures.exists(p.key)) return;
      if (p.pixel) this.textures.get(p.key).setFilter(Phaser.Textures.FilterMode.NEAREST);
      const o = p.origin || [0.5, 0.5];
      this.add.image(p.x, p.y, p.key).setOrigin(o[0], o[1]).setScale(p.scale || 1).setDepth(-10);
    });

    // 3) Plataformas (cuerpos estáticos)
    this.solids = C.platforms.map(p => {
      const r = this.add.rectangle(p.x, p.y, p.w, p.h, 0x1b2230).setStrokeStyle(2, 0x34405a);
      r.setVisible(C.showPlatforms);
      this.physics.add.existing(r, true);
      return r;
    });

    // Detectar siempre el suelo principal real (la plataforma más ancha/baja)
    const mainFloor = (C.platforms || []).reduce((best, p) => {
      if (!best) return p;
      return (p.w > best.w || (p.w === best.w && p.y > best.y)) ? p : best;
    }, null);
    this.floorY = mainFloor ? (mainFloor.y - mainFloor.h / 2) : (H - 64);

    // 4) Animaciones
    (C.spritesheets || []).forEach(sh => {
      if (sh.pixel && this.textures.exists(sh.key)) {
        this.textures.get(sh.key).setFilter(Phaser.Textures.FilterMode.NEAREST);
      }
    });
    (C.animations || []).forEach(a => {
      if (this.anims.exists(a.key) || !this.textures.exists(a.sheet)) return;
      this.anims.create({
        key: a.key,
        frames: this.anims.generateFrameNumbers(
          a.sheet,
          a.frames ? { frames: a.frames } : { start: a.start, end: a.end }
        ),
        frameRate: a.frameRate || 8,
        repeat: a.repeat === undefined ? -1 : a.repeat
      });
    });

    // 5) Jugador (aparece centrado y apoyado sobre el suelo)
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

    const startX = worldW / 2;
    const startY = this.floorY - pl.h / 2 - 2;
    this.player = this.physics.add.sprite(startX, startY, usaSheet ? sheet.key : 'player-placeholder').setDepth(10);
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
      if (pl.anim && this.anims.exists(pl.anim)) this.player.play(pl.anim);
    }
    this.player.setCollideWorldBounds(true);
    this.physics.add.collider(this.player, this.solids);

    // 6) Mundo y cámara (Y anclada al suelo para que la altura visual del piso no varíe)
    const cam = this.cameras.main;
    const camZoom = 1.35;
    this.physics.world.setBounds(0, 0, worldW, H);
    cam.setBounds(0, 0, worldW, H);
    cam.setZoom(camZoom);

    this.baseCamY = this.floorY - 120;
    this.camTarget = this.add.zone(this.player.x, this.baseCamY, 1, 1);
    cam.centerOn(this.player.x, this.baseCamY);
    cam.startFollow(this.camTarget, false, 0.15, 0.15);

    // 7) Controlador, Enemigos y Gestor de Rondas
    this.controller = new PlayerController(this, this.player, this.solids);
    this.enemyManager = new EnemyManager(this, this.player, this.controller, this.solids);
    this.roundManager = new RoundManager(this, this.enemyManager, this.controller, worldW, this.floorY, camZoom);

    this.restartKey = this.input.keyboard.addKey('R');

    const hudX = (W - W / camZoom) / 2 + 24 / camZoom;
    const hudY = (H - H / camZoom) / 2 + 20 / camZoom;
    this.hudText = this.add.text(hudX, hudY, '', {
      fontFamily: "'Cormorant Garamond', Georgia, serif",
      fontSize: '22px',
      color: '#cfd8e3',
      stroke: '#0b0d12',
      strokeThickness: 4
    }).setScrollFactor(0).setScale(1 / camZoom).setDepth(100);

    this.roundManager.start();
  }

  update(time, delta) {
    this.controller.update(delta);
    this.enemyManager.update(delta);
    this.roundManager.update();

    if (this.controller.dead) {
      this.roundManager.banner.setText('HAS CAÍDO\n[R] Reintentar').setColor('#ef5350').setVisible(true);
      this.roundManager.subBanner.setVisible(false);
      if (Phaser.Input.Keyboard.JustDown(this.restartKey)) {
        this.scene.restart();
      }
    }

    // Seguimiento horizontal suave; Y solo sube si el jugador salta muy alto, manteniendo el suelo fijo
    const lookAhead = this.controller.facing * 70;
    const targetY = Math.min(this.baseCamY, this.player.y - 40);
    this.camTarget.x = Phaser.Math.Linear(this.camTarget.x, this.player.x + lookAhead, 0.1);
    this.camTarget.y = Phaser.Math.Linear(this.camTarget.y, targetY, 0.1);

    const c = this.controller;
    const r = this.roundManager;
    const estadoRonda = r.phase === 'rest' ? 'Descanso' : `Enemigos: ${this.enemyManager.enemies.length + r.pendingSpawns}`;
    this.hudText.setText(
      `Esc: pausa  |  Ronda: ${r.round}  |  Vida: ${c.hp}/${c.cfg.maxHp}  |  Maná: ${c.mana}/${c.cfg.maxMana}  |  Munición: ${c.ammo}/${c.cfg.maxAmmo}  |  ${estadoRonda}`
    );
  }
}
