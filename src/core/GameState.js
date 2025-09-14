class GameState {
    constructor() {
        this.phase = 'MENU'; // MENU, PLAYING, PAUSED, GAME_OVER
        this.score = 0;
        this.lives = 3;
        this.level = 1;
        this.timeRemaining = 120000; // 2分（ミリ秒）
        this.currentLevel = 1;
        this.occupancyRate = 0;
        this.enemies = [];
        this.items = [];
        this.effects = [];
        this.levelMeter = 1;
        this.maxLevelMeter = 20;
    }

    reset() {
        this.phase = 'MENU';
        this.score = 0;
        this.lives = 3;
        this.level = 1;
        this.timeRemaining = 120000;
        this.currentLevel = 1;
        this.occupancyRate = 0;
        this.enemies = [];
        this.items = [];
        this.effects = [];
        this.levelMeter = 1;
    }

    addScore(points) {
        this.score += points;
        this.checkExtend();
    }

    checkExtend() {
        // エクステンド条件
        const firstExtend = 50000;
        const subsequentExtend = 100000;
        
        if (this.score >= firstExtend && !this.firstExtendGiven) {
            this.lives++;
            this.firstExtendGiven = true;
        } else if (this.score >= firstExtend + subsequentExtend * this.extendCount) {
            this.lives++;
            this.extendCount++;
        }
    }

    loseLife() {
        this.lives--;
        this.modifyLevelMeter(-3);
        if (this.lives <= 0) {
            this.phase = 'GAME_OVER';
        }
    }

    modifyLevelMeter(change) {
        this.levelMeter = Math.max(1, Math.min(this.maxLevelMeter, this.levelMeter + change));
    }

    getDifficultyMultipliers() {
        const level = this.levelMeter;
        return {
            enemySpeed: 1.0 + (level - 1) * 0.05,
            enemyCount: Math.floor(1 + level / 4),
            scoreMultiplier: 1.0 + (level - 1) * 0.1,
            timeLimit: Math.max(60, 120 - level * 2)
        };
    }

    update(deltaTime) {
        if (this.phase === 'PLAYING') {
            this.timeRemaining = Math.max(0, this.timeRemaining - deltaTime);
            if (this.timeRemaining === 0) {
                this.phase = 'GAME_OVER';
            }
        }
    }

    getTimeSeconds() {
        return Math.ceil(this.timeRemaining / 1000);
    }
}