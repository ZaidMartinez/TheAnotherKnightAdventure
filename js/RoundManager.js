// Gestor de rondas infinitas: conteo regresivo estilo pixel art, oleadas por dificultad,
// aviso con efecto de polvo antes de spawnear, y zona de descanso cada 3 rondas con
// objeto interactuable con el ataque (soporta pogo) para continuar a la siguiente ronda.
class RoundManager {
  constructor(scene, enemyManager, controller, worldW, floorY, camZoom) {
    this.scene = scene;
    this.enemyManager = enemyManager;
    this.controller = controller;
    this.worldW = worldW;
    this.floorY = floorY;
    this.camZoom = camZoom;

    this.round = 0;
    this.phase = 'intro'; // 'intro' | 'fighting' | 'intermission' | 'rest'
    this.pendingSpawns = 0;
    this.supplies = [];
    this.nextRoundTotem = null;
    this.nextRoundLabel = null;
    this.totemTriggered = false;

    this.waves = {
      low: [
        ['DB', 'DB'],
        ['DB', 'DM'],
        ['DB', 'DB', 'DM'],
        ['DM', 'DM']
      ],
      mid: [
        ['DM', 'DM'],
        ['DM', 'DM', 'DB'],
        ['DB', 'DB', 'DB'],
        ['DA']
      ],
      high: [
        ['DB', 'DA'],
        ['DB', 'DB', 'DA'],
        ['DM', 'DM', 'DA'],
        ['DA', 'DA']
      ]
    };

    this.pools = {
      DB: ['DB1', 'DB2', 'DB3'],
      DM: ['DM1', 'DM2', 'DM3'],
      DA: ['DA1', 'DA2', 'DA3']
    };

    this.flyingTypes = new Set(['DB2', 'DM3']);

    const W = GAME_CONFIG.width;
    const H = GAME_CONFIG.height;
    this.banner = scene.add.text(W / 2, H / 2 - 25, '', {
      fontFamily: "'Courier New', monospace",
      fontSize: '72px',
      fontStyle: 'bold',
      color: '#f5f0dc',
      stroke: '#0b0d12',
      strokeThickness: 10,
      align: 'center'
    }).setOrigin(0.5).setScrollFactor(0).setScale(1 / camZoom).setDepth(120).setVisible(false);

    this.subBanner = scene.add.text(W / 2, H / 2 + 28, '', {
      fontFamily: "'Courier New', monospace",
      fontSize: '22px',
      fontStyle: 'bold',
      color: '#cfd8e3',
      stroke: '#0b0d12',
      strokeThickness: 6,
      align: 'center'
    }).setOrigin(0.5).setScrollFactor(0).setScale(1 / camZoom).setDepth(120).setVisible(false);

    this.interactPrompt = scene.add.text(0, 0, '[↑ / E] Recoger', {
      fontFamily: "'Courier New', monospace",
      fontSize: '16px',
      fontStyle: 'bold',
      color: '#fff8e1',
      stroke: '#0b0d12',
      strokeThickness: 4
    }).setOrigin(0.5, 1).setDepth(30).setVisible(false);
  }

  start() {
    this.phase = 'intro';
    this.scene.time.delayedCall(1000, () => {
      this.runCountdown(['3', '2', '1', 'GO!'], () => {
        this.startNextRound();
      });
    });
  }

  runCountdown(steps, onDone) {
    let idx = 0;
    const showStep = () => {
      if (idx >= steps.length) {
        this.banner.setVisible(false);
        onDone();
        return;
      }
      const txt = steps[idx++];
      this.banner.setText(txt);
      this.banner.setColor(txt === 'GO!' ? '#ffd54f' : '#f5f0dc');
      this.banner.setVisible(true);
      this.banner.setScale((1 / this.camZoom) * 1.25);
      this.scene.tweens.add({
        targets: this.banner,
        scale: 1 / this.camZoom,
        duration: 220,
        ease: 'Back.easeOut'
      });
      this.scene.time.delayedCall(txt === 'GO!' ? 650 : 850, showStep);
    };
    showStep();
  }

  showRoundBanner(text, subtext = '', duration = 1200) {
    this.banner.setText(text);
    this.banner.setColor('#e8e4d4');
    this.banner.setVisible(true);
    this.banner.setScale(1 / this.camZoom);

    if (subtext) {
      this.subBanner.setText(subtext).setVisible(true);
    } else {
      this.subBanner.setVisible(false);
    }

    if (duration > 0) {
      this.scene.time.delayedCall(duration, () => {
        if (this.banner.text === text) {
          this.banner.setVisible(false);
          this.subBanner.setVisible(false);
        }
      });
    }
  }

  getDifficultyKey() {
    if (this.round >= 9) return 'high';
    if (this.round >= 5) return 'mid';
    return 'low';
  }

  startNextRound() {
    this.clearRestObjects();
    this.round++;
    this.phase = 'fighting';
    this.pendingSpawns = 0;

    const diff = this.getDifficultyKey();
    const variants = this.waves[diff];
    const wave = variants[Math.floor(Math.random() * variants.length)];

    this.showRoundBanner(`RONDA ${this.round}`, '', 1100);

    wave.forEach((tier, i) => {
      const pool = this.pools[tier];
      const enemyType = pool[Math.floor(Math.random() * pool.length)];
      this.pendingSpawns++;

      this.scene.time.delayedCall(250 + i * 260, () => {
        this.spawnEnemyWithDust(enemyType);
      });
    });
  }

  spawnEnemyWithDust(type) {
    const isFlying = this.flyingTypes.has(type);
    const margin = 90;
    const playerX = this.controller.sprite.x;

    let x = Phaser.Math.Between(margin, this.worldW - margin);
    let tries = 0;
    while (Math.abs(x - playerX) < 200 && tries < 10) {
      x = Phaser.Math.Between(margin, this.worldW - margin);
      tries++;
    }

    const dustY = isFlying ? 32 : this.floorY - 4;
    const spawnY = isFlying ? 75 : this.floorY - 46;

    if (typeof Effects !== 'undefined') {
      Effects.spawnDust(this.scene, x, dustY, isFlying);
    }
    this.scene.time.delayedCall(320, () => {
      if (this.controller.dead) return;
      if (typeof Effects !== 'undefined') {
        Effects.spawnDust(this.scene, x, dustY, isFlying);
      }
    });

    this.scene.time.delayedCall(680, () => {
      this.pendingSpawns = Math.max(0, this.pendingSpawns - 1);
      if (this.controller.dead || this.phase !== 'fighting') return;

      if (typeof Effects !== 'undefined') {
        Effects.spawnDust(this.scene, x, dustY, isFlying);
      }
      this.enemyManager.spawn(type, x, spawnY);
    });
  }

  enterRestPhase() {
    this.phase = 'rest';
    this.totemTriggered = false;
    this.clearRestObjects();

    this.showRoundBanner(
      'DESCANSO',
      'Recoge los suministros y golpea el Tótem para continuar',
      2400
    );

    const cx = this.worldW / 2;
    const supplyY = this.floorY - 18;

    const defs = [
      { kind: 'ammo', x: cx - 210, color: 0xffca28, label: 'MUNICIÓN' },
      { kind: 'hp',   x: cx - 70,  color: 0x66bb6a, label: 'VIDA FULL' },
      { kind: 'mana', x: cx + 70,  color: 0x42a5f5, label: 'MANÁ FULL' }
    ];

    defs.forEach(d => {
      const box = this.scene.add.rectangle(d.x, supplyY, 30, 30, d.color)
        .setStrokeStyle(2, 0xffffff)
        .setDepth(8);
      const tag = this.scene.add.text(d.x, supplyY - 24, d.label, {
        fontFamily: "'Courier New', monospace",
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#ffffff',
        stroke: '#0b0d12',
        strokeThickness: 3
      }).setOrigin(0.5, 1).setDepth(8);

      this.supplies.push({ kind: d.kind, box, tag, active: true });
    });

    const totemX = cx + 230;
    const totemY = this.floorY - 28;
    this.nextRoundTotem = this.scene.add.rectangle(totemX, totemY, 36, 54, 0xffb300)
      .setStrokeStyle(3, 0xffffff)
      .setDepth(9);
    this.scene.physics.add.existing(this.nextRoundTotem, true);

    this.nextRoundLabel = this.scene.add.text(totemX, totemY - 38, `SIGUIENTE RONDA (${this.round + 1})
[ATACA CON X]`, {
      fontFamily: "'Courier New', monospace",
      fontSize: '13px',
      fontStyle: 'bold',
      color: '#ffe082',
      stroke: '#0b0d12',
      strokeThickness: 4,
      align: 'center'
    }).setOrigin(0.5, 1).setDepth(9);
  }

  clearRestObjects() {
    this.supplies.forEach(s => {
      if (s.box.active) s.box.destroy();
      if (s.tag.active) s.tag.destroy();
    });
    this.supplies = [];
    this.interactPrompt.setVisible(false);

    if (this.nextRoundTotem && this.nextRoundTotem.active) this.nextRoundTotem.destroy();
    if (this.nextRoundLabel && this.nextRoundLabel.active) this.nextRoundLabel.destroy();
    this.nextRoundTotem = null;
    this.nextRoundLabel = null;
  }

  triggerNextRoundFromTotem() {
    if (this.totemTriggered) return;
    this.totemTriggered = true;

    if (this.nextRoundTotem && this.nextRoundTotem.active) {
      if (typeof Effects !== 'undefined') {
        Effects.gongHit(this.scene, this.nextRoundTotem.x, this.nextRoundTotem.y);
      }
      this.scene.cameras.main.shake(120, 0.008, true);
    }

    this.clearRestObjects();
    this.phase = 'intermission';
    this.scene.time.delayedCall(500, () => {
      if (!this.controller.dead) this.startNextRound();
    });
  }

  updateRest() {
    const px = this.controller.sprite.x;
    const py = this.controller.sprite.y;
    const k = this.controller.keys;
    const pressed = Phaser.Input.Keyboard.JustDown(k.up) || Phaser.Input.Keyboard.JustDown(k.interact);

    let closest = null;
    for (const s of this.supplies) {
      if (!s.active) continue;
      const dist = Phaser.Math.Distance.Between(px, py, s.box.x, s.box.y);
      if (dist < 62) {
        closest = s;
        break;
      }
    }

    if (closest) {
      this.interactPrompt.setPosition(closest.box.x, closest.box.y - 42);
      this.interactPrompt.setVisible(true);

      if (pressed) {
        if (closest.kind === 'ammo') this.controller.refillAmmo();
        else if (closest.kind === 'hp') this.controller.refillHp();
        else if (closest.kind === 'mana') this.controller.refillMana();

        closest.active = false;
        closest.box.destroy();
        closest.tag.destroy();
        this.interactPrompt.setVisible(false);
      }
    } else {
      this.interactPrompt.setVisible(false);
    }

    // Golpear el tótem con ataque (X, incluido pogo hacia abajo) o proyectil (Ctrl)
    if (this.nextRoundTotem && this.nextRoundTotem.active && !this.totemTriggered) {
      const atk = this.controller.attackHitbox;
      if (atk && atk.active && this.scene.physics.overlap(atk, this.nextRoundTotem)) {
        if (atk.attackDir === 'down' && !atk.pogoed) {
          atk.pogoed = true;
          this.controller.pogoBounce();
        }
        this.triggerNextRoundFromTotem();
        return;
      }

      this.scene.physics.overlap(this.controller.projectiles, this.nextRoundTotem, (objA, objB) => {
        const proj = (objA === this.nextRoundTotem) ? objB : objA;
        if (proj && proj.active) proj.destroy();
        this.triggerNextRoundFromTotem();
      });
    }
  }

  update() {
    if (this.controller.dead) return;

    if (this.phase === 'rest') {
      this.updateRest();
      return;
    }

    if (
      this.phase === 'fighting' &&
      this.pendingSpawns === 0 &&
      this.enemyManager.enemies.length === 0
    ) {
      this.phase = 'intermission';

      if (this.round % 3 === 0) {
        this.scene.time.delayedCall(900, () => {
          if (!this.controller.dead) this.enterRestPhase();
        });
      } else {
        this.scene.time.delayedCall(1500, () => {
          if (!this.controller.dead) this.startNextRound();
        });
      }
    }
  }
}
