# ギャルズパニック完全再現ゲーム仕様書

## プロジェクト情報
- **作成日**: 2025年9月11日
- **バージョン**: 1.0
- **対象**: オリジナル「ギャルズパニック」の完全再現

---

## 目次

1. [プロジェクト概要](#1-プロジェクト概要)
2. [基本システム仕様](#2-基本システム仕様)
3. [核心ゲームメカニクス](#3-核心ゲームメカニクス)
4. [敵AI仕様](#4-敵ai仕様)
5. [アイテム・パワーアップシステム](#5-アイテムパワーアップシステム)
6. [ステージ・キャラクター構成](#6-ステージキャラクター構成)
7. [スコア・タイムシステム](#7-スコアタイムシステム)
8. [グラフィック・アニメーション仕様](#8-グラフィックアニメーション仕様)
9. [サウンドシステム](#9-サウンドシステム)
10. [技術実装仕様](#10-技術実装仕様)
11. [開発フェーズ計画](#11-開発フェーズ計画)

---

## 1. プロジェクト概要

### 1.1 基本情報
- **ゲーム名**: ギャルズパニック完全再現版
- **対象プラットフォーム**: Electron（デスクトップアプリケーション）
- **レーティング**: 成人向け（CERO Z相当）
- **開発環境**: Claude Code（AI補助開発環境）

### 1.2 開発目標
- **忠実度レベル**: 99% - オリジナルアーケードゲームの完全再現
- **追加要素**: 現代的な画面解像度対応、設定保存機能
- **パフォーマンス目標**: 60FPS安定動作、遅延<16ms

### 1.3 技術スタック
- **フロントエンド**:
  - HTML5 Canvas API（ゲーム描画エンジン）
  - JavaScript ES6+（ゲームロジック）
  - CSS3（UI スタイリング）

- **バックエンド**:
  - Node.js（アプリケーション実行環境）
  - Electron（デスクトップアプリ化）

- **開発ツール**:
  - Webpack（モジュール バンドラー）
  - Babel（JavaScript トランスパイラー）
  - ESLint（コード品質管理）

### 1.4 対応環境
- **OS**: Windows 10/11, macOS 10.15+, Ubuntu 18.04+
- **最小システム要件**:
  - CPU: 2.0GHz デュアルコア
  - RAM: 4GB
  - GPU: DirectX 11 対応
  - ストレージ: 500MB

### 1.5 開発制約
- **リーガル**: オリジナル素材の直接使用禁止、完全オリジナル開発
- **技術**: Canvas 2D APIのみ使用、WebGL非使用
- **パフォーマンス**: 60FPS維持、メモリ使用量<1GB

---

## 2. 基本システム仕様

### 2.1 画面仕様
- **基本解像度**: 640×480（オリジナル準拠）
- **拡張解像度**: 1280×960, 1920×1440（2倍、3倍スケーリング）
- **アスペクト比**: 4:3（固定）
- **フレームレート**: 60FPS（vsync対応）
- **色深度**: 32bit（RGBA8888）

#### 2.1.1 画面レイアウト
```
┌─────────────────────────┐
│       ゲーム画面        │  480×360
│                         │
├─────────────────────────┤
│      スコア/情報欄      │  480×120
│ スコア レベル ライフ    │
└─────────────────────────┘
```

#### 2.1.2 回転表示対応
- **横画面**: デフォルト表示（0度回転）
- **縦画面**: 90度回転表示対応
- **フルスクリーン**: Alt+Enter切り替え
- **ウィンドウサイズ**: リサイズ可能（アスペクト比維持）

### 2.2 入力システム

#### 2.2.1 キーボード入力
```javascript
const INPUT_MAP = {
  // 移動（8方向レバー）
  UP:         ['ArrowUp', 'KeyW'],
  DOWN:       ['ArrowDown', 'KeyS'],  
  LEFT:       ['ArrowLeft', 'KeyA'],
  RIGHT:      ['ArrowRight', 'KeyD'],
  UP_LEFT:    ['KeyQ'],
  UP_RIGHT:   ['KeyE'],
  DOWN_LEFT:  ['KeyZ'],
  DOWN_RIGHT: ['KeyC'],

  // アクション
  BUTTON_A:   ['Space', 'KeyJ'],      // メインボタン
  BUTTON_B:   ['ShiftLeft', 'KeyK'],  // サブボタン

  // システム
  START:      ['Enter'],
  COIN:       ['KeyF1'],
  PAUSE:      ['Escape']
};
```

#### 2.2.2 ゲームパッド対応
- **対応規格**: XInput（Xbox コントローラー準拠）
- **ボタンマッピング**:
  - 左スティック/十字キー: 8方向移動
  - Aボタン: メインボタン
  - Bボタン: サブボタン
  - Startボタン: ゲーム開始/ポーズ

#### 2.2.3 入力処理仕様
- **入力遅延**: <16ms（1フレーム以内）
- **同時押し判定**: 2フレーム以内の入力を同時判定
- **連続入力防止**: 連射制限（最大10回/秒）

### 2.3 ゲームフィールド仕様

#### 2.3.1 フィールドサイズ
- **論理解像度**: 320×240ピクセル
- **タイル分割**: 40×30タイル（8×8ピクセル/タイル）
- **プレイエリア**: 38×28タイル（境界線除く）
- **安全エリア**: 外周1タイル幅

#### 2.3.2 座標系
```javascript
const FIELD_CONFIG = {
  LOGICAL_WIDTH: 320,
  LOGICAL_HEIGHT: 240,
  TILE_SIZE: 8,
  TILES_X: 40,
  TILES_Y: 30,
  SAFE_ZONE_WIDTH: 1,

  // 座標変換
  pixelToTile: (x, y) => ({
    tx: Math.floor(x / 8),
    ty: Math.floor(y / 8)
  }),

  tileToPixel: (tx, ty) => ({
    x: tx * 8,
    y: ty * 8
  })
};
```

#### 2.3.3 領域判定システム
- **領域タイプ**:
  - `EMPTY`: 空白領域（敵の移動可能エリア）
  - `FILLED`: 占有領域（プレイヤーの支配エリア）
  - `LINE`: 描画中のライン
  - `BORDER`: 境界線

### 2.4 プレイヤーカーソル仕様

#### 2.4.1 基本パラメータ
```javascript
const PLAYER_CONFIG = {
  // 移動速度（ピクセル/フレーム）
  SPEED_BORDER: 2.0,    // 境界線上での移動
  SPEED_FILLED: 1.5,    // 占有領域での移動
  SPEED_LINE: 2.0,      // ライン描画中の移動

  // サイズ
  WIDTH: 8,
  HEIGHT: 8,

  // 衝突判定
  COLLISION_OFFSET_X: 2,
  COLLISION_OFFSET_Y: 2,
  COLLISION_WIDTH: 4,
  COLLISION_HEIGHT: 4,

  // 初期位置
  START_X: 160,         // フィールド中央下
  START_Y: 220
};
```

#### 2.4.2 移動制約
- **境界線上**: 高速移動可能、ライン描画不可
- **占有領域内**: 低速移動、ライン描画不可
- **空白領域**: 標準速度、ライン描画可能（敵に接触で死亡）
- **描画中ライン**: ライン延長可能、戻り不可

#### 2.4.3 状態遷移
```
[境界線] ←→ [占有領域]
    ↓
[ライン描画] → [領域完成] → [境界線]
    ↓
[敵接触] → [死亡]
```

---

## 3. 核心ゲームメカニクス

### 3.1 陣取りシステム

#### 3.1.1 領域判定アルゴリズム（Flood Fill）
```javascript
class TerritorySystem {
  constructor(fieldWidth, fieldHeight) {
    this.width = fieldWidth;
    this.height = fieldHeight;
    this.grid = new Array(fieldWidth * fieldHeight);
    this.EMPTY = 0;
    this.FILLED = 1;
    this.LINE = 2;
    this.BORDER = 3;
  }

  // ライン完成時の領域計算
  calculateNewTerritory(linePoints) {
    // 1. ラインをグリッドに描画
    this.drawLineToGrid(linePoints);

    // 2. 閉じた領域を検出
    const closedRegions = this.findClosedRegions();

    // 3. 各領域内の敵数をカウント
    const regionData = closedRegions.map(region => ({
      area: region.points.length,
      enemies: this.countEnemiesInRegion(region.points),
      pixels: region.points
    }));

    // 4. 敵のいない領域を埋める
    const filledRegions = regionData.filter(r => r.enemies === 0);
    filledRegions.forEach(region => {
      region.pixels.forEach(point => {
        this.grid[point.y * this.width + point.x] = this.FILLED;
      });
    });

    return {
      totalFilled: this.calculateTotalFilled(),
      newlyFilled: filledRegions.reduce((sum, r) => sum + r.area, 0),
      regions: filledRegions
    };
  }

  // Flood Fillアルゴリズム
  floodFill(startX, startY, targetValue, replaceValue) {
    if (this.getGrid(startX, startY) !== targetValue) return [];

    const stack = [{x: startX, y: startY}];
    const filled = [];
    const visited = new Set();

    while (stack.length > 0) {
      const {x, y} = stack.pop();
      const key = `${x},${y}`;

      if (visited.has(key)) continue;
      visited.add(key);

      if (x < 0 || x >= this.width || y < 0 || y >= this.height) continue;
      if (this.getGrid(x, y) !== targetValue) continue;

      this.setGrid(x, y, replaceValue);
      filled.push({x, y});

      // 4方向に拡張
      stack.push(
        {x: x + 1, y: y},
        {x: x - 1, y: y},
        {x: x, y: y + 1},
        {x: x, y: y - 1}
      );
    }

    return filled;
  }
}
```

#### 3.1.2 占有率計算
```javascript
const TERRITORY_CONFIG = {
  // クリア条件（占有率）
  CLEAR_THRESHOLDS: {
    LEVEL_1: 80,    // レベル1: 80%
    LEVEL_2: 90,    // レベル2: 90%  
    LEVEL_3: 100    // レベル3: 100%（Perfect）
  },

  // 得点計算
  SCORE_PER_PIXEL: 10,
  BONUS_MULTIPLIER: {
    FAST_CLEAR: 2.0,      // 高速クリア
    PERFECT_CLEAR: 3.0,   // 100%クリア
    NO_DEATH: 1.5         // ノーミス
  }
};

function calculateOccupancyRate(territorySystem) {
  const totalPlayArea = territorySystem.width * territorySystem.height;
  const filledArea = territorySystem.calculateTotalFilled();
  const borderArea = territorySystem.calculateBorderArea();

  const playableArea = totalPlayArea - borderArea;
  const occupancyRate = (filledArea / playableArea) * 100;

  return {
    rate: Math.min(100, occupancyRate),
    filledPixels: filledArea,
    totalPixels: playableArea,
    clearLevel: getClearLevel(occupancyRate)
  };
}
```

### 3.2 レベルメーターシステム

#### 3.2.1 20段階レベル管理
```javascript
const LEVEL_METER_CONFIG = {
  MAX_LEVEL: 20,
  INITIAL_LEVEL: 1,

  // レベル変動条件
  INCREASE_CONDITIONS: {
    TERRITORY_GAIN: {
      threshold: 5,     // 5%以上の領域獲得
      increment: 1
    },
    TIME_BONUS: {
      interval: 30000,  // 30秒毎
      increment: 1
    },
    ENEMY_ELIMINATION: {
      points: 2         // 敵撃破で+2
    }
  },

  DECREASE_CONDITIONS: {
    DEATH: -3,          // 死亡で-3
    TIMEOUT: -1,        // タイムアウトで-1
    TERRITORY_LOSS: -2  // 領域破壊で-2
  }
};

class LevelMeter {
  constructor() {
    this.currentLevel = LEVEL_METER_CONFIG.INITIAL_LEVEL;
    this.experience = 0;
    this.maxExperience = 100;
  }

  // レベル変動処理
  modifyLevel(changeType, amount = 1) {
    const config = LEVEL_METER_CONFIG;
    let change = 0;

    switch (changeType) {
      case 'TERRITORY_GAIN':
        if (amount >= config.INCREASE_CONDITIONS.TERRITORY_GAIN.threshold) {
          change = config.INCREASE_CONDITIONS.TERRITORY_GAIN.increment;
        }
        break;

      case 'ENEMY_DEFEAT':
        change = config.INCREASE_CONDITIONS.ENEMY_ELIMINATION.points;
        break;

      case 'DEATH':
        change = config.DECREASE_CONDITIONS.DEATH;
        break;

      case 'TERRITORY_DESTROYED':
        change = config.DECREASE_CONDITIONS.TERRITORY_LOSS;
        break;
    }

    this.currentLevel = Math.max(1, 
      Math.min(config.MAX_LEVEL, this.currentLevel + change)
    );

    return {
      newLevel: this.currentLevel,
      change: change,
      maxLevel: config.MAX_LEVEL
    };
  }

  // レベルに応じた難易度調整
  getDifficultyMultipliers() {
    const level = this.currentLevel;
    return {
      enemySpeed: 1.0 + (level - 1) * 0.05,      // 敵速度: +5%/レベル
      enemyCount: Math.floor(1 + level / 4),      // 敵数: 4レベル毎に+1
      scoreMultiplier: 1.0 + (level - 1) * 0.1,  // スコア倍率: +10%/レベル
      timeLimit: Math.max(60, 120 - level * 2)    // 制限時間: -2秒/レベル
    };
  }
}
```

### 3.3 クリア条件システム

#### 3.3.1 段階別クリア条件
```javascript
const CLEAR_SYSTEM = {
  // 各レベルのクリア条件
  CLEAR_LEVELS: [
    {
      name: "NORMAL_CLEAR",
      threshold: 80,
      bonus: 1000,
      description: "80%以上の領域を占有"
    },
    {
      name: "GREAT_CLEAR", 
      threshold: 90,
      bonus: 5000,
      description: "90%以上の領域を占有"
    },
    {
      name: "PERFECT_CLEAR",
      threshold: 100,
      bonus: 20000,
      description: "100%の領域を占有"
    }
  ],

  // 特殊クリア条件
  SPECIAL_CONDITIONS: {
    TIME_ATTACK: {
      timeLimit: 60,    // 60秒以内
      bonusMultiplier: 2.0
    },
    NO_DEATH: {
      deathLimit: 0,    // ノーミス
      bonusMultiplier: 1.5
    },
    ENEMY_CLEAR: {
      eliminateAll: true, // 全敵撃破
      bonusMultiplier: 3.0
    }
  }
};

class ClearJudgment {
  checkClearCondition(occupancyRate, timeElapsed, deaths, enemiesRemaining) {
    const results = {
      cleared: false,
      clearLevel: null,
      bonuses: [],
      totalBonus: 0
    };

    // 基本クリア判定
    for (const level of CLEAR_SYSTEM.CLEAR_LEVELS) {
      if (occupancyRate >= level.threshold) {
        results.cleared = true;
        results.clearLevel = level;
        results.totalBonus += level.bonus;
        break;
      }
    }

    if (!results.cleared) return results;

    // 特殊ボーナス判定
    const special = CLEAR_SYSTEM.SPECIAL_CONDITIONS;

    if (timeElapsed <= special.TIME_ATTACK.timeLimit) {
      results.bonuses.push('TIME_ATTACK');
      results.totalBonus = Math.floor(results.totalBonus * special.TIME_ATTACK.bonusMultiplier);
    }

    if (deaths === 0) {
      results.bonuses.push('NO_DEATH');
      results.totalBonus = Math.floor(results.totalBonus * special.NO_DEATH.bonusMultiplier);
    }

    if (enemiesRemaining === 0) {
      results.bonuses.push('ENEMY_CLEAR');
      results.totalBonus = Math.floor(results.totalBonus * special.ENEMY_CLEAR.bonusMultiplier);
    }

    return results;
  }
}
```

---

## 4. 敵AI仕様

### 4.1 ボス敵仕様（3種類）

#### 4.1.1 ヘビ型ボス（Snake Boss）
```javascript
const SNAKE_BOSS_CONFIG = {
  // 基本パラメータ
  BASE_SPEED: 1.2,
  SEGMENT_COUNT: 8,
  SEGMENT_SIZE: 8,
  TURN_RADIUS: 16,

  // 行動パターン
  BEHAVIORS: {
    PATROL: {
      duration: 5000,       // 5秒間
      speed_multiplier: 1.0,
      pattern: 'RANDOM_WALK'
    },
    CHASE: {
      duration: 3000,       // 3秒間  
      speed_multiplier: 1.5,
      pattern: 'DIRECT_PURSUIT'
    },
    RAGE: {
      duration: 8000,       // 8秒間
      speed_multiplier: 2.0,
      pattern: 'AGGRESSIVE_CHASE'
    }
  },

  // 発狂システム
  RAGE_CONDITIONS: {
    TERRITORY_LOSS: 0.15,   // 15%以上の領域喪失
    TIME_TRIGGER: 60000,    // 60秒経過
    HEALTH_LOW: 0.3         // 体力30%以下
  }
};

class SnakeBoss {
  constructor(x, y) {
    this.segments = [{x, y}];
    this.direction = Math.random() * Math.PI * 2;
    this.speed = SNAKE_BOSS_CONFIG.BASE_SPEED;
    this.currentBehavior = 'PATROL';
    this.behaviorTimer = 0;
    this.rageMode = false;
  }

  update(deltaTime, player, territoryMap) {
    this.updateBehavior(deltaTime, player, territoryMap);
    this.updateMovement(deltaTime);
    this.updateSegments();
    this.checkTerritoryDestruction(territoryMap);
  }

  updateBehavior(deltaTime, player, territoryMap) {
    this.behaviorTimer += deltaTime;
    const config = SNAKE_BOSS_CONFIG.BEHAVIORS[this.currentBehavior];

    // 発狂状態チェック
    if (!this.rageMode && this.checkRageConditions(territoryMap)) {
      this.enterRageMode();
    }

    // 行動切り替え
    if (this.behaviorTimer >= config.duration) {
      this.switchBehavior(player);
      this.behaviorTimer = 0;
    }

    // 行動実行
    switch (this.currentBehavior) {
      case 'PATROL':
        this.patrolBehavior();
        break;
      case 'CHASE':
        this.chaseBehavior(player);
        break;
      case 'RAGE':
        this.rageBehavior(player);
        break;
    }
  }

  // 領域破壊機能
  destroyTerritory(territoryMap) {
    const destructionRadius = this.rageMode ? 16 : 8;

    this.segments.forEach(segment => {
      for (let dx = -destructionRadius; dx <= destructionRadius; dx++) {
        for (let dy = -destructionRadius; dy <= destructionRadius; dy++) {
          if (dx * dx + dy * dy <= destructionRadius * destructionRadius) {
            const tx = Math.floor((segment.x + dx) / 8);
            const ty = Math.floor((segment.y + dy) / 8);

            if (territoryMap.isFilledTile(tx, ty)) {
              territoryMap.setTile(tx, ty, territoryMap.EMPTY);
            }
          }
        }
      }
    });
  }
}
```

#### 4.1.2 細胞核型ボス（Nucleus Boss）
```javascript
const NUCLEUS_BOSS_CONFIG = {
  // 基本パラメータ
  CORE_SIZE: 24,
  ORBIT_COUNT: 6,
  ORBIT_RADIUS: 48,
  BASE_SPEED: 0.8,

  // 軌道衛星
  SATELLITES: {
    COUNT: 6,
    SIZE: 8,
    ORBIT_SPEED: 0.05,     // ラジアン/フレーム
    PULSE_FREQUENCY: 2000   // 2秒毎のパルス攻撃
  },

  // 行動パターン
  BEHAVIORS: {
    FLOAT: {
      duration: 4000,
      movement: 'SLOW_DRIFT'
    },
    PULSE_ATTACK: {
      duration: 2000,
      satellites_speed: 2.0
    },
    TERRITORY_SCAN: {
      duration: 6000,
      scan_radius: 64
    }
  }
};

class NucleusBoss {
  constructor(x, y) {
    this.coreX = x;
    this.coreY = y;
    this.satellites = [];
    this.orbitAngle = 0;
    this.pulseTimer = 0;

    // 衛星初期化
    for (let i = 0; i < NUCLEUS_BOSS_CONFIG.SATELLITES.COUNT; i++) {
      this.satellites.push({
        angle: (i / NUCLEUS_BOSS_CONFIG.SATELLITES.COUNT) * Math.PI * 2,
        radius: NUCLEUS_BOSS_CONFIG.ORBIT_RADIUS,
        phase: 0
      });
    }
  }

  update(deltaTime, player, territoryMap) {
    this.updateCore(deltaTime);
    this.updateSatellites(deltaTime);
    this.updatePulseAttack(deltaTime, territoryMap);
    this.scanAndDestroyTerritory(territoryMap);
  }

  // パルス攻撃（領域破壊波）
  pulseAttack(territoryMap) {
    const maxRadius = 80;
    const pulseSpeed = 4; // ピクセル/フレーム

    for (let radius = 0; radius <= maxRadius; radius += pulseSpeed) {
      setTimeout(() => {
        this.destroyInRadius(territoryMap, radius, radius + pulseSpeed);
      }, radius / pulseSpeed * 16); // 60FPS基準
    }
  }

  destroyInRadius(territoryMap, innerRadius, outerRadius) {
    const centerTx = Math.floor(this.coreX / 8);
    const centerTy = Math.floor(this.coreY / 8);

    for (let dx = -outerRadius / 8; dx <= outerRadius / 8; dx++) {
      for (let dy = -outerRadius / 8; dy <= outerRadius / 8; dy++) {
        const distance = Math.sqrt(dx * dx + dy * dy) * 8;

        if (distance >= innerRadius && distance <= outerRadius) {
          const tx = centerTx + dx;
          const ty = centerTy + dy;

          if (territoryMap.isFilledTile(tx, ty)) {
            territoryMap.setTile(tx, ty, territoryMap.EMPTY);
          }
        }
      }
    }
  }
}
```

#### 4.1.3 ギザギザ型ボス（Zigzag Boss）
```javascript
const ZIGZAG_BOSS_CONFIG = {
  // 基本パラメータ
  SPIKE_COUNT: 12,
  CORE_SIZE: 16,
  SPIKE_LENGTH: 8,
  ROTATION_SPEED: 0.02,   // ラジアン/フレーム

  // 攻撃パターン
  ATTACKS: {
    SPIN_ATTACK: {
      duration: 3000,
      rotation_speed: 0.1,
      movement_speed: 2.0
    },
    DRILL_ATTACK: {
      duration: 2000,
      drill_speed: 4.0,
      destruction_width: 16
    },
    SCATTER_SHOT: {
      duration: 1000,
      projectile_count: 8,
      projectile_speed: 3.0
    }
  }
};

class ZigzagBoss {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.rotation = 0;
    this.spikes = [];
    this.currentAttack = null;
    this.attackTimer = 0;

    // スパイク初期化
    for (let i = 0; i < ZIGZAG_BOSS_CONFIG.SPIKE_COUNT; i++) {
      this.spikes.push({
        angle: (i / ZIGZAG_BOSS_CONFIG.SPIKE_COUNT) * Math.PI * 2,
        length: ZIGZAG_BOSS_CONFIG.SPIKE_LENGTH,
        extended: false
      });
    }
  }

  // ドリル攻撃（直線領域破壊）
  drillAttack(targetX, targetY, territoryMap) {
    const dx = targetX - this.x;
    const dy = targetY - this.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    const steps = Math.ceil(distance / 4);

    for (let step = 0; step < steps; step++) {
      const x = this.x + (dx / steps) * step;
      const y = this.y + (dy / steps) * step;

      // ドリル幅分の領域を破壊
      const destructionWidth = ZIGZAG_BOSS_CONFIG.ATTACKS.DRILL_ATTACK.destruction_width;

      for (let dx = -destructionWidth / 2; dx <= destructionWidth / 2; dx += 8) {
        for (let dy = -destructionWidth / 2; dy <= destructionWidth / 2; dy += 8) {
          const tx = Math.floor((x + dx) / 8);
          const ty = Math.floor((y + dy) / 8);

          if (territoryMap.isFilledTile(tx, ty)) {
            territoryMap.setTile(tx, ty, territoryMap.EMPTY);
          }
        }
      }
    }
  }
}
```

### 4.2 雑魚敵仕様

#### 4.2.1 基本雑魚敵（Basic Enemy）
```javascript
const BASIC_ENEMY_CONFIG = {
  SPEED: 1.0,
  SIZE: 6,
  COLLISION_RADIUS: 3,
  SPAWN_INTERVAL: 10000,  // 10秒毎
  MAX_COUNT: 4,

  BEHAVIORS: ['RANDOM_WALK', 'WALL_FOLLOW', 'PLAYER_AVOID']
};

class BasicEnemy {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.direction = Math.random() * Math.PI * 2;
    this.speed = BASIC_ENEMY_CONFIG.SPEED;
    this.behavior = 'RANDOM_WALK';
    this.behaviorTimer = 0;
  }

  update(deltaTime, player, territoryMap) {
    this.updateBehavior(deltaTime, player);
    this.updateMovement(deltaTime, territoryMap);
    this.handleCollisions(territoryMap);
  }
}
```

### 4.3 発狂システム

#### 4.3.1 発狂条件
```javascript
const RAGE_SYSTEM = {
  TRIGGERS: {
    TERRITORY_LOSS: {
      threshold: 0.2,        // 20%以上の領域喪失
      rage_duration: 15000   // 15秒間
    },
    TIME_PRESSURE: {
      remaining_time: 30000, // 残り30秒
      rage_duration: 10000
    },
    PLAYER_AGGRESSION: {
      line_length: 100,      // 100ピクセル以上のライン
      rage_duration: 8000
    }
  },

  EFFECTS: {
    SPEED_MULTIPLIER: 2.5,
    DESTRUCTION_POWER: 2.0,
    ATTACK_FREQUENCY: 0.5    // 攻撃間隔半減
  }
};

class RageSystem {
  constructor() {
    this.rageActive = false;
    this.rageTimer = 0;
    this.rageCause = null;
  }

  checkRageConditions(gameState) {
    const triggers = RAGE_SYSTEM.TRIGGERS;

    // 領域喪失チェック
    if (gameState.territoryLossRate >= triggers.TERRITORY_LOSS.threshold) {
      this.activateRage('TERRITORY_LOSS', triggers.TERRITORY_LOSS.rage_duration);
      return true;
    }

    // 時間切迫チェック  
    if (gameState.remainingTime <= triggers.TIME_PRESSURE.remaining_time) {
      this.activateRage('TIME_PRESSURE', triggers.TIME_PRESSURE.rage_duration);
      return true;
    }

    return false;
  }

  activateRage(cause, duration) {
    this.rageActive = true;
    this.rageCause = cause;
    this.rageTimer = duration;

    // 全敵にrage効果を適用
    this.applyRageToEnemies();
  }
}
```

---

## 5. アイテム・パワーアップシステム

### 5.1 アイテム種類と効果

#### 5.1.1 パワーアップアイテム
```javascript
const POWERUP_ITEMS = {
  SPEED_BOOST: {
    name: "スピードアップ",
    duration: 10000,     // 10秒間
    effect: { speed_multiplier: 1.5 },
    rarity: 'COMMON',
    spawn_probability: 0.3
  },

  SHIELD: {
    name: "シールド",
    duration: 8000,      // 8秒間
    effect: { invincible: true },
    rarity: 'RARE',
    spawn_probability: 0.15
  },

  DOUBLE_SCORE: {
    name: "スコア2倍",
    duration: 15000,     // 15秒間
    effect: { score_multiplier: 2.0 },
    rarity: 'COMMON',
    spawn_probability: 0.25
  },

  FREEZE_ENEMIES: {
    name: "敵凍結",
    duration: 5000,      // 5秒間
    effect: { freeze_enemies: true },
    rarity: 'LEGENDARY',
    spawn_probability: 0.05
  }
};
```

### 5.2 天使/ドクロ切り替えシステム

#### 5.2.1 切り替え機構
```javascript
class AngelSkullSystem {
  constructor() {
    this.currentMode = 'ANGEL';  // 'ANGEL' または 'SKULL'
    this.switchTimer = 0;
    this.switchInterval = 8000;   // 8秒毎に切り替え
    this.warningTime = 2000;      // 切り替え2秒前に警告
  }

  update(deltaTime) {
    this.switchTimer += deltaTime;

    if (this.switchTimer >= this.switchInterval) {
      this.switchMode();
      this.switchTimer = 0;
    }
  }

  switchMode() {
    this.currentMode = this.currentMode === 'ANGEL' ? 'SKULL' : 'ANGEL';

    // 全アイテムの効果を切り替え
    this.updateAllItemEffects();
  }

  getItemEffect(baseEffect) {
    if (this.currentMode === 'SKULL') {
      // ドクロモードでは効果が逆転
      return this.invertEffect(baseEffect);
    }
    return baseEffect;
  }
}
```

---

## 6. ステージ・キャラクター構成

### 6.1 キャラクター仕様（6種類）

#### 6.1.1 キャラクター一覧
```javascript
const CHARACTER_ROSTER = [
  {
    id: 'MIKI',
    name: 'ミキ',
    difficulty: 'EASY',
    background_theme: 'BEACH',
    special_enemy: 'SNAKE_BOSS',
    clear_bonus: 1000
  },
  {
    id: 'YUKI', 
    name: 'ユキ',
    difficulty: 'NORMAL',
    background_theme: 'MOUNTAIN',
    special_enemy: 'NUCLEUS_BOSS',
    clear_bonus: 2000
  },
  // ... 他4キャラクター
];
```

### 6.2 3ラウンド構成
- **Round 1**: 80%クリア必須
- **Round 2**: 90%クリア必須  
- **Round 3**: 100%クリア推奨

---

## 7. スコア・タイムシステム

### 7.1 スコア計算式
```javascript
const SCORING_SYSTEM = {
  BASE_SCORES: {
    PIXEL_FILL: 10,           // 1ピクセル占有毎
    TERRITORY_COMPLETE: 500,   // 領域完成毎
    ENEMY_DEFEAT: 1000,       // 敵撃破毎
    TIME_BONUS: 50            // 残り時間1秒毎
  },

  MULTIPLIERS: {
    PERFECT_CLEAR: 3.0,
    FAST_CLEAR: 2.0,
    NO_DEATH: 1.5,
    COMBO: (combo) => Math.min(5.0, 1.0 + combo * 0.1)
  }
};
```

### 7.2 エクステンド条件
- **初回**: 50,000点
- **2回目以降**: 100,000点毎

---

## 8. グラフィック・アニメーション仕様

### 8.1 スプライト管理
```javascript
const SPRITE_CONFIG = {
  PLAYER: {
    size: [8, 8],
    frames: 4,
    animation_speed: 8
  },

  ENEMIES: {
    SNAKE: { size: [8, 8], frames: 2 },
    NUCLEUS: { size: [24, 24], frames: 6 },
    ZIGZAG: { size: [16, 16], frames: 8 }
  }
};
```

### 8.2 エフェクトシステム
- **パーティクル**: 領域完成時
- **フラッシュ**: 敵撃破時
- **ウェーブ**: パワーアップ取得時

---

## 9. サウンドシステム

### 9.1 音声ファイル仕様
- **BGM**: OGG Vorbis, 44.1kHz, Stereo
- **効果音**: WAV, 22.05kHz, Mono
- **ボイス**: MP3, 44.1kHz, Stereo

### 9.2 サウンド管理
```javascript
const AUDIO_CONFIG = {
  BGM_VOLUME: 0.7,
  SFX_VOLUME: 0.8,
  VOICE_VOLUME: 0.9,

  CROSSFADE_TIME: 1000,  // 1秒でクロスフェード
  MAX_CONCURRENT_SFX: 8
};
```

---

## 10. 技術実装仕様

### 10.1 データ構造

#### 10.1.1 ゲーム状態管理
```javascript
class GameState {
  constructor() {
    this.phase = 'MENU';  // MENU, PLAYING, PAUSED, GAME_OVER
    this.score = 0;
    this.lives = 3;
    this.level = 1;
    this.timeRemaining = 120000;  // 2分

    this.territory = new TerritoryMap();
    this.player = new Player();
    this.enemies = [];
    this.items = [];
    this.effects = [];
  }
}
```

### 10.2 衝突検出システム
```javascript
class CollisionSystem {
  checkCollisions() {
    // AABB (Axis-Aligned Bounding Box) 衝突判定
    // Spatial Hash Grid最適化
    // Broad Phase → Narrow Phase 検出
  }
}
```

### 10.3 ファイル構成
```
/src
├── core/
│   ├── Game.js           # メインゲームループ
│   ├── GameState.js      # 状態管理
│   └── InputManager.js   # 入力処理
├── entities/
│   ├── Player.js         # プレイヤー
│   ├── enemies/          # 敵AI
│   └── items/            # アイテム
├── systems/
│   ├── Territory.js      # 陣取りシステム
│   ├── Collision.js      # 衝突検出
│   └── Rendering.js      # 描画エンジン
└── assets/
    ├── sprites/          # 画像リソース
    ├── sounds/           # 音声リソース
    └── data/             # ゲームデータ
```

---

## 11. 開発フェーズ計画

### Phase 1: 基本システム (週1-4)
- ✅ **Week 1**: プロジェクト セットアップ、Canvas描画基盤
- ✅ **Week 2**: プレイヤー移動、基本入力システム
- ✅ **Week 3**: フィールド管理、陣取り基本実装
- ✅ **Week 4**: 基本UI、スコア表示

### Phase 2: コア ゲームプレイ (週5-8)
- 🔄 **Week 5**: 敵AI基本実装（3種ボス）
- ⏳ **Week 6**: 衝突検出、死亡/復活システム  
- ⏳ **Week 7**: レベルメーター、クリア判定
- ⏳ **Week 8**: アイテムシステム、天使ドクロ

### Phase 3: 完成・最適化 (週9-12)
- ⏳ **Week 9**: サウンドシステム、BGM実装
- ⏳ **Week 10**: グラフィック改善、エフェクト
- ⏳ **Week 11**: 全6キャラクター実装
- ⏳ **Week 12**: バグ修正、パフォーマンス最適化

### 開発マイルストーン
1. **Alpha版** (Week 4): 基本プレイ可能
2. **Beta版** (Week 8): 主要機能実装完了
3. **RC版** (Week 11): 全機能実装、テスト中
4. **Gold版** (Week 12): リリース準備完了

---

## 実装優先度

### 🔴 最高優先度 (Phase 1必須)
- フィールド描画・プレイヤー移動
- 陣取りアルゴリズム (Flood Fill)
- 基本衝突検出

### 🟡 高優先度 (Phase 2必須)  
- 3種ボス敵AI実装
- レベルメーター システム
- クリア判定ロジック

### 🟢 中優先度 (Phase 3)
- アイテムシステム
- サウンド・グラフィック
- 全キャラクター実装

### ⚪ 低優先度 (オプション)
- 追加エフェクト
- 設定メニュー
- スコアランキング

---

*本仕様書は、オリジナル「ギャルズパニック」の完全再現を目的とした技術仕様書です。Claude Code環境での実装を前提とし、実現可能性を最優先に設計されています。*

**作成者**: Claude AI Assistant  
**最終更新**: 2025年9月11日  
**バージョン**: 1.0