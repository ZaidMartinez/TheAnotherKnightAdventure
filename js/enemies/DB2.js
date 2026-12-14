// DB2 (Dificultad Baja): enemigo pequeño volador que se abalanza en vertical u horizontal hacia el jugador.
class EnemyDB2 extends Enemy {
  constructor(manager, x, y) {
    super(manager, x, y, {
      type: 'DB2',
      hp: 2,
      damage: 1,
      w: 28,
      h: 28,
      color: 0x26c6da,
      flying: true
    });
    this.detectRange = 360;
    this.lungeSpeed = 420;
    this.flySpeed = 120;
  }

  update(delta) {
    this.updateBase(delta);

    if (this.state === 'lunge') {
      this.stateTimer -= delta;
      this.playAnim('db2-lunge');
      if (this.stateTimer <= 0 || this.sprite.body.blocked.none === false) {
        this.state = 'idle';
        this.cd = 1100;
        this.sprite.setVelocity(0, 0);
      }
      return;
    }

    const dx = this.player.x - this.sprite.x;
    const dy = this.player.y - this.sprite.y;
    const dist = Math.hypot(dx, dy);

    if (dist < this.detectRange && this.cd <= 0) {
      this.state = 'lunge';
      this.stateTimer = 550;
      if (Math.abs(dx) < Math.abs(dy)) {
        this.sprite.setVelocity(0, Math.sign(dy || 1) * this.lungeSpeed);
      } else {
        this.facing = Math.sign(dx || 1);
        this.sprite.setFlipX(this.facing < 0);
        this.sprite.setVelocity(this.facing * this.lungeSpeed, 0);
      }
    } else if (dist < this.detectRange * 1.4) {
      this.facePlayer();
      const angle = Math.atan2(dy - 80, dx);
      this.sprite.setVelocity(Math.cos(angle) * this.flySpeed, Math.sin(angle) * this.flySpeed);
      this.playAnim('db2-fly');
    } else {
      this.sprite.setVelocity(0, 0);
      this.playAnim('db2-idle');
    }
  }
}
