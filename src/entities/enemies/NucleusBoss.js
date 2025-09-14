class NucleusBoss {
    constructor(x, y) {
        this.type = 'NUCLEUS';
        this.coreX = x;
        this.coreY = y;
        this.coreSize = 24;
        this.satellites = [];
        this.orbitAngle = 0;
        this.pulseTimer = 0;
        this.pulseInterval = 2000; // 2秒毎のパルス
        this.baseSpeed = 0.8;
        this.currentBehavior = 'FLOAT';
        this.behaviorTimer = 0;
        
        // 衛星初期化
        const satelliteCount = 6;
        for (let i = 0; i < satelliteCount; i++) {
            this.satellites.push({
                angle: (i / satelliteCount) * Math.PI * 2,
                radius: 48,
                phase: 0,
                orbitSpeed: 0.05
            });
        }
        
        // 行動パターン
        this.behaviors = {
            FLOAT: {
                duration: 4000,
                movement: 'SLOW_DRIFT'
            },
            PULSE_ATTACK: {
                duration: 2000,
                satellitesSpeed: 2.0
            },
            TERRITORY_SCAN: {
                duration: 6000,
                scanRadius: 64
            }
        };
        
        // 移動用
        this.vx = (Math.random() - 0.5) * this.baseSpeed;
        this.vy = (Math.random() - 0.5) * this.baseSpeed;
    }

    update(deltaTime, player, territoryMap) {
        this.updateCore(deltaTime, player);
        this.updateSatellites(deltaTime);
        this.updatePulseAttack(deltaTime, territoryMap);
        this.updateBehavior(deltaTime, player, territoryMap);
    }

    updateCore(deltaTime, player) {
        // 基本的な浮遊移動
        this.coreX += this.vx;
        this.coreY += this.vy;

        // 画面境界でバウンド
        if (this.coreX <= this.coreSize || this.coreX >= 320 - this.coreSize) {
            this.vx = -this.vx;
            this.coreX = Math.max(this.coreSize, Math.min(320 - this.coreSize, this.coreX));
        }
        if (this.coreY <= this.coreSize || this.coreY >= 240 - this.coreSize) {
            this.vy = -this.vy;
            this.coreY = Math.max(this.coreSize, Math.min(240 - this.coreSize, this.coreY));
        }

        // プレイヤーに向かってゆっくり移動
        if (player && player.isAlive && this.currentBehavior === 'TERRITORY_SCAN') {
            const dx = player.x - this.coreX;
            const dy = player.y - this.coreY;
            const distance = Math.sqrt(dx * dx + dy * dy);
            
            if (distance > 50) {
                this.vx += (dx / distance) * 0.01;
                this.vy += (dy / distance) * 0.01;
                
                // 速度制限
                const speed = Math.sqrt(this.vx * this.vx + this.vy * this.vy);
                if (speed > this.baseSpeed * 1.5) {
                    this.vx = (this.vx / speed) * this.baseSpeed * 1.5;
                    this.vy = (this.vy / speed) * this.baseSpeed * 1.5;
                }
            }
        }
    }

    updateSatellites(deltaTime) {
        // 衛星の回転
        this.orbitAngle += 0.01;
        
        this.satellites.forEach((satellite, index) => {
            // 各衛星の軌道更新
            satellite.angle += satellite.orbitSpeed;
            
            // パルス攻撃時は衛星が拡張・収縮
            if (this.currentBehavior === 'PULSE_ATTACK') {
                satellite.phase += 0.1;
                satellite.radius = 48 + Math.sin(satellite.phase) * 20;
            } else {
                satellite.radius = 48;
                satellite.phase = 0;
            }
        });
    }

    updatePulseAttack(deltaTime, territoryMap) {
        this.pulseTimer += deltaTime;
        
        if (this.pulseTimer >= this.pulseInterval) {
            this.pulseAttack(territoryMap);
            this.pulseTimer = 0;
        }
    }

    updateBehavior(deltaTime, player, territoryMap) {
        this.behaviorTimer += deltaTime;
        const config = this.behaviors[this.currentBehavior];
        
        if (this.behaviorTimer >= config.duration) {
            this.switchBehavior();
            this.behaviorTimer = 0;
        }
    }

    pulseAttack(territoryMap) {
        // パルス波による領域破壊
        const maxRadius = 80;
        const pulseSpeed = 4;
        
        for (let radius = 0; radius <= maxRadius; radius += pulseSpeed) {
            setTimeout(() => {
                this.destroyInRadius(territoryMap, radius, radius + pulseSpeed);
            }, (radius / pulseSpeed) * 50);
        }
    }

    destroyInRadius(territoryMap, innerRadius, outerRadius) {
        const centerTx = Math.floor(this.coreX / territoryMap.tileSize);
        const centerTy = Math.floor(this.coreY / territoryMap.tileSize);
        const tileInnerRadius = innerRadius / territoryMap.tileSize;
        const tileOuterRadius = outerRadius / territoryMap.tileSize;
        
        for (let dy = -Math.ceil(tileOuterRadius); dy <= Math.ceil(tileOuterRadius); dy++) {
            for (let dx = -Math.ceil(tileOuterRadius); dx <= Math.ceil(tileOuterRadius); dx++) {
                const distance = Math.sqrt(dx * dx + dy * dy);
                
                if (distance >= tileInnerRadius && distance <= tileOuterRadius) {
                    const tx = centerTx + dx;
                    const ty = centerTy + dy;
                    
                    if (territoryMap.isFilledTile(tx, ty)) {
                        territoryMap.setTile(tx, ty, territoryMap.EMPTY);
                    }
                }
            }
        }
    }

    switchBehavior() {
        const behaviors = ['FLOAT', 'PULSE_ATTACK', 'TERRITORY_SCAN'];
        const currentIndex = behaviors.indexOf(this.currentBehavior);
        this.currentBehavior = behaviors[(currentIndex + 1) % behaviors.length];
    }

    scanAndDestroyTerritory(territoryMap) {
        if (this.currentBehavior !== 'TERRITORY_SCAN') return;
        
        // スキャン範囲内の領域を徐々に破壊
        const scanRadius = this.behaviors.TERRITORY_SCAN.scanRadius;
        const centerTx = Math.floor(this.coreX / territoryMap.tileSize);
        const centerTy = Math.floor(this.coreY / territoryMap.tileSize);
        
        // ランダムに1タイルを破壊
        const angle = Math.random() * Math.PI * 2;
        const distance = Math.random() * (scanRadius / territoryMap.tileSize);
        const tx = centerTx + Math.floor(Math.cos(angle) * distance);
        const ty = centerTy + Math.floor(Math.sin(angle) * distance);
        
        if (territoryMap.isFilledTile(tx, ty)) {
            territoryMap.setTile(tx, ty, territoryMap.EMPTY);
        }
    }

    getCollisionBox() {
        return {
            x: this.coreX - this.coreSize / 2,
            y: this.coreY - this.coreSize / 2,
            width: this.coreSize,
            height: this.coreSize
        };
    }
}