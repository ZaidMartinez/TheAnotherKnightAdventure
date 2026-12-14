// Controlador del jugador: movimiento, salto variable, wall-jump, dash, roll,
// ataque direccional (lados, arriba y abajo en el aire con pogo), parry, curación con maná (10),
// proyectiles con munición, retroceso, i-frames, vibración de cámara proporcional al daño y partículas.
class PlayerController {
  constructor(scene, sprite, solids) {
    this.scene = scene;
    this.sprite = sprite;
    this.solids = solids;

    this.cfg = {
      walkSpeed: 280,
      runSpeed: 440,
      jumpVelocity: -780,
      jumpCutMultiplier: 0.45,
      coyoteMs: 90,

      wallSlideSpeed: 150,
      wallJumpVelX: 460,
      wallJumpVelY: -760,
      wallJumpLockMs: 160,

      groundDashSpeed: 640,
      groundDashDuration: 180,
      airDashSpeed: 660,
      airDashLift: -260,
      airDashDuration: 280,
      dashCooldown: 400,

      rollSpeed: 540,
      rollDuration: 320,
      rollCooldown: 650,

      attackDuration: 140,
      attackCooldown: 300,
      attackRange: 54,
      attackRangeY: 56,
      pogoVelocity: -640,

      parryDuration: 500,
      parryCooldown: 900,

      healDuration: 3000,
      healAmount: 3,
      healManaCost: 10,

      projSpeed: 760,
      projCooldown: 450,
      projLifeMs: 1200,

      maxHp: 5,
      maxMana: 10,
      maxAmmo: 6,

      knockbackX: 320,
      knockbackY: -260,
      knockbackDuration: 180,
      postKnockbackInvulnMs: 800
    };

    // ── Recursos y estado ──
    this.hp = this.cfg.maxHp;
    this.mana = 0;
    this.ammo = this.cfg.maxAmmo;
    this.dead = false;

    this.facing = 1;
    this.state = 'normal'; // 'normal' | 'dash' | 'airdash' | 'roll' | 'parry' | 'heal' | 'hurt'
    this.stateTimer = 0;
    this.coyoteTimer = 0;
    this.wallJumpLockTimer = 0;
    this.canAirDash = true;
    this.invincible = false;
    this.invulnTimer = 0;

    this.attackHitbox = null;
    this.attackFacing = 1;
    this.attackDir = 'side'; // 'side' | 'up' | 'down'

    this.cd = { dash: 0, roll: 0, attack: 0, parry: 0, proj: 0 };

    this.projectiles = scene.physics.add.group({ allowGravity: false });
    scene.physics.add.collider(this.projectiles, this.solids, (objA, objB) => {
      const proj = this.projectiles.contains(objA) ? objA : objB;
      if (proj && proj.active) proj.destroy();
    });

    const K = Phaser.Input.Keyboard.KeyCodes;
    this.keys = scene.input.keyboard.addKeys({
      left: K.LEFT,
      right: K.RIGHT,
      up: K.UP,
      down: K.DOWN,
      jump: K.Z,
      run: K.SHIFT,
      attack: K.X,
      parry: K.C,
      heal: K.A,
      shoot: K.CTRL,
      interact: K.E
    });
  }

  gainMana(amount = 1) {
    this.mana = Math.min(this.cfg.maxMana, this.mana + amount);
  }

  refillAmmo() {
    this.ammo = this.cfg.maxAmmo;
  }

  refillHp() {
    this.hp = this.cfg.maxHp;
  }

  refillMana() {
    this.mana = this.cfg.maxMana;
  }

  // Rebote vertical al golpear hacia abajo un enemigo u objeto golpeable (estilo Hollow Knight)
  pogoBounce() {
    this.sprite.setVelocityY(this.cfg.pogoVelocity);
    this.canAirDash = true;
    if (typeof Effects !== 'undefined' && Effects.pogoSpark) {
      Effects.pogoSpark(this.scene, this.sprite.x, this.sprite.y + 34);
    }
  }

  update(delta) {
    if (this.dead) {
      this.sprite.setVelocityX(0);
      return;
    }

    for (const key in this.cd) {
      if (this.cd[key] > 0) this.cd[key] = Math.max(0, this.cd[key] - delta);
    }
    if (this.invulnTimer > 0) {
      this.invulnTimer = Math.max(0, this.invulnTimer - delta);
      if (this.invulnTimer <= 0 && this.state !== 'roll' && this.state !== 'hurt') {
        this.invincible = false;
      }
    }
    if (this.wallJumpLockTimer > 0) {
      this.wallJumpLockTimer = Math.max(0, this.wallJumpLockTimer - delta);
    }

    const p = this.sprite;
    const onFloor = p.body.blocked.down || p.body.touching.down;

    if (onFloor) {
      this.coyoteTimer = this.cfg.coyoteMs;
      this.canAirDash = true;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - delta);
    }

    // Mantener la hitbox de ataque pegada al jugador según su dirección
    if (this.attackHitbox && this.attackHitbox.active) {
      if (this.attackDir === 'up') {
        this.attackHitbox.setPosition(p.x, p.y - this.cfg.attackRangeY);
      } else if (this.attackDir === 'down') {
        this.attackHitbox.setPosition(p.x, p.y + this.cfg.attackRangeY);
      } else {
        this.attackHitbox.setPosition(p.x + this.attackFacing * this.cfg.attackRange, p.y);
      }
    }

    // 1) Estados con temporizador
    if (this.state !== 'normal') {
      this.stateTimer -= delta;
      if (this.state === 'heal') {
        p.setVelocity(0, 0);
        if (this.stateTimer <= 0) this.finishHeal();
      } else if (this.state === 'parry') {
        p.setVelocityX(0);
        if (this.stateTimer <= 0) this.endState();
      } else if (this.state === 'roll') {
        p.setVelocityX(this.facing * this.cfg.rollSpeed);
        if (this.stateTimer <= 0) {
          this.invincible = this.invulnTimer > 0;
          this.endState();
        }
      } else if (this.state === 'dash') {
        p.setVelocityX(this.facing * this.cfg.groundDashSpeed);
        if (this.stateTimer <= 0) this.endState();
      } else if (this.state === 'airdash') {
        p.setVelocityX(this.facing * this.cfg.airDashSpeed);
        if (this.stateTimer <= 0 || onFloor) this.endState();
      } else if (this.state === 'hurt') {
        if (this.stateTimer <= 0) {
          this.invincible = true;
          this.invulnTimer = this.cfg.postKnockbackInvulnMs;
          this.endState();
        }
      }
      this.updateVisuals();
      return;
    }

    // 2) Acciones que interrumpen el movimiento normal
    const k = this.keys;
    const shiftJustDown = Phaser.Input.Keyboard.JustDown(k.run);
    const downJustDown = Phaser.Input.Keyboard.JustDown(k.down);
    const dir = (k.right.isDown ? 1 : 0) - (k.left.isDown ? 1 : 0);

    const rollPressed = (shiftJustDown && k.down.isDown) || (downJustDown && k.run.isDown);
    if (rollPressed && this.cd.roll <= 0) {
      if (dir !== 0) {
        this.facing = dir;
        p.setFlipX(dir < 0);
      }
      this.startRoll();
      return;
    }

    if (
      Phaser.Input.Keyboard.JustDown(k.heal) &&
      this.hp < this.cfg.maxHp &&
      this.mana >= this.cfg.healManaCost
    ) {
      this.startHeal();
      return;
    }

    if (Phaser.Input.Keyboard.JustDown(k.parry) && this.cd.parry <= 0) {
      this.startParry();
      return;
    }

    if (shiftJustDown && !k.down.isDown && this.cd.dash <= 0) {
      if (dir !== 0) {
        this.facing = dir;
        p.setFlipX(dir < 0);
      }
      if (onFloor) {
        this.startGroundDash();
        return;
      } else if (this.canAirDash) {
        this.startAirDash();
        return;
      }
    }

    // 3) Pared y deslizamiento
    const onLeftWall = !onFloor && (p.body.blocked.left || p.body.touching.left);
    const onRightWall = !onFloor && (p.body.blocked.right || p.body.touching.right);
    const pressingIntoWall = (onLeftWall && k.left.isDown) || (onRightWall && k.right.isDown);

    if (pressingIntoWall && p.body.velocity.y > this.cfg.wallSlideSpeed) {
      p.setVelocityY(this.cfg.wallSlideSpeed);
    }

    // 4) Caminar / Correr
    if (this.wallJumpLockTimer <= 0) {
      if (dir !== 0) {
        this.facing = dir;
        p.setFlipX(dir < 0);
      }
      const speed = (onFloor && k.run.isDown) ? this.cfg.runSpeed : this.cfg.walkSpeed;
      p.setVelocityX(dir * speed);
    }

    // 5) Salto en pared o salto normal (Z)
    if (Phaser.Input.Keyboard.JustDown(k.jump)) {
      if (pressingIntoWall) {
        const pushDir = onLeftWall ? 1 : -1;
        this.facing = pushDir;
        p.setFlipX(pushDir < 0);
        p.setVelocity(pushDir * this.cfg.wallJumpVelX, this.cfg.wallJumpVelY);
        this.wallJumpLockTimer = this.cfg.wallJumpLockMs;
        this.canAirDash = true;
      } else if (this.coyoteTimer > 0) {
        p.setVelocityY(this.cfg.jumpVelocity);
        this.coyoteTimer = 0;
      }
    }
    if (Phaser.Input.Keyboard.JustUp(k.jump) && p.body.velocity.y < -150) {
      p.setVelocityY(p.body.velocity.y * this.cfg.jumpCutMultiplier);
    }

    // 6) Atacar (X: lados, arriba, o abajo en el aire) y Disparar (Ctrl)
    if (Phaser.Input.Keyboard.JustDown(k.attack) && this.cd.attack <= 0) this.doAttack(onFloor);
    if (Phaser.Input.Keyboard.JustDown(k.shoot) && this.cd.proj <= 0 && this.ammo > 0) this.doShoot();

    this.animate(dir, onFloor);
    this.updateVisuals();
  }

  startGroundDash() {
    this.state = 'dash';
    this.stateTimer = this.cfg.groundDashDuration;
    this.cd.dash = this.cfg.dashCooldown;
    this.sprite.setVelocityX(this.facing * this.cfg.groundDashSpeed);
  }

  startAirDash() {
    this.state = 'airdash';
    this.stateTimer = this.cfg.airDashDuration;
    this.canAirDash = false;
    this.cd.dash = this.cfg.dashCooldown;
    this.sprite.body.allowGravity = true;
    this.sprite.setVelocity(this.facing * this.cfg.airDashSpeed, this.cfg.airDashLift);
  }

  startRoll() {
    this.state = 'roll';
    this.stateTimer = this.cfg.rollDuration;
    this.cd.roll = this.cfg.rollCooldown;
    this.invincible = true;
    this.sprite.setVelocityX(this.facing * this.cfg.rollSpeed);
  }

  startParry() {
    this.state = 'parry';
    this.stateTimer = this.cfg.parryDuration;
    this.cd.parry = this.cfg.parryCooldown;
    this.sprite.setVelocityX(0);
  }

  startHeal() {
    this.state = 'heal';
    this.stateTimer = this.cfg.healDuration;
    this.sprite.body.allowGravity = false;
    this.sprite.setVelocity(0, 0);
  }

  finishHeal() {
    this.mana = Math.max(0, this.mana - this.cfg.healManaCost);
    this.hp = Math.min(this.cfg.maxHp, this.hp + this.cfg.healAmount);
    this.sprite.body.allowGravity = true;
    this.endState();
  }

  endState() {
    this.state = 'normal';
    this.stateTimer = 0;
    this.sprite.body.allowGravity = true;
  }

  doAttack(onFloor) {
    this.cd.attack = this.cfg.attackCooldown;
    if (this.attackHitbox && this.attackHitbox.active) this.attackHitbox.destroy();

    const p = this.sprite;
    const k = this.keys;
    this.attackFacing = this.facing;

    let x, y, w, h;
    if (k.up.isDown) {
      this.attackDir = 'up';
      x = p.x;
      y = p.y - this.cfg.attackRangeY;
      w = 44;
      h = 54;
    } else if (!onFloor && k.down.isDown) {
      this.attackDir = 'down';
      x = p.x;
      y = p.y + this.cfg.attackRangeY;
      w = 44;
      h = 54;
    } else {
      this.attackDir = 'side';
      x = p.x + this.attackFacing * this.cfg.attackRange;
      y = p.y;
      w = 52;
      h = 36;
    }

    const hb = this.scene.add.rectangle(x, y, w, h, 0xffe082, 0.55).setDepth(12);
    this.scene.physics.add.existing(hb, false);
    hb.body.setAllowGravity(false);
    hb.body.moves = false;
    hb.attackDir = this.attackDir;
    hb.pogoed = false;

    this.attackHitbox = hb;
    this.scene.time.delayedCall(this.cfg.attackDuration, () => {
      if (hb.active) hb.destroy();
      if (this.attackHitbox === hb) this.attackHitbox = null;
    });
  }

  doShoot() {
    this.cd.proj = this.cfg.projCooldown;
    this.ammo = Math.max(0, this.ammo - 1);

    const p = this.sprite;
    const shot = this.scene.add.rectangle(
      p.x + this.facing * 30, p.y - 4, 18, 8, 0x80deea
    ).setDepth(12);
    this.projectiles.add(shot);
    shot.body.setVelocityX(this.facing * this.cfg.projSpeed);
    this.scene.time.delayedCall(this.cfg.projLifeMs, () => {
      if (shot.active) shot.destroy();
    });
  }

  takeDamage(amount = 1, sourceX = null) {
    if (this.dead) return 'dead';

    if (this.state === 'parry') {
      this.hp = Math.min(this.cfg.maxHp, this.hp + 1);
      this.invincible = true;
      this.invulnTimer = 400;
      this.endState();
      this.scene.cameras.main.shake(100, 0.006, true);
      if (typeof Effects !== 'undefined') {
        Effects.parrySpark(this.scene, this.sprite.x, this.sprite.y);
      }
      return 'parried';
    }

    if (this.invincible) return 'dodged';

    if (this.state === 'heal') this.endState();

    this.hp = Math.max(0, this.hp - amount);

    // Vibración proporcional al daño: tenue para 1 de daño, fuerte (actual) para 2+ de daño
    const heavyHit = amount >= 2;
    this.scene.cameras.main.shake(
      heavyHit ? 240 : 150,
      heavyHit ? 0.02 : 0.007,
      true
    );
    this.scene.cameras.main.flash(
      heavyHit ? 110 : 75,
      220, 40, 40, true
    );
    if (typeof Effects !== 'undefined') {
      Effects.playerHit(this.scene, this.sprite.x, this.sprite.y);
    }

    if (this.hp <= 0) {
      this.dead = true;
      this.endState();
      this.sprite.setTint(0x616161);
      return 'dead';
    }

    this.invincible = true;
    const knockDir = sourceX !== null ? (this.sprite.x < sourceX ? -1 : 1) : -this.facing;
    this.state = 'hurt';
    this.stateTimer = this.cfg.knockbackDuration;
    this.sprite.body.allowGravity = true;
    this.sprite.setVelocity(knockDir * this.cfg.knockbackX, this.cfg.knockbackY);

    return 'hit';
  }

  animate(dir, onFloor) {
    const p = this.sprite;
    const name = !onFloor ? 'jump' : (dir ? 'run' : 'idle');
    if (this.scene.anims.exists(name) && (!p.anims.currentAnim || p.anims.currentAnim.key !== name)) {
      p.play(name);
    }
  }

  updateVisuals() {
    const p = this.sprite;

    if (this.invulnTimer > 0 && this.state !== 'hurt') {
      p.setAlpha(Math.floor(this.invulnTimer / 70) % 2 === 0 ? 0.4 : 1);
    } else {
      p.setAlpha(1);
    }

    if (this.state === 'parry') p.setTint(0x4fc3f7);
    else if (this.state === 'heal') p.setTint(0x81c784);
    else if (this.state === 'roll') p.setTint(0xb39ddb);
    else if (this.state === 'dash' || this.state === 'airdash') p.setTint(0xffb74d);
    else if (this.state === 'hurt') p.setTintFill(0xffffff);
    else p.clearTint();
  }
}
