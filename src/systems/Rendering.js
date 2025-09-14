class Renderer {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        
        // キャンバスサイズ設定
        this.logicalWidth = 640;
        this.logicalHeight = 480;
        this.gameAreaHeight = 360;
        
        this.canvas.width = this.logicalWidth;
        this.canvas.height = this.logicalHeight;
        
        // 色定義
        this.colors = {
            background: '#111111',  // 背景色を少し明るくしてバニーを暗示
            border: '#FFFFFF',
            filled: '#00FF00',
            empty: '#000033',
            line: '#FFFF00',
            player: '#FF00FF',
            enemy: '#FF0000',
            item: '#00FFFF',
            uiBackground: '#222222',
            uiText: '#FFFFFF'
        };
        
        // 背景画像の準備（最適化版）
        this.bunnyImage = null;
        this.initBunnyImage();
    }
    
    initBunnyImage() {
        // 簡素化したバニーアイコン（軽量化）
        this.bunnyImage = new Image();
        this.bunnyImage.src = 'data:image/svg+xml;base64,' + btoa(`
            <svg width="8" height="8" viewBox="0 0 8 8" xmlns="http://www.w3.org/2000/svg">
                <rect x="1" y="1" width="6" height="6" rx="2" fill="#ffe4b5" stroke="#4a4a4a" stroke-width="0.5"/>
                <circle cx="2.5" cy="3" r="0.5" fill="#222"/>
                <circle cx="5.5" cy="3" r="0.5" fill="#222"/>
                <path d="M 2.5 5 Q 4 5.5 5.5 5" fill="none" stroke="#4a4a4a" stroke-width="0.5"/>
            </svg>
        `);
    }

    clear() {
        // パターン背景でバニーを暗示（最適化版）
        this.ctx.fillStyle = this.colors.background;
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // シンプルなドットパターンでバニーを暗示（軽量）
        this.ctx.fillStyle = '#222222';
        for (let y = 0; y < this.canvas.height; y += 16) {
            for (let x = 0; x < this.canvas.width; x += 16) {
                this.ctx.fillRect(x + 2, y + 2, 2, 2);
            }
        }
    }

    renderTerritoryMap(territorySystem, occupancyRate) {
        const tileSize = territorySystem.tileSize;
        
        // バニー画像の初期化はコンストラクタで実行済み
        
        for (let y = 0; y < territorySystem.height; y++) {
            for (let x = 0; x < territorySystem.width; x++) {
                const tileType = territorySystem.getTile(x, y);
                const px = x * tileSize;
                const py = y * tileSize;
                
                if (tileType === territorySystem.BORDER) {
                    // 境界線
                    this.ctx.fillStyle = this.colors.border;
                    this.ctx.fillRect(px, py, tileSize, tileSize);
                } else if (tileType === territorySystem.FILLED) {
                    // 陣取り済み - バニー背景を完全表示（透明度0%）
                    if (this.bunnyImage && this.bunnyImage.complete) {
                        this.ctx.save();
                        this.ctx.globalAlpha = 1.0; // 完全不透明
                        this.ctx.drawImage(this.bunnyImage, px, py, tileSize, tileSize);
                        this.ctx.restore();
                    } else {
                        this.ctx.fillStyle = this.colors.filled;
                        this.ctx.fillRect(px, py, tileSize, tileSize);
                    }
                } else if (tileType === territorySystem.LINE) {
                    // ライン
                    this.ctx.fillStyle = this.colors.line;
                    this.ctx.fillRect(px, py, tileSize, tileSize);
                }
                // 空白タイルは何も描画しない（背景色のまま）
            }
        }
    }

    renderPlayer(player) {
        if (!player.isAlive) return;
        
        // 無敵時間中は点滅
        if (player.invincible && Math.floor(Date.now() / 100) % 2 === 0) {
            return;
        }
        
        // プレイヤーを矩形で描画（working-game.htmlのスタイルに合わせる）
        this.ctx.fillStyle = this.colors.player;
        this.ctx.fillRect(player.x, player.y, player.width, player.height);
        
        // ライン描画中の軌跡
        if (player.drawingLine && player.linePoints.length > 1) {
            this.ctx.strokeStyle = this.colors.line;
            this.ctx.lineWidth = 3;
            this.ctx.beginPath();
            this.ctx.moveTo(player.linePoints[0].x, player.linePoints[0].y);
            
            for (let i = 1; i < player.linePoints.length; i++) {
                this.ctx.lineTo(player.linePoints[i].x, player.linePoints[i].y);
            }
            
            this.ctx.stroke();
        }
    }

    renderEnemies(enemies) {
        enemies.forEach(enemy => {
            if (enemy.type === 'SNAKE') {
                this.renderSnakeBoss(enemy);
            } else if (enemy.type === 'NUCLEUS') {
                this.renderNucleusBoss(enemy);
            } else if (enemy.type === 'ZIGZAG') {
                this.renderZigzagBoss(enemy);
            } else {
                // 通常の敵
                this.ctx.fillStyle = this.colors.enemy;
                this.ctx.fillRect(
                    enemy.x * 2,
                    enemy.y * 2,
                    enemy.size * 2,
                    enemy.size * 2
                );
            }
        });
    }

    renderSnakeBoss(enemy) {
        this.ctx.fillStyle = this.colors.enemy;
        enemy.segments.forEach((segment, index) => {
            const size = index === 0 ? 12 : 8;
            this.ctx.fillRect(
                (segment.x - size/2) * 2,
                (segment.y - size/2) * 2,
                size * 2,
                size * 2
            );
        });
    }

    renderNucleusBoss(enemy) {
        // コア
        this.ctx.fillStyle = this.colors.enemy;
        this.ctx.beginPath();
        this.ctx.arc(
            enemy.coreX * 2,
            enemy.coreY * 2,
            enemy.coreSize,
            0,
            Math.PI * 2
        );
        this.ctx.fill();
        
        // 衛星
        enemy.satellites.forEach(satellite => {
            const x = enemy.coreX + Math.cos(satellite.angle) * satellite.radius;
            const y = enemy.coreY + Math.sin(satellite.angle) * satellite.radius;
            
            this.ctx.beginPath();
            this.ctx.arc(x * 2, y * 2, 8, 0, Math.PI * 2);
            this.ctx.fill();
        });
    }

    renderZigzagBoss(enemy) {
        this.ctx.save();
        this.ctx.translate(enemy.x * 2, enemy.y * 2);
        this.ctx.rotate(enemy.rotation);
        
        this.ctx.fillStyle = this.colors.enemy;
        
        // コア
        this.ctx.fillRect(-enemy.coreSize, -enemy.coreSize, enemy.coreSize * 2, enemy.coreSize * 2);
        
        // スパイク
        enemy.spikes.forEach(spike => {
            const x = Math.cos(spike.angle) * spike.length;
            const y = Math.sin(spike.angle) * spike.length;
            
            this.ctx.beginPath();
            this.ctx.moveTo(0, 0);
            this.ctx.lineTo(x * 2, y * 2);
            this.ctx.strokeStyle = this.colors.enemy;
            this.ctx.lineWidth = 4;
            this.ctx.stroke();
        });
        
        this.ctx.restore();
    }

    renderUI(gameState) {
        // UI背景
        this.ctx.fillStyle = this.colors.uiBackground;
        this.ctx.fillRect(0, this.gameAreaHeight * 2, this.logicalWidth, 120);
        
        // スコア等の表示はHTMLで行うため、ここでは追加のUI要素を描画
        
        // 占有率バー
        const barX = 50;
        const barY = this.gameAreaHeight * 2 + 30;
        const barWidth = 540;
        const barHeight = 20;
        
        this.ctx.strokeStyle = this.colors.border;
        this.ctx.strokeRect(barX, barY, barWidth, barHeight);
        
        const fillWidth = (gameState.occupancyRate / 100) * barWidth;
        this.ctx.fillStyle = this.getOccupancyColor(gameState.occupancyRate);
        this.ctx.fillRect(barX, barY, fillWidth, barHeight);
        
        // 占有率テキスト
        this.ctx.fillStyle = this.colors.uiText;
        this.ctx.font = '16px monospace';
        this.ctx.textAlign = 'center';
        this.ctx.fillText(
            `${Math.floor(gameState.occupancyRate)}%`,
            barX + barWidth / 2,
            barY + barHeight + 20
        );
    }

    getOccupancyColor(rate) {
        if (rate >= 80) return '#00FF00';
        if (rate >= 60) return '#FFFF00';
        if (rate >= 40) return '#FFA500';
        return '#FF0000';
    }

    renderGameOver() {
        // ゲームオーバー表示はHTMLで行う
    }

    renderEffects(effects) {
        effects.forEach(effect => {
            if (effect.type === 'EXPLOSION') {
                this.renderExplosion(effect);
            } else if (effect.type === 'PARTICLE') {
                this.renderParticle(effect);
            }
        });
    }

    renderExplosion(effect) {
        const radius = effect.radius * (1 - effect.progress);
        const alpha = 1 - effect.progress;
        
        this.ctx.save();
        this.ctx.globalAlpha = alpha;
        this.ctx.strokeStyle = '#FFFF00';
        this.ctx.lineWidth = 3;
        this.ctx.beginPath();
        this.ctx.arc(effect.x * 2, effect.y * 2, radius * 2, 0, Math.PI * 2);
        this.ctx.stroke();
        this.ctx.restore();
    }

    renderParticle(effect) {
        this.ctx.save();
        this.ctx.globalAlpha = 1 - effect.progress;
        this.ctx.fillStyle = effect.color;
        this.ctx.fillRect(
            effect.x * 2 - 2,
            effect.y * 2 - 2,
            4,
            4
        );
        this.ctx.restore();
    }
}