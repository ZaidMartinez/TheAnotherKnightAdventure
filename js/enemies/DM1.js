// DM1 (Dificultad Media): ejecuta 3 espadazos hacia adelante avanzando un poco en cada uno si el jugador está cerca.
class EnemyDM1 extends Enemy {
  constructor(manager, x, y) {
    super(manager, x, y, {
      type: 'DM1',
      hp: 4,
      damage: 1,
      w: 38,
      h: 58,
      color: 0xffa726,
      flying: false
    });
    this.detectRange = 190;
    this.slashesLeft = 0;
  }

  update(delta) {
    this.updateBase(delta);

    if (this.state === 'combo') {
      this.stateTimer -= delta;
      if (this.stateTimer <= 0) {
        if (this.slashesLeft > 0) {
          this.doSlashStep();
        } else {
          this.state = 'idle';
          this.cd = 1200;
          this.sprite.setVelocityX(0);
        }
      }
      return;
    }

    const dist = this.distToPlayer();
    if (dist <= this.detectRange && this.cd <= 0) {
      this.facePlayer();
      this.state = 'combo';
      this.slashesLeft = 3;
      this.doSlashStep();
    } else if (dist < 420) {
      this.facePlayer();
      this.sprite.setVelocityX(this.facing * 120);
      this.playAnim('dm1-walk');
    } else {
      this.sprite.setVelocityX(0);
      this.playAnim('dm1-idle');
    }
  }

  doSlashStep() {
    this.slashesLeft--;
    this.stateTimer = 280;
    this.sprite.setVelocityX(this.facing * 230);
    this.spawnSlash(38, 46, 36, 140, this.damage);
    this.playAnim('dm1-slash');
  }
}
