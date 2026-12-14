// DM3 (Dificultad Media): vuela hacia el jugador para darle un espadazo avanzando un poco.
class EnemyDM3 extends Enemy {
  constructor(manager, x, y) {
    super(manager, x, y, {
      type: 'DM3',
      hp: 4,
      damage: 1,
      w: 36,
      h: 44,
      color: 0xec407a,
      flying: true
    });
    this.flySpeed = 165;
    this.attackRange = 110;
  }

  update(delta) {
    this.updateBase(delta);

    if (this.state === 'slash') {
      this.stateTimer -= delta;
      if (this.stateTimer <= 0) {
        this.state = 'idle';
        this.cd = 1000;
      }
      return;
    }

    const dx = this.player.x - this.sprite.x;
    const dy = this.player.y - this.sprite.y;
    const dist = Math.hypot(dx, dy);
    this.facePlayer();

    if (dist <= this.attackRange && this.cd <= 0) {
      this.state = 'slash';
      this.stateTimer = 260;
      this.sprite.setVelocity(this.facing * 260, 0);
      this.spawnSlash(36, 48, 38, 150, this.damage);
      this.playAnim('dm3-slash');
    } else if (dist < 500) {
      const angle = Math.atan2(dy, dx);
      this.sprite.setVelocity(Math.cos(angle) * this.flySpeed, Math.sin(angle) * this.flySpeed);
      this.playAnim('dm3-fly');
    } else {
      this.sprite.setVelocity(0, 0);
      this.playAnim('dm3-idle');
    }
  }
}
