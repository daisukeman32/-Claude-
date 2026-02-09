/**
 * InputManager - Handles keyboard input for the rhythm game
 *
 * Key mappings:
 *   Snare (ドン/Red): D, F keys (left hand)
 *   Hi-hat (カッ/Blue): J, K keys (right hand)
 *
 * Navigation:
 *   Arrow keys, Enter, Escape
 */
class InputManager {
    constructor() {
        this.keys = {};
        this.justPressed = {};
        this.callbacks = {
            snare: [],
            hihat: [],
            any: []
        };

        // Key mappings
        this.SNARE_KEYS = ['KeyD', 'KeyF'];
        this.HIHAT_KEYS = ['KeyJ', 'KeyK'];
        this.NAV_KEYS = {
            up: ['ArrowUp', 'KeyW'],
            down: ['ArrowDown', 'KeyS'],
            left: ['ArrowLeft', 'KeyA'],
            right: ['ArrowRight', 'KeyD'],
            confirm: ['Enter', 'Space'],
            back: ['Escape', 'Backspace']
        };

        this._onKeyDown = this._onKeyDown.bind(this);
        this._onKeyUp = this._onKeyUp.bind(this);

        document.addEventListener('keydown', this._onKeyDown);
        document.addEventListener('keyup', this._onKeyUp);
    }

    _onKeyDown(e) {
        if (this.keys[e.code]) return; // Ignore repeat
        this.keys[e.code] = true;
        this.justPressed[e.code] = true;

        const timestamp = performance.now();

        // Check drum inputs
        if (this.SNARE_KEYS.includes(e.code)) {
            e.preventDefault();
            this.callbacks.snare.forEach(cb => cb(timestamp));
            this.callbacks.any.forEach(cb => cb('snare', timestamp));
        } else if (this.HIHAT_KEYS.includes(e.code)) {
            e.preventDefault();
            this.callbacks.hihat.forEach(cb => cb(timestamp));
            this.callbacks.any.forEach(cb => cb('hihat', timestamp));
        }
    }

    _onKeyUp(e) {
        this.keys[e.code] = false;
    }

    /**
     * Register a callback for drum hit events
     * @param {string} type - 'snare', 'hihat', or 'any'
     * @param {Function} callback - Called with timestamp (and type for 'any')
     */
    onDrumHit(type, callback) {
        if (this.callbacks[type]) {
            this.callbacks[type].push(callback);
        }
    }

    /**
     * Remove all callbacks
     */
    clearCallbacks() {
        this.callbacks.snare = [];
        this.callbacks.hihat = [];
        this.callbacks.any = [];
    }

    /**
     * Check if a key was just pressed this frame
     */
    isJustPressed(code) {
        return !!this.justPressed[code];
    }

    /**
     * Check if a key is currently held
     */
    isPressed(code) {
        return !!this.keys[code];
    }

    /**
     * Check navigation input
     */
    isNavJustPressed(direction) {
        const codes = this.NAV_KEYS[direction];
        if (!codes) return false;
        return codes.some(code => this.justPressed[code]);
    }

    /**
     * Clear just-pressed states (call at end of each frame)
     */
    clearFrame() {
        this.justPressed = {};
    }

    destroy() {
        document.removeEventListener('keydown', this._onKeyDown);
        document.removeEventListener('keyup', this._onKeyUp);
    }
}
