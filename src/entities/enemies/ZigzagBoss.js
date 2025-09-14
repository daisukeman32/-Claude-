class ZigzagBoss {
    constructor(x, y) {
        this.type = 'ZIGZAG';
        this.x = x;
        this.y = y;
        this.rotation = 0;
        this.rotationSpeed = 0.02;
        this.coreSize = 16;
        this.spikes = [];
        this.currentAttack = null;
        this.attackTimer = 0;
        this.baseSpeed = 1.5;
        this.vx = 0;
        this.vy = 0;
        
        // スパイク初期化
        const spikeCount = 12;
        for (let i = 0; i < spikeCount; i++) {
            this.spikes.push({
                angle: (i / spikeCount) * Math.PI * 2,
                length: 8,
                maxLength: 16,
                extended: false,
                extension: 0
            });
        }
        
        // 攻撃パターン
        this.attacks = {
            SPIN_ATTACK: {
                duration: 3000,
                rotationSpeed: 0.1,
                movementSpeed: 2.0
            },
            DRILL_ATTACK: {
                duration: 2000,
                drillSpeed: 4.0,
                destructionWidth: 16
            },
            SCATTER_SHOT: {
                duration: 1000,
                projectileCount: 8,
                projectileSpeed: 3.0
            }
        };
        
        this.currentBehavior = 'SPIN_ATTACK';
        this.behaviorTimer = 0;
    }

    update(deltaTime, player, territoryMap) {
        this.updateMovement(deltaTime, player);
        this.updateRotation(deltaTime);
        this.updateSpikes(deltaTime);
        this.updateAttack(deltaTime, player, territoryMap);
        this.checkTerritoryDestruction(territoryMap);
    }

    updateMovement(deltaTime, player) {
        if (this.currentBehavior === 'DRILL_ATTACK' && player && player.isAlive) {
            // ドリル攻撃時はプレイヤーに向かって突進
            const dx = player.x - this.x;
            const dy = player.y - this.y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            
            if (distance > 5) {
                const speed = this.attacks.DRILL_ATTACK.drillSpeed;
                this.vx = (dx / distance) * speed;
                this.vy = (dy / distance) * speed;
            }
        } else if (this.currentBehavior === 'SPIN_ATTACK') {
            // スピン攻撃時はランダム移動
            if (Math.random() < 0.02) {
                this.vx = (Math.random() - 0.5) * this.attacks.SPIN_ATTACK.movementSpeed;
                this.vy = (Math.random() - 0.5) * this.attacks.SPIN_ATTACK.movementSpeed;
            }
        } else {
            // 通常移動
            this.vx *= 0.95; // 減速
            this.vy *= 0.95;
        }

        // 移動
        this.x += this.vx;
        this.y += this.vy;

        // 画面境界でバウンド
        if (this.x <= this.coreSize || this.x >= 320 - this.coreSize) {
            this.vx = -this.vx;
            this.x = Math.max(this.coreSize, Math.min(320 - this.coreSize, this.x));
        }
        if (this.y <= this.coreSize || this.y >= 240 - this.coreSize) {
            this.vy = -this.vy;
            this.y = Math.max(this.coreSize, Math.min(240 - this.coreSize, this.y));
        }
    }

    updateRotation(deltaTime) {
        if (this.currentBehavior === 'SPIN_ATTACK') {
            this.rotation += this.attacks.SPIN_ATTACK.rotationSpeed;
        } else {
            this.rotation += this.rotationSpeed;
        }
    }

    updateSpikes(deltaTime) {
        this.spikes.forEach(spike => {
            if (this.currentBehavior === 'SPIN_ATTACK') {
                // スピン攻撃時はスパイクを伸ばす
                spike.extended = true;
                spike.extension = Math.min(1, spike.extension + 0.1);
            } else if (this.currentBehavior === 'DRILL_ATTACK') {
                // ドリル攻撃時は前方のスパイクのみ伸ばす
                const forwardAngle = Math.atan2(this.vy, this.vx);
                const angleDiff = Math.abs(this.normalizeAngle(spike.angle - forwardAngle));
                spike.extended = angleDiff < Math.PI / 4;
                
                if (spike.extended) {
                    spike.extension = Math.min(1, spike.extension + 0.2);
                } else {
                    spike.extension = Math.max(0, spike.extension - 0.1);
                }
            } else {
                // 通常時はスパイクを収納
                spike.extended = false;
                spike.extension = Math.max(0, spike.extension - 0.05);
            }
            
            spike.length = spike.maxLength * (0.5 + spike.extension * 0.5);
        });
    }

    updateAttack(deltaTime, player, territoryMap) {
        this.behaviorTimer += deltaTime;
        const config = this.attacks[this.currentBehavior];
        
        if (this.behaviorTimer >= config.duration) {
            this.switchAttack();
            this.behaviorTimer = 0;
        }

        // ドリル攻撃の領域破壊
        if (this.currentBehavior === 'DRILL_ATTACK') {
            this.performDrillDestruction(territoryMap);
        }
    }

    performDrillDestruction(territoryMap) {
        const destructionWidth = this.attacks.DRILL_ATTACK.destructionWidth;
        const tilesToDestroy = Math.ceil(destructionWidth / territoryMap.tileSize);
        
        for (let dx = -tilesToDestroy; dx <= tilesToDestroy; dx++) {
            for (let dy = -tilesToDestroy; dy <= tilesToDestroy; dy++) {
                const tx = Math.floor(this.x / territoryMap.tileSize) + dx;
                const ty = Math.floor(this.y / territoryMap.tileSize) + dy;
                
                if (territoryMap.isFilledTile(tx, ty)) {
                    territoryMap.setTile(tx, ty, territoryMap.EMPTY);
                }
            }
        }
    }

    checkTerritoryDestruction(territoryMap) {
        // スパイクによる領域破壊
        if (this.currentBehavior === 'SPIN_ATTACK') {
            this.spikes.forEach(spike => {
                if (spike.extended) {
                    const spikeX = this.x + Math.cos(spike.angle + this.rotation) * spike.length;
                    const spikeY = this.y + Math.sin(spike.angle + this.rotation) * spike.length;
                    const tx = Math.floor(spikeX / territoryMap.tileSize);
                    const ty = Math.floor(spikeY / territoryMap.tileSize);
                    
                    if (territoryMap.isFilledTile(tx, ty)) {
                        territoryMap.setTile(tx, ty, territoryMap.EMPTY);
                    }
                }
            });
        }
    }

    switchAttack() {
        const attacks = ['SPIN_ATTACK', 'DRILL_ATTACK', 'SCATTER_SHOT'];
        const currentIndex = attacks.indexOf(this.currentBehavior);
        this.currentBehavior = attacks[(currentIndex + 1) % attacks.length];
    }

    normalizeAngle(angle) {
        while (angle > Math.PI) angle -= 2 * Math.PI;
        while (angle < -Math.PI) angle += 2 * Math.PI;
        return angle;
    }

    getCollisionBox() {
        return {
            x: this.x - this.coreSize / 2,
            y: this.y - this.coreSize / 2,
            width: this.coreSize,
            height: this.coreSize
        };
    }
}