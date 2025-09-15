class Player {
    constructor(x, y) {
        // 位置とサイズ
        this.x = x || 160;
        this.y = y || 220;
        this.width = 8;
        this.height = 8;
        
        // 初期位置を境界線上に設定
        this.x = 8; // 左端の境界線上
        this.y = 240; // 中央高さ
        
        // キー入力状態管理
        this.lastSpaceState = false;
        this.lastJState = false;

        // 移動速度
        this.speedBorder = 2.0;    // 境界線上での速度
        this.speedFilled = 1.5;    // 占有領域での速度
        this.speedLine = 2.0;      // ライン描画中の速度

        // 状態
        this.state = 'BORDER';      // BORDER, FILLED, DRAWING_LINE
        this.isAlive = true;
        this.invincible = false;
        this.invincibleTimer = 0;

        // ライン描画
        this.linePoints = [];
        this.drawingLine = false;

        // 衝突判定用オフセット
        this.collisionOffsetX = 2;
        this.collisionOffsetY = 2;
        this.collisionWidth = 4;
        this.collisionHeight = 4;
    }

    update(deltaTime, inputManager, territoryMap) {
        if (!this.isAlive) return false;

        // 無敵時間の更新
        if (this.invincible) {
            this.invincibleTimer -= deltaTime;
            if (this.invincibleTimer <= 0) {
                this.invincible = false;
            }
        }

        let territoryCompleted = false; // 陣取り完了フラグ

        // 移動処理（working-game.htmlのロジックを移植）
        let moved = false;
        let newX = this.x;
        let newY = this.y;

        if (inputManager.keys['ArrowLeft'] || inputManager.keys['KeyA']) { newX--; moved = true; }
        if (inputManager.keys['ArrowRight'] || inputManager.keys['KeyD']) { newX++; moved = true; }
        if (inputManager.keys['ArrowUp'] || inputManager.keys['KeyW']) { newY--; moved = true; }
        if (inputManager.keys['ArrowDown'] || inputManager.keys['KeyS']) { newY++; moved = true; }

        if (moved && this.canMoveTo(newX, newY, territoryMap)) {
            this.x = newX;
            this.y = newY;
            
            // ライン描画中なら点を追加（グリッド座標で記録）
            if (this.drawingLine) {
                const gridX = Math.floor((this.x + this.width / 2) / territoryMap.tileSize);
                const gridY = Math.floor((this.y + this.height / 2) / territoryMap.tileSize);
                this.addLinePoint(gridX, gridY);
            }
            
            // プレイヤーの状態更新
            this.updateState(territoryMap);
        }

        // スペースキー処理
        const spacePressed = inputManager.keys['Space'] || false;
        if (!this.lastSpaceState && spacePressed) {
            this.handleMainButton(territoryMap);
        }
        this.lastSpaceState = spacePressed;
        
        // 状態更新（自動完了判定をここで実行）
        if (this.drawingLine) {
            const centerX = this.x + this.width / 2;
            const centerY = this.y + this.height / 2;
            const tx = Math.floor(centerX / territoryMap.tileSize);
            const ty = Math.floor(centerY / territoryMap.tileSize);
            const tileType = territoryMap.getTile(tx, ty);
            
            // 境界線に戻ったら自動完了（最小線長チェックあり）
            if (this.linePoints.length > 10 && (tileType === territoryMap.BORDER || tileType === territoryMap.FILLED)) {
                const result = this.completeLine(territoryMap);
                if (result && result.success) {
                    console.log('陣取り成功！');
                    territoryCompleted = true; // フラグを設定
                }
            }
        }
        
        return territoryCompleted; // 陣取り完了フラグを返す
    }

    getCurrentSpeed() {
        switch (this.state) {
            case 'BORDER':
                return this.speedBorder;
            case 'FILLED':
                return this.speedFilled;
            case 'DRAWING_LINE':
                return this.speedLine;
            default:
                return this.speedBorder;
        }
    }

    canMoveTo(x, y, territoryMap) {
        // 画面境界チェック
        if (x < 0 || x >= territoryMap.width * territoryMap.tileSize) return false;
        if (y < 0 || y >= territoryMap.height * territoryMap.tileSize) return false;

        // タイル座標に変換
        const tx = Math.floor(x / territoryMap.tileSize);
        const ty = Math.floor(y / territoryMap.tileSize);
        const tileType = territoryMap.getTile(tx, ty);
        
        if (this.drawingLine) {
            // ライン描画中は空白エリアのみ移動可能
            return tileType === territoryMap.EMPTY || tileType === territoryMap.BORDER || tileType === territoryMap.FILLED;
        } else {
            // 通常時は境界線と占有済みエリアのみ移動可能
            return tileType === territoryMap.BORDER || tileType === territoryMap.FILLED;
        }
    }

    handleMainButton(territoryMap) {
        if (!this.drawingLine && (this.state === 'BORDER' || this.state === 'FILLED')) {
            // ライン描画開始（グリッド座標で記録）
            this.drawingLine = true;
            const gridX = Math.floor((this.x + this.width / 2) / territoryMap.tileSize);
            const gridY = Math.floor((this.y + this.height / 2) / territoryMap.tileSize);
            this.linePoints = [{x: gridX, y: gridY}];
            this.state = 'DRAWING_LINE';
        } else if (this.drawingLine) {
            // ライン描画終了 - 陣取り判定
            this.completeLine(territoryMap);
        }
    }

    startDrawingLine(territoryMap) {
        const gridX = Math.floor((this.x + this.width / 2) / territoryMap.tileSize);
        const gridY = Math.floor((this.y + this.height / 2) / territoryMap.tileSize);

        // 境界線上にいる場合はライン描画を開始（グリッド座標で記録）
        if (this.state === 'BORDER') {
            this.drawingLine = true;
            this.state = 'DRAWING_LINE';
            this.linePoints = [{x: gridX, y: gridY}];
        }
    }

    // このメソッドは使用しないため削除

    addLinePoint(x, y) {
        // 重複を避けるため、最後の点と異なる場合のみ追加
        const lastPoint = this.linePoints[this.linePoints.length - 1];
        if (!lastPoint || Math.abs(lastPoint.x - x) > 1 || Math.abs(lastPoint.y - y) > 1) {
            this.linePoints.push({x: x, y: y});
        }
    }

    completeLine(territoryMap) {
        if (this.linePoints.length < 3) {
            // 線が短すぎる
            this.drawingLine = false;
            this.linePoints = [];
            this.updateState(territoryMap);
            console.log('線が短すぎます');
            return { success: false };
        }

        // 陣取り実行
        const result = territoryMap.calculateNewTerritory(this.linePoints);
        
        this.drawingLine = false;
        this.linePoints = [];
        this.updateState(territoryMap);
        
        return result;
    }

    updateState(territoryMap) {
        const centerX = this.x + this.width / 2;
        const centerY = this.y + this.height / 2;
        const tx = Math.floor(centerX / territoryMap.tileSize);
        const ty = Math.floor(centerY / territoryMap.tileSize);
        const tileType = territoryMap.getTile(tx, ty);
        
        if (!this.drawingLine) {
            if (tileType === territoryMap.BORDER) {
                this.state = 'BORDER';
            } else if (tileType === territoryMap.FILLED) {
                this.state = 'FILLED';
            } else if (tileType === territoryMap.EMPTY) {
                this.state = 'EMPTY';
            }
        } else {
            // ライン描画中に境界線に戻った場合（ただし、最初の数フレームは除く）
            if (this.linePoints.length > 10 && (tileType === territoryMap.BORDER || tileType === territoryMap.FILLED)) {
                this.completeLine(territoryMap);
            }
        }
    }

    die() {
        if (!this.invincible && this.isAlive) {
            this.isAlive = false;
            this.drawingLine = false;
            this.linePoints = [];
            console.log('Player died! State was:', this.state);
            return true;
        }
        return false;
    }

    respawn(x, y) {
        this.x = x || 8;  // 左端の境界線上
        this.y = y || 240; // 中央高さ
        this.isAlive = true;
        this.invincible = true;
        this.invincibleTimer = 2000; // 2秒の無敵時間（短縮）
        this.state = 'BORDER';
        this.drawingLine = false;
        this.linePoints = [];
        console.log('Player respawned with invincibility');
    }

    getCollisionBox() {
        return {
            x: this.x + this.collisionOffsetX,
            y: this.y + this.collisionOffsetY,
            width: this.collisionWidth,
            height: this.collisionHeight
        };
    }
}