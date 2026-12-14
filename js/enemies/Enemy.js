// Clase base compartida por todos los enemigos: físicas, vida, daño, destello blanco y partículas.
class Enemy {
  constructor(manager, x, y, cfg) {
    this.manager = manager;
    this.scene = manager.scene;
    this.cfg = cfg;

    this.hp = cfg.hp;
    this.maxHp = cfg.hp;
    this.damage = cfg.damage || 1;
    this.facing = -1; // -1 izquierda, 1 derecha
    this.state = 'idle';
    this.stateTimer = 0;
    this.cd = 0;
    this.hitFlash = 0;
    this.alive = true;

    const usaSheet = !!(cfg.sheet && this.scene.textures.exists(cfg.sheet));
    const texKey = usaSheet ? cfg.sheet : `enemy-${cfg.type}`;
    if (!usaSheet && !this.scene.textures.exists(texKey)) {
      const g = this.scene.make.graphics({ x: 0, y: 0, add: false });
      g.fillStyle(cfg.color);
      g.fillRect(0, 0, cfg.w, cfg.h);
      g.generateTexture(texKey, cfg.w, cfg.h);
      g.destroy();
    }

    this.sprite = this.scene.physics.add.sprite(x, y, texKey).setDepth(9);
    this.sprite.setCollideWorldBounds(true);
    this.sprite.enemyRef = this;

    if (cfg.flying) {
      this.sprite.body.setAllowGravity(false);
    }
    this.scene.physics.add.collider(this.sprite, manager.solids);
  }

  get player() {
    return this.manager.player;
  }

  distToPlayer() {
    return Phaser.Math.Distance.Between(this.sprite.x, this.sprite.y, this.player.x, this.player.y);
  }

  facePlayer() {
    this.facing = this.player.x >= this.sprite.x ? 1 : -1;
    this.sprite.setFlipX(this.facing < 0);
  }

  playAnim(key) {
    if (!this.scene.anims.exists(key)) return;
    const cur = this.sprite.anims.currentAnim;
    if (!cur || cur.key !== key) this.sprite.play(key);
  }

  spawnSlash(offsetX, w, h, duration, damage = this.damage) {
    const hb = this.scene.add.rectangle(
      this.sprite.x + this.facing * offsetX,
      this.sprite.y,
      w, h, 0xff5252, 0.55
    ).setDepth(11);
    this.scene.physics.add.existing(hb, false);
    hb.body.setAllowGravity(false);
    hb.body.moves = false;
    hb.damage = damage;
    hb.sourceEnemy = this;
    this.manager.enemyHitboxes.add(hb);

    this.scene.time.delayedCall(duration, () => {
      if (hb.active) hb.destroy();
    });
    return hb;
  }

  spawnGravityProjectile(vx, vy, w, h, damage = this.damage, color = 0xffab40) {
    const p = this.scene.add.rectangle(
      this.sprite.x + this.facing * (this.cfg.w / 2 + 10),
      this.sprite.y - 10,
      w, h, color
    ).setDepth(11);
    this.manager.enemyProjectiles.add(p);
    p.body.setAllowGravity(true);
    p.body.setVelocity(vx, vy);
    p.damage = damage;

    this.scene.time.delayedCall(3500, () => {
      if (p.active) p.destroy();
    });
  }

  takeDamage(amount, sourceX) {
    if (!this.alive || !this.sprite || !this.sprite.active) return;
    this.hp -= amount;
    this.hitFlash = 130;

    // Pintar completamente de blanco por un instante y soltar partículas
    this.sprite.setTintFill(0xffffff);
    if (typeof Effects !== 'undefined') {
      Effects.enemyHit(this.scene, this.sprite.x, this.sprite.y);
    }

    if (this.hp <= 0) this.die();
  }

  die() {
    this.alive = false;
    if (this.sprite && this.sprite.active) this.sprite.destroy();
  }

  updateBase(delta) {
    if (!this.alive || !this.sprite || !this.sprite.active || !this.sprite.body) return false;
    if (this.cd > 0) this.cd = Math.max(0, this.cd - delta);

    if (this.hitFlash > 0) {
      this.hitFlash -= delta;
      this.sprite.setTintFill(0xffffff);
    } else {
      this.sprite.clearTint();
    }
    return true;
  }

  update(delta) {
    this.updateBase(delta);
  }
}
