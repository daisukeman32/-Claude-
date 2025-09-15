class Game {
    constructor() {
        this.canvas = document.getElementById('game-canvas');
        this.gameState = new GameState();
        this.inputManager = new InputManager();
        this.renderer = new Renderer(this.canvas);
        this.territoryMap = new TerritorySystem(80, 60);
        this.collisionSystem = new CollisionSystem();
        this.player = new Player();
        
        this.lastTime = 0;
        this.isRunning = false;
        
        // UI要素
        this.scoreElement = document.getElementById('score');
        this.levelElement = document.getElementById('level');
        this.livesElement = document.getElementById('lives');
        this.timeElement = document.getElementById('time');
        this.meterFillElement = document.getElementById('meter-fill');
        this.meterLevelElement = document.getElementById('meter-level');
        
        this.initMenuButtons();
    }

    initMenuButtons() {
        const startButton = document.getElementById('start-button');
        const restartButton = document.getElementById('restart-button');
        const menuButton = document.getElementById('menu-button');
        const gameMenu = document.getElementById('game-menu');
        const gameOver = document.getElementById('game-over');
        const uiOverlay = document.getElementById('ui-overlay');

        startButton.addEventListener('click', () => {
            gameMenu.style.display = 'none';
            uiOverlay.style.display = 'block';
            this.start();
        });

        restartButton.addEventListener('click', () => {
            gameOver.style.display = 'none';
            uiOverlay.style.display = 'block';
            this.restart();
        });

        menuButton.addEventListener('click', () => {
            gameOver.style.display = 'none';
            gameMenu.style.display = 'block';
            uiOverlay.style.display = 'none';
            this.stop();
        });
    }

    start() {
        this.gameState.reset();
        this.gameState.phase = 'PLAYING';
        this.territoryMap.initialize();
        this.player = new Player();
        
        // 初期敵配置
        this.spawnInitialEnemies();
        
        // プレイヤー初期位置を設定
        this.player.x = 8;
        this.player.y = 240;
        
        this.isRunning = true;
        this.lastTime = performance.now();
        this.gameLoop();
    }

    restart() {
        this.start();
    }

    stop() {
        this.isRunning = false;
        this.gameState.phase = 'MENU';
    }

    spawnInitialEnemies() {
        // レベルに応じた敵を配置
        this.gameState.enemies = [];
        
        // ランダムに1種類のボスを配置
        const bossTypes = ['SNAKE', 'NUCLEUS', 'ZIGZAG'];
        const selectedBoss = bossTypes[Math.floor(Math.random() * bossTypes.length)];
        
        switch (selectedBoss) {
            case 'SNAKE':
                this.gameState.enemies.push(new SnakeBoss(160, 120));
                break;
            case 'NUCLEUS':
                this.gameState.enemies.push(new NucleusBoss(160, 120));
                break;
            case 'ZIGZAG':
                this.gameState.enemies.push(new ZigzagBoss(160, 120));
                break;
        }
    }

    gameLoop(currentTime) {
        if (!this.isRunning) return;

        const deltaTime = currentTime - this.lastTime;
        this.lastTime = currentTime;

        this.update(deltaTime);
        this.render();

        requestAnimationFrame((time) => this.gameLoop(time));
    }

    update(deltaTime) {
        // 入力更新
        this.inputManager.update();

        // ポーズ処理
        if (this.inputManager.isJustPressed('PAUSE')) {
            if (this.gameState.phase === 'PLAYING') {
                this.gameState.phase = 'PAUSED';
            } else if (this.gameState.phase === 'PAUSED') {
                this.gameState.phase = 'PLAYING';
            }
        }

        if (this.gameState.phase !== 'PLAYING') {
            return;
        }

        // ゲーム状態更新
        this.gameState.update(deltaTime);

        // プレイヤー更新と陣取り完了フラグの取得
        const territoryCompleted = this.player.update(deltaTime, this.inputManager, this.territoryMap);

        // 敵更新
        this.gameState.enemies.forEach(enemy => {
            enemy.update(deltaTime, this.player, this.territoryMap);
        });

        // Gemini提案のOption1: 陣取り完了時の衝突判定遅延（保険）
        console.log('territoryCompletedフラグ:', territoryCompleted);
        let collisions = { playerHit: false, itemsCollected: [], enemiesDefeated: [] };
        
        if (!territoryCompleted) {
            // 陣取り完了しなかったフレームのみ衝突判定を実行
            collisions = this.collisionSystem.checkCollisions(
                this.player,
                this.gameState.enemies,
                this.gameState.items,
                this.territoryMap
            );
        } else {
            console.log('陣取り完了フレーム: 衝突判定をスキップ');
        }

        // プレイヤー死亡処理
        if (collisions.playerHit) {
            if (this.player.die()) {
                this.gameState.loseLife();
                if (this.gameState.lives > 0) {
                    setTimeout(() => {
                        this.player.respawn();
                    }, 1000);
                }
            }
        }

        // アイテム取得処理
        collisions.itemsCollected.forEach(item => {
            // TODO: アイテム効果の適用
        });

        // 占有率更新
        this.gameState.occupancyRate = this.territoryMap.calculateOccupancyRate();

        // クリア判定
        if (this.gameState.occupancyRate >= 80) {
            this.handleStageClear();
        }

        // UI更新
        this.updateUI();

        // ゲームオーバー処理
        if (this.gameState.phase === 'GAME_OVER') {
            this.handleGameOver();
        }
    }

    render() {
        this.renderer.clear();
        this.renderer.renderTerritoryMap(this.territoryMap, this.gameState.occupancyRate);
        this.renderer.renderPlayer(this.player);
        this.renderer.renderEnemies(this.gameState.enemies);
        this.renderer.renderUI(this.gameState);
        this.renderer.renderEffects(this.gameState.effects);
    }

    updateUI() {
        this.scoreElement.textContent = this.gameState.score;
        this.levelElement.textContent = this.gameState.level;
        this.livesElement.textContent = this.gameState.lives;
        this.timeElement.textContent = this.gameState.getTimeSeconds();
        
        const meterPercent = (this.gameState.levelMeter / this.gameState.maxLevelMeter) * 100;
        this.meterFillElement.style.width = meterPercent + '%';
        this.meterLevelElement.textContent = `${this.gameState.levelMeter}/${this.gameState.maxLevelMeter}`;
    }

    handleStageClear() {
        // ステージクリア処理
        const bonus = this.calculateClearBonus();
        this.gameState.addScore(bonus);
        
        // 次のレベルへ
        this.gameState.level++;
        this.gameState.modifyLevelMeter(2);
        
        // フィールドリセット
        this.territoryMap.initialize();
        this.player.respawn();
        this.spawnInitialEnemies();
    }

    handleGameOver() {
        this.isRunning = false;
        document.getElementById('final-score').textContent = this.gameState.score;
        document.getElementById('game-over').style.display = 'block';
        document.getElementById('ui-overlay').style.display = 'none';
    }

    calculateClearBonus() {
        let bonus = 1000;
        
        if (this.gameState.occupancyRate >= 100) {
            bonus *= 3; // パーフェクトボーナス
        } else if (this.gameState.occupancyRate >= 90) {
            bonus *= 2; // グレートボーナス
        }
        
        return bonus;
    }
}