// DA3 (Dificultad Alta): enemigo grande con escudo que patrulla el escenario.
// Al golpear el escudo, bloquea, vibra brevemente para avisar y da un espadazo visible
// sin avanzar (2 vidas) que lo deja vulnerable por unos segundos.
class EnemyDA3 extends Enemy {
  constructor(manager, x, y) {
    super(manager, x, y, {
      type: 'DA3',
      hp: 8,
      damage: 2,
      w: 56,
      h: 82,
      color: 0x78909c,
      flying: false
    });
    this.state = 'shield'; // 'shield' | 'counterWindup' | 'counter' | 'vulnerable'
    this.speed = 70;
    this.patrolDir = Math.random() < 0.5 ? -1 : 1;
    this.engageRange = 360;
    this.windupBaseX = x;

    // Representación visual del escudo al frente del enemigo
    this.shieldGfx = this.scene.add.rectangle(x + 32, y, 12, 68, 0x90caf9, 0.9)
      .setStrokeStyle(2, 0xffffff)
      .setDepth(10);
  }

  takeDamage(amount, sourceX) {
    if (!this.alive || !this.sprite || !this.sprite.active) return;

    const hitFromFront =
      (this.facing === 1 && sourceX >= this.sprite.x) ||
      (this.facing === -1 && sourceX <= this.sprite.x);

    if (this.state === 'shield' && hitFromFront) {
      this.windupBaseX = this.sprite.x;
      this.state = 'counterWindup';
      this.stateTimer = 280; // Aviso con vibración antes del espadazo
      this.sprite.setVelocityX(0);
      this.sprite.setTint(0x90caf9);
      if (typeof Effects !== 'undefined' && Effects.parrySpark) {
        Effects.parrySpark(this.scene, this.sprite.x + this.facing * 32, this.sprite.y);
      }
      this.playAnim('da3-block');
      return;
    }

    super.takeDamage(amount, sourceX);
  }

  die() {
    if (this.shieldGfx && this.shieldGfx.active) this.shieldGfx.destroy();
    super.die();
  }

  updateShieldVisual() {
    if (!this.shieldGfx || !this.shieldGfx.active) return;
    const showShield = this.state === 'shield' || this.state === 'counterWindup';
    this.shieldGfx.setVisible(showShield);
    if (showShield) {
      this.shieldGfx.setPosition(this.sprite.x + this.facing * 32, this.sprite.y);
      this.shieldGfx.setFillStyle(this.state === 'counterWindup' ? 0xffffff : 0x90caf9, 0.9);
    }
  }

  update(delta) {
    if (!this.updateBase(delta)) return;

    if (this.state === 'counterWindup') {
      this.sprite.setVelocityX(0);
      this.stateTimer -= delta;

      // Vibración rápida del cuerpo y escudo antes de soltar el espadazo
      const jitter = Phaser.Math.Between(-4, 4);
      this.sprite.x = this.windupBaseX + jitter;
      this.updateShieldVisual();

      if (this.stateTimer <= 0) {
        this.sprite.x = this.windupBaseX;
        this.state = 'counter';
        this.stateTimer = 280;
        const hb = this.spawnSlash(64, 78, 64, 280, this.damage);
        hb.setFillStyle(0xff1744, 0.72);
        hb.setStrokeStyle(3, 0xffffff);
        hb.setDepth(16);
        this.playAnim('da3-counter');
      }
      return;
    }

    if (this.state === 'counter') {
      this.sprite.setVelocityX(0);
      this.stateTimer -= delta;
      this.updateShieldVisual();
      if (this.stateTimer <= 0) {
        this.state = 'vulnerable';
        this.stateTimer = 2400;
      }
      return;
    }

    if (this.state === 'vulnerable') {
      this.sprite.setVelocityX(0);
      this.stateTimer -= delta;
      this.sprite.setTint(0xffe082);
      this.updateShieldVisual();
      this.playAnim('da3-vulnerable');
      if (this.stateTimer <= 0) {
        this.state = 'shield';
        this.sprite.clearTint();
      }
      return;
    }

    const dist = this.distToPlayer();
    const b = this.sprite.body;
    const worldW = this.scene.physics.world.bounds.width;

    if (dist <= this.engageRange) {
      this.facePlayer();
      if (Math.abs(this.player.x - this.sprite.x) > 70) {
        this.sprite.setVelocityX(this.facing * this.speed);
      } else {
        this.sprite.setVelocityX(0);
      }
    } else {
      if (b.blocked.right || this.sprite.x >= worldW - 50) this.patrolDir = -1;
      else if (b.blocked.left || this.sprite.x <= 50) this.patrolDir = 1;

      this.facing = this.patrolDir;
      this.sprite.setFlipX(this.facing < 0);
      this.sprite.setVelocityX(this.patrolDir * this.speed);
    }

    this.updateShieldVisual();
    this.playAnim('da3-shield');
  }
}
