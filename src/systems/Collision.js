class CollisionSystem {
    constructor() {
        // 衝突検出の最適化用グリッド
        this.gridSize = 32;
    }

    checkCollisions(player, enemies, items, territoryMap) {
        const results = {
            playerHit: false,
            itemsCollected: [],
            enemiesDefeated: []
        };

        // プレイヤーと敵の衝突検出
        if (player.isAlive && !player.invincible) {
            const playerBox = player.getCollisionBox();
            
            for (const enemy of enemies) {
                if (this.checkPlayerEnemyCollision(playerBox, enemy, player.state)) {
                    results.playerHit = true;
                    break;
                }
            }
        }

        // プレイヤーとアイテムの衝突検出
        if (player.isAlive) {
            const playerBox = player.getCollisionBox();
            
            for (let i = items.length - 1; i >= 0; i--) {
                const item = items[i];
                if (this.checkAABB(playerBox, item.getCollisionBox())) {
                    results.itemsCollected.push(item);
                    items.splice(i, 1);
                }
            }
        }

        return results;
    }

    checkPlayerEnemyCollision(playerBox, enemy, playerState) {
        // プレイヤーがライン描画中のみ衝突判定を行う
        if (playerState !== 'DRAWING_LINE') {
            return false;
        }

        // 敵タイプ別の衝突判定
        if (enemy.type === 'SNAKE') {
            return this.checkSnakeCollision(playerBox, enemy);
        } else if (enemy.type === 'NUCLEUS') {
            return this.checkNucleusCollision(playerBox, enemy);
        } else if (enemy.type === 'ZIGZAG') {
            return this.checkZigzagCollision(playerBox, enemy);
        } else {
            // 通常の敵
            const enemyBox = enemy.getCollisionBox();
            return this.checkAABB(playerBox, enemyBox);
        }
    }

    checkSnakeCollision(playerBox, snake) {
        for (const segment of snake.segments) {
            const segmentBox = {
                x: segment.x - 4,
                y: segment.y - 4,
                width: 8,
                height: 8
            };
            
            if (this.checkAABB(playerBox, segmentBox)) {
                return true;
            }
        }
        return false;
    }

    checkNucleusCollision(playerBox, nucleus) {
        // コアとの衝突
        const coreDistance = this.getDistance(
            playerBox.x + playerBox.width / 2,
            playerBox.y + playerBox.height / 2,
            nucleus.coreX,
            nucleus.coreY
        );
        
        if (coreDistance < nucleus.coreSize + Math.max(playerBox.width, playerBox.height) / 2) {
            return true;
        }

        // 衛星との衝突
        for (const satellite of nucleus.satellites) {
            const satX = nucleus.coreX + Math.cos(satellite.angle) * satellite.radius;
            const satY = nucleus.coreY + Math.sin(satellite.angle) * satellite.radius;
            
            const satBox = {
                x: satX - 4,
                y: satY - 4,
                width: 8,
                height: 8
            };
            
            if (this.checkAABB(playerBox, satBox)) {
                return true;
            }
        }
        
        return false;
    }

    checkZigzagCollision(playerBox, zigzag) {
        // コアとの衝突
        const coreBox = {
            x: zigzag.x - zigzag.coreSize / 2,
            y: zigzag.y - zigzag.coreSize / 2,
            width: zigzag.coreSize,
            height: zigzag.coreSize
        };
        
        if (this.checkAABB(playerBox, coreBox)) {
            return true;
        }

        // スパイクとの衝突（簡易判定）
        for (const spike of zigzag.spikes) {
            if (spike.extended) {
                const spikeEndX = zigzag.x + Math.cos(spike.angle + zigzag.rotation) * spike.length;
                const spikeEndY = zigzag.y + Math.sin(spike.angle + zigzag.rotation) * spike.length;
                
                if (this.checkLineBoxCollision(
                    zigzag.x, zigzag.y,
                    spikeEndX, spikeEndY,
                    playerBox
                )) {
                    return true;
                }
            }
        }
        
        return false;
    }

    checkAABB(box1, box2) {
        return box1.x < box2.x + box2.width &&
               box1.x + box1.width > box2.x &&
               box1.y < box2.y + box2.height &&
               box1.y + box1.height > box2.y;
    }

    checkLineBoxCollision(x1, y1, x2, y2, box) {
        // 線分とボックスの衝突判定（簡易版）
        const steps = 10;
        for (let i = 0; i <= steps; i++) {
            const t = i / steps;
            const x = x1 + (x2 - x1) * t;
            const y = y1 + (y2 - y1) * t;
            
            if (x >= box.x && x <= box.x + box.width &&
                y >= box.y && y <= box.y + box.height) {
                return true;
            }
        }
        return false;
    }

    getDistance(x1, y1, x2, y2) {
        const dx = x2 - x1;
        const dy = y2 - y1;
        return Math.sqrt(dx * dx + dy * dy);
    }

    checkEnemyInRegion(enemy, region, territoryMap) {
        // 敵が領域内にいるかチェック
        if (enemy.type === 'SNAKE') {
            return this.checkSnakeInRegion(enemy, region, territoryMap);
        } else if (enemy.type === 'NUCLEUS') {
            return this.checkNucleusInRegion(enemy, region, territoryMap);
        } else if (enemy.type === 'ZIGZAG') {
            return this.checkZigzagInRegion(enemy, region, territoryMap);
        } else {
            const tx = Math.floor(enemy.x / territoryMap.tileSize);
            const ty = Math.floor(enemy.y / territoryMap.tileSize);
            
            return region.points.some(point => point.x === tx && point.y === ty);
        }
    }

    checkSnakeInRegion(snake, region, territoryMap) {
        for (const segment of snake.segments) {
            const tx = Math.floor(segment.x / territoryMap.tileSize);
            const ty = Math.floor(segment.y / territoryMap.tileSize);
            
            if (region.points.some(point => point.x === tx && point.y === ty)) {
                return true;
            }
        }
        return false;
    }

    checkNucleusInRegion(nucleus, region, territoryMap) {
        // コアのチェック
        const coreTx = Math.floor(nucleus.coreX / territoryMap.tileSize);
        const coreTy = Math.floor(nucleus.coreY / territoryMap.tileSize);
        
        if (region.points.some(point => point.x === coreTx && point.y === coreTy)) {
            return true;
        }

        // 衛星のチェック
        for (const satellite of nucleus.satellites) {
            const satX = nucleus.coreX + Math.cos(satellite.angle) * satellite.radius;
            const satY = nucleus.coreY + Math.sin(satellite.angle) * satellite.radius;
            const satTx = Math.floor(satX / territoryMap.tileSize);
            const satTy = Math.floor(satY / territoryMap.tileSize);
            
            if (region.points.some(point => point.x === satTx && point.y === satTy)) {
                return true;
            }
        }
        
        return false;
    }

    checkZigzagInRegion(zigzag, region, territoryMap) {
        const tx = Math.floor(zigzag.x / territoryMap.tileSize);
        const ty = Math.floor(zigzag.y / territoryMap.tileSize);
        
        return region.points.some(point => point.x === tx && point.y === ty);
    }
}