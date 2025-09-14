class InputManager {
    constructor() {
        this.keys = {};
        this.previousKeys = {};
        this.gamepad = null;
        
        // 入力マッピング
        this.inputMap = {
            UP: ['ArrowUp', 'KeyW'],
            DOWN: ['ArrowDown', 'KeyS'],
            LEFT: ['ArrowLeft', 'KeyA'],
            RIGHT: ['ArrowRight', 'KeyD'],
            UP_LEFT: ['KeyQ'],
            UP_RIGHT: ['KeyE'],
            DOWN_LEFT: ['KeyZ'],
            DOWN_RIGHT: ['KeyC'],
            BUTTON_A: ['Space', 'KeyJ'],
            BUTTON_B: ['ShiftLeft', 'KeyK'],
            START: ['Enter'],
            PAUSE: ['Escape']
        };

        this.initEventListeners();
    }

    initEventListeners() {
        document.addEventListener('keydown', (e) => {
            this.keys[e.code] = true;
            // スペースキーのデフォルト動作を防ぐ
            if (e.code === 'Space') {
                e.preventDefault();
            }
        });

        document.addEventListener('keyup', (e) => {
            this.keys[e.code] = false;
            if (e.code === 'Space') {
                e.preventDefault();
            }
        });
        
        // フォーカス確保
        document.addEventListener('click', () => {
            document.body.focus();
        });

        window.addEventListener('gamepadconnected', (e) => {
            this.gamepad = e.gamepad;
            console.log('Gamepad connected:', e.gamepad.id);
        });

        window.addEventListener('gamepaddisconnected', () => {
            this.gamepad = null;
            console.log('Gamepad disconnected');
        });
    }

    update() {
        // 前フレームのキー状態を保存
        this.previousKeys = { ...this.keys };

        // ゲームパッド入力の更新
        if (this.gamepad) {
            const gamepads = navigator.getGamepads();
            this.gamepad = gamepads[0];
        }
        
        // デバッグ出力を削除（パフォーマンス最適化）
    }

    isPressed(action) {
        const keys = this.inputMap[action];
        if (!keys) return false;

        // キーボード入力チェック
        for (const key of keys) {
            if (this.keys[key]) return true;
        }

        // ゲームパッド入力チェック
        if (this.gamepad) {
            switch (action) {
                case 'UP':
                    return this.gamepad.axes[1] < -0.5 || this.gamepad.buttons[12]?.pressed;
                case 'DOWN':
                    return this.gamepad.axes[1] > 0.5 || this.gamepad.buttons[13]?.pressed;
                case 'LEFT':
                    return this.gamepad.axes[0] < -0.5 || this.gamepad.buttons[14]?.pressed;
                case 'RIGHT':
                    return this.gamepad.axes[0] > 0.5 || this.gamepad.buttons[15]?.pressed;
                case 'BUTTON_A':
                    return this.gamepad.buttons[0]?.pressed;
                case 'BUTTON_B':
                    return this.gamepad.buttons[1]?.pressed;
                case 'START':
                    return this.gamepad.buttons[9]?.pressed;
                case 'PAUSE':
                    return this.gamepad.buttons[8]?.pressed;
            }
        }

        return false;
    }

    isJustPressed(action) {
        const keys = this.inputMap[action];
        if (!keys) return false;

        for (const key of keys) {
            if (this.keys[key] && !this.previousKeys[key]) {
                return true;
            }
        }

        return false;
    }

    getDirection() {
        let dx = 0;
        let dy = 0;

        if (this.isPressed('UP')) dy = -1;
        if (this.isPressed('DOWN')) dy = 1;
        if (this.isPressed('LEFT')) dx = -1;
        if (this.isPressed('RIGHT')) dx = 1;

        // 斜め入力の処理
        if (dx === 0 && dy === 0) {
            if (this.isPressed('UP_LEFT')) { dx = -1; dy = -1; }
            if (this.isPressed('UP_RIGHT')) { dx = 1; dy = -1; }
            if (this.isPressed('DOWN_LEFT')) { dx = -1; dy = 1; }
            if (this.isPressed('DOWN_RIGHT')) { dx = 1; dy = 1; }
        }

        // 正規化
        if (dx !== 0 && dy !== 0) {
            const length = Math.sqrt(dx * dx + dy * dy);
            dx /= length;
            dy /= length;
        }

        return { x: dx, y: dy };
    }
}