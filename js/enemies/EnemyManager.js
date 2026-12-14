// Gestor de enemigos: registra las 9 clases, spawnea por tipo, conecta colisiones,
// otorga maná al golpear y activa el pogo cuando el jugador golpea hacia abajo.
const ENEMY_CLASSES = {
  DB1: EnemyDB1, DB2: EnemyDB2, DB3: EnemyDB3,
  DM1: EnemyDM1, DM2: EnemyDM2, DM3: EnemyDM3,
  DA1: EnemyDA1, DA2: EnemyDA2, DA3: EnemyDA3
};

class EnemyManager {
  constructor(scene, player, controller, solids) {
    this.scene = scene;
    this.player = player;
    this.controller = controller;
    this.solids = solids;
    this.enemies = [];

    this.enemyProjectiles = scene.physics.add.group();
    this.enemyHitboxes = scene.physics.add.group({ allowGravity: false });

    scene.physics.add.collider(this.enemyProjectiles, solids, (objA, objB) => {
      const proj = this.enemyProjectiles.contains(objA) ? objA : objB;
      if (proj && proj.active) proj.destroy();
    });

    scene.physics.add.overlap(player, this.enemyProjectiles, (objA, objB) => {
      const proj = (objA === player) ? objB : objA;
      if (!proj || !proj.active) return;
      this.controller.takeDamage(proj.damage || 1, proj.x);
      proj.destroy();
    });

    scene.physics.add.overlap(player, this.enemyHitboxes, (objA, objB) => {
      const hb = (objA === player) ? objB : objA;
      if (!hb || !hb.active) return;
      this.controller.takeDamage(hb.damage || 1, hb.x);
    });
  }

  spawn(type, x, y) {
    const Cls = ENEMY_CLASSES[type];
    if (!Cls) {
      console.warn('Tipo de enemigo desconocido:', type);
      return null;
    }
    const enemy = new Cls(this, x, y);
    this.enemies.push(enemy);

    this.scene.physics.add.overlap(this.player, enemy.sprite, () => {
      if (enemy.alive && enemy.sprite.active) {
        this.controller.takeDamage(enemy.damage, enemy.sprite.x);
      }
    });

    this.scene.physics.add.overlap(this.controller.projectiles, enemy.sprite, (objA, objB) => {
      const proj = (objA === enemy.sprite) ? objB : objA;
      if (!enemy.alive || !enemy.sprite.active || !proj || !proj.active) return;

      const projX = proj.x;
      proj.destroy();

      const prevHp = enemy.hp;
      enemy.takeDamage(1, projX);
      if (enemy.hp < prevHp) this.controller.gainMana(1);
    });

    return enemy;
  }

  clearAll() {
    this.enemies.forEach(e => e.die());
    this.enemies = [];
    this.enemyProjectiles.clear(true, true);
    this.enemyHitboxes.clear(true, true);
  }

  update(delta) {
    const atk = this.controller.attackHitbox;
    if (atk && atk.active) {
      if (!atk.hitSet) atk.hitSet = new Set();
      for (const e of this.enemies) {
        if (!e.alive || !e.sprite.active || atk.hitSet.has(e)) continue;
        if (this.scene.physics.overlap(atk, e.sprite)) {
          atk.hitSet.add(e);
          const prevHp = e.hp;
          e.takeDamage(1, this.player.x);
          if (e.hp < prevHp) this.controller.gainMana(1);

          // Pogo al golpear hacia abajo (rebota incluso sobre el escudo de DA3)
          if (atk.attackDir === 'down' && !atk.pogoed) {
            atk.pogoed = true;
            this.controller.pogoBounce();
          }
        }
      }
    }

    this.enemies = this.enemies.filter(e => {
      if (!e.alive || !e.sprite || !e.sprite.active || !e.sprite.body) return false;
      e.update(delta);
      return e.alive && e.sprite && e.sprite.active;
    });
  }
}
