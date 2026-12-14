// DA1 (Dificultad Alta): enemigo grande que vibra brevemente para avisar y luego embiste
// en línea recta horizontal hacia el jugador (quita 2 vidas).
class EnemyDA1 extends Enemy {
  constructor(manager, x, y) {
    super(manager, x, y, {
      type: 'DA1',
      hp: 7,
      damage: 2,
      w: 58,
      h: 78,
      color: 0xef5350,
      flying: false
    });
    this.detectRange = 540;
    this.chargeSpeed = 580;
    this.windupBaseX = x;
  }

  update(delta) {
    if (!this.updateBase(delta)) return;

    if (this.state === 'windup') {
      this.sprite.setVelocityX(0);
      this.playAnim('da1-windup');
      this.stateTimer -= delta;

      // Vibración rápida del cuerpo antes de lanzarse
      const jitter = Phaser.Math.Between(-4, 4);
      this.sprite.x = this.windupBaseX + jitter;

      if (this.stateTimer <= 0) {
        this.sprite.x = this.windupBaseX;
        this.state = 'charge';
        this.stateTimer = 750;
      }
      return;
    }

    if (this.state === 'charge') {
      this.stateTimer -= delta;
      this.sprite.setVelocityX(this.facing * this.chargeSpeed);
      this.playAnim('da1-charge');
      if (this.stateTimer <= 0 || this.sprite.body.blocked.left || this.sprite.body.blocked.right) {
        this.state = 'idle';
        this.cd = 1500;
        this.sprite.setVelocityX(0);
      }
      return;
    }

    const dx = Math.abs(this.player.x - this.sprite.x);
    const dy = Math.abs(this.player.y - this.sprite.y);
    if (dx <= this.detectRange && dy < 140 && this.cd <= 0) {
      this.facePlayer();
      this.windupBaseX = this.sprite.x;
      this.state = 'windup';
      this.stateTimer = 420;
    } else {
      this.sprite.setVelocityX(0);
      this.playAnim('da1-idle');
    }
  }
}
