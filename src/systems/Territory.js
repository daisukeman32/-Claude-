class TerritorySystem {
    constructor(fieldWidth, fieldHeight) {
        this.width = fieldWidth;    // タイル数（横）
        this.height = fieldHeight;  // タイル数（縦）
        this.tileSize = 8;          // 1タイルのサイズ（ピクセル）
        this.grid = new Array(fieldWidth * fieldHeight);
        
        // タイルタイプ定義
        this.EMPTY = 0;
        this.FILLED = 1;
        this.LINE = 2;
        this.BORDER = 3;
        
        this.initialize();
    }

    initialize() {
        // グリッドの初期化（外周を境界線、内部を空白に）
        for (let y = 0; y < this.height; y++) {
            for (let x = 0; x < this.width; x++) {
                if (x === 0 || x === this.width - 1 || y === 0 || y === this.height - 1) {
                    this.setTile(x, y, this.BORDER);
                } else {
                    this.setTile(x, y, this.EMPTY);
                }
            }
        }
    }

    getTile(x, y) {
        if (x < 0 || x >= this.width || y < 0 || y >= this.height) {
            return this.BORDER;
        }
        return this.grid[y * this.width + x];
    }

    setTile(x, y, value) {
        if (x >= 0 && x < this.width && y >= 0 && y < this.height) {
            this.grid[y * this.width + x] = value;
        }
    }

    // ライン完成時の領域計算（working-game.htmlの成功したロジックを移植）
    calculateNewTerritory(linePoints) {
        // ラインをグリッドに描画
        linePoints.forEach(point => {
            const tx = Math.floor(point.x / this.tileSize);
            const ty = Math.floor(point.y / this.tileSize);
            if (tx >= 0 && tx < this.width && ty >= 0 && ty < this.height) {
                if (this.getTile(tx, ty) === this.EMPTY) {
                    this.setTile(tx, ty, this.LINE);
                }
            }
        });

        // レイキャストで囲まれた領域を検出
        let filled = [];
        for (let y = 1; y < this.height - 1; y++) {
            for (let x = 1; x < this.width - 1; x++) {
                if (this.getTile(x, y) === this.EMPTY) {
                    if (this.isPointEnclosed(x, y)) {
                        filled.push({x, y});
                    }
                }
            }
        }

        // 囲まれた領域を塗りつぶし
        let totalNewlyFilled = filled.length;
        filled.forEach(point => {
            this.setTile(point.x, point.y, this.FILLED);
        });

        // ラインを削除
        this.clearLines();

        return {
            totalFilled: this.calculateTotalFilled(),
            newlyFilled: totalNewlyFilled,
            success: totalNewlyFilled > 0
        };
    }

    // レイキャストで点が囲まれているかチェック
    isPointEnclosed(x, y) {
        // 右方向にレイを飛ばして境界線との交差数をカウント
        let crossings = 0;
        for (let i = x + 1; i < this.width; i++) {
            const tile = this.getTile(i, y);
            if (tile === this.BORDER || tile === this.FILLED || tile === this.LINE) {
                crossings++;
            }
        }
        return crossings % 2 === 1;
    }

    // バニー背景画像用SVGを生成
    getBunnyImageData() {
        return 'data:image/svg+xml;base64,' + btoa(`
            <svg width="8" height="8" viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg">
                <ellipse cx="40" cy="50" rx="25" ry="20" fill="#ffe4b5" stroke="#4a4a4a" stroke-width="2"/>
                <ellipse cx="30" cy="25" rx="8" ry="15" fill="#ffe4b5" stroke="#4a4a4a" stroke-width="2"/>
                <ellipse cx="50" cy="25" rx="8" ry="15" fill="#ffe4b5" stroke="#4a4a4a" stroke-width="2"/>
                <ellipse cx="30" cy="25" rx="4" ry="8" fill="#ffb6c1"/>
                <ellipse cx="50" cy="25" rx="4" ry="8" fill="#ffb6c1"/>
                <rect x="25" y="42" width="30" height="8" rx="2" fill="#222"/>
                <rect x="28" y="44" width="12" height="4" rx="1" fill="#444"/>
                <rect x="40" y="44" width="12" height="4" rx="1" fill="#444"/>
                <path d="M 35 55 Q 40 58 45 55" fill="none" stroke="#4a4a4a" stroke-width="2"/>
            </svg>
        `);
    }

    clearLines() {
        for (let y = 0; y < this.height; y++) {
            for (let x = 0; x < this.width; x++) {
                if (this.getTile(x, y) === this.LINE) {
                    this.setTile(x, y, this.EMPTY);
                }
            }
        }
    }

    calculateTotalFilled() {
        let count = 0;
        for (let y = 1; y < this.height - 1; y++) {
            for (let x = 1; x < this.width - 1; x++) {
                if (this.getTile(x, y) === this.FILLED) {
                    count++;
                }
            }
        }
        return count;
    }

    calculateOccupancyRate() {
        const playableArea = (this.width - 2) * (this.height - 2);
        const filledArea = this.calculateTotalFilled();
        return (filledArea / playableArea) * 100;
    }

    isFilledTile(x, y) {
        return this.getTile(x, y) === this.FILLED;
    }

    destroyArea(centerX, centerY, radius) {
        const tileRadius = Math.ceil(radius / this.tileSize);
        
        for (let dy = -tileRadius; dy <= tileRadius; dy++) {
            for (let dx = -tileRadius; dx <= tileRadius; dx++) {
                if (dx * dx + dy * dy <= tileRadius * tileRadius) {
                    const tx = centerX + dx;
                    const ty = centerY + dy;
                    
                    if (this.getTile(tx, ty) === this.FILLED) {
                        this.setTile(tx, ty, this.EMPTY);
                    }
                }
            }
        }
    }
}