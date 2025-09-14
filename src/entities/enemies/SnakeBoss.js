class SnakeBoss {
    constructor(x, y) {
        this.type = 'SNAKE';
        this.segments = [];
        this.segmentCount = 8;
        this.segmentSize = 8;
        this.speed = 1.2;
        this.direction = Math.random() * Math.PI * 2;
        this.currentBehavior = 'PATROL';
        this.behaviorTimer = 0;
        this.rageMode = false;
        this.turnRadius = 16;
        
        // セグメント初期化
        for (let i = 0; i < this.segmentCount; i++) {
            this.segments.push({
                x: x - i * this.segmentSize,
                y: y
            });
        }
        
        // 行動パターン設定
        this.behaviors = {
            PATROL: {
                duration: 5000,
                speedMultiplier: 1.0,
                pattern: 'RANDOM_WALK'
            },
            CHASE: {
                duration: 3000,
                speedMultiplier: 1.5,
                pattern: 'DIRECT_PURSUIT'
            },
            RAGE: {
                duration: 8000,
                speedMultiplier: 2.0,
                pattern: 'AGGRESSIVE_CHASE'
            }
        };
    }

    update(deltaTime, player, territoryMap) {
        this.updateBehavior(deltaTime, player, territoryMap);
        this.updateMovement(deltaTime, player, territoryMap);
        this.updateSegments();
        this.checkTerritoryDestruction(territoryMap);
    }

    updateBehavior(deltaTime, player, territoryMap) {
        this.behaviorTimer += deltaTime;
        const config = this.behaviors[this.currentBehavior];

        // 発狂状態チェック
        if (!this.rageMode && this.checkRageConditions(territoryMap)) {
            this.enterRageMode();
        }

        // 行動切り替え
        if (this.behaviorTimer >= config.duration) {
            this.switchBehavior(player);
            this.behaviorTimer = 0;
        }
    }

    updateMovement(deltaTime, player, territoryMap) {
        const config = this.behaviors[this.currentBehavior];
        const currentSpeed = this.speed * config.speedMultiplier;
        
        // 行動パターンに応じた移動
        switch (this.currentBehavior) {
            case 'PATROL':
                this.patrolBehavior(deltaTime, currentSpeed);
                break;
            case 'CHASE':
                this.chaseBehavior(deltaTime, currentSpeed, player);
                break;
            case 'RAGE':
                this.rageBehavior(deltaTime, currentSpeed, player);
                break;
        }

        // 移動
        const head = this.segments[0];
        const newX = head.x + Math.cos(this.direction) * currentSpeed;
        const newY = head.y + Math.sin(this.direction) * currentSpeed;

        // 画面境界でバウンド
        if (newX <= this.segmentSize || newX >= 320 - this.segmentSize) {
            this.direction = Math.PI - this.direction;
        }
        if (newY <= this.segmentSize || newY >= 240 - this.segmentSize) {
            this.direction = -this.direction;
        }

        // 新しい頭の位置
        this.segments[0] = {
            x: Math.max(this.segmentSize, Math.min(320 - this.segmentSize, newX)),
            y: Math.max(this.segmentSize, Math.min(240 - this.segmentSize, newY))
        };
    }

    patrolBehavior(deltaTime, speed) {
        // ランダムに方向を変える
        if (Math.random() < 0.02) {
            this.direction += (Math.random() - 0.5) * 0.5;
        }
    }

    chaseBehavior(deltaTime, speed, player) {
        if (!player || !player.isAlive) return;

        const head = this.segments[0];
        const dx = player.x - head.x;
        const dy = player.y - head.y;
        const targetDirection = Math.atan2(dy, dx);

        // 滑らかに方向転換
        const diff = this.normalizeAngle(targetDirection - this.direction);
        this.direction += Math.sign(diff) * Math.min(0.05, Math.abs(diff));
    }

    rageBehavior(deltaTime, speed, player) {
        if (!player || !player.isAlive) return;

        const head = this.segments[0];
        const dx = player.x - head.x;
        const dy = player.y - head.y;
        const targetDirection = Math.atan2(dy, dx);

        // より急激な方向転換
        const diff = this.normalizeAngle(targetDirection - this.direction);
        this.direction += Math.sign(diff) * Math.min(0.1, Math.abs(diff));
    }

    updateSegments() {
        // 各セグメントを前のセグメントの位置に移動
        for (let i = this.segments.length - 1; i > 0; i--) {
            const prev = this.segments[i - 1];
            const current = this.segments[i];
            
            const dx = prev.x - current.x;
            const dy = prev.y - current.y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            
            if (distance > this.segmentSize) {
                const ratio = this.segmentSize / distance;
                this.segments[i] = {
                    x: prev.x - dx * ratio,
                    y: prev.y - dy * ratio
                };
            }
        }
    }

    checkTerritoryDestruction(territoryMap) {
        // 各セグメントが占有領域を破壊
        this.segments.forEach(segment => {
            const tx = Math.floor(segment.x / territoryMap.tileSize);
            const ty = Math.floor(segment.y / territoryMap.tileSize);
            
            if (this.rageMode) {
                // 発狂モードでは広範囲破壊
                territoryMap.destroyArea(tx, ty, 2);
            } else if (territoryMap.isFilledTile(tx, ty)) {
                territoryMap.setTile(tx, ty, territoryMap.EMPTY);
            }
        });
    }

    checkRageConditions(territoryMap) {
        const occupancyRate = territoryMap.calculateOccupancyRate();
        return occupancyRate > 15; // 15%以上占有されたら発狂
    }

    enterRageMode() {
        this.rageMode = true;
        this.currentBehavior = 'RAGE';
        this.behaviorTimer = 0;
    }

    switchBehavior(player) {
        if (this.rageMode) {
            this.currentBehavior = 'RAGE';
        } else if (Math.random() < 0.5) {
            this.currentBehavior = 'CHASE';
        } else {
            this.currentBehavior = 'PATROL';
        }
    }

    normalizeAngle(angle) {
        while (angle > Math.PI) angle -= 2 * Math.PI;
        while (angle < -Math.PI) angle += 2 * Math.PI;
        return angle;
    }

    getCollisionBox() {
        const head = this.segments[0];
        return {
            x: head.x - 4,
            y: head.y - 4,
            width: 8,
            height: 8
        };
    }
}