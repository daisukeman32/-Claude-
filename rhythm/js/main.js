/**
 * Main entry point - Screen management and game flow
 *
 * Screens:
 *   title    → Song select (Enter)
 *   select   → Gameplay (Enter on song)
 *   gameplay → Results (auto on finish)
 *   results  → Song select (ESC) or retry (Enter)
 */
class RhythmGame {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');

        // Set canvas size
        this.canvas.width = 960;
        this.canvas.height = 540;

        // Initialize systems
        this.audio = new AudioEngine();
        this.renderer = new Renderer(this.canvas);
        this.particles = new ParticleSystem();
        this.input = new InputManager();
        this.game = new GameEngine(this.audio, this.renderer, this.particles, this.input);

        // Screen state
        this.screen = 'title';
        this.selectedSong = 0;
        this.lastChart = null;
        this.result = null;
        this.initialized = false;

        // Frame timing
        this.lastTime = 0;

        // Bind methods
        this._loop = this._loop.bind(this);
        this._onKeyForScreens = this._onKeyForScreens.bind(this);

        document.addEventListener('keydown', this._onKeyForScreens);
    }

    /**
     * Initialize audio on first user interaction
     */
    async init() {
        if (!this.initialized) {
            await this.audio.init();
            this.initialized = true;
        }
    }

    /**
     * Start the main loop
     */
    start() {
        this.lastTime = performance.now();
        requestAnimationFrame(this._loop);
    }

    /**
     * Main loop
     */
    _loop(timestamp) {
        const dt = Math.min((timestamp - this.lastTime) / 1000, 0.05); // Cap at 50ms
        this.lastTime = timestamp;

        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        switch (this.screen) {
            case 'title':
                this.renderer.renderTitleScreen(timestamp);
                break;

            case 'select':
                this.renderer.renderSongSelect(CHART_LIST, this.selectedSong, timestamp);
                break;

            case 'gameplay':
                this.game.update(dt, timestamp);
                this.game.render(timestamp);

                // Check if game finished
                if (this.game.isFinished()) {
                    this.result = this.game.getResults();
                    this.screen = 'results';
                    this.game.destroy();
                }
                break;

            case 'results':
                this.renderer.renderResultScreen(this.result, timestamp);
                break;
        }

        this.input.clearFrame();
        requestAnimationFrame(this._loop);
    }

    /**
     * Handle keyboard for screen navigation
     */
    async _onKeyForScreens(e) {
        switch (this.screen) {
            case 'title':
                if (e.code === 'Enter' || e.code === 'Space') {
                    e.preventDefault();
                    await this.init();
                    this.screen = 'select';
                    this.audio.playClick(true);
                }
                break;

            case 'select':
                if (e.code === 'ArrowUp') {
                    e.preventDefault();
                    this.selectedSong = Math.max(0, this.selectedSong - 1);
                    this.audio.playClick(false);
                } else if (e.code === 'ArrowDown') {
                    e.preventDefault();
                    this.selectedSong = Math.min(CHART_LIST.length - 1, this.selectedSong + 1);
                    this.audio.playClick(false);
                } else if (e.code === 'Enter') {
                    e.preventDefault();
                    this.lastChart = CHART_LIST[this.selectedSong];
                    this.audio.playClick(true);
                    await this._startGameplay(this.lastChart);
                } else if (e.code === 'Escape') {
                    e.preventDefault();
                    this.screen = 'title';
                    this.audio.playClick(false);
                }
                break;

            case 'gameplay':
                if (e.code === 'Escape') {
                    e.preventDefault();
                    this.game.destroy();
                    this.screen = 'select';
                }
                break;

            case 'results':
                if (e.code === 'Enter') {
                    e.preventDefault();
                    // Retry same song
                    if (this.lastChart) {
                        this.audio.playClick(true);
                        await this._startGameplay(this.lastChart);
                    }
                } else if (e.code === 'Escape') {
                    e.preventDefault();
                    this.screen = 'select';
                    this.audio.playClick(false);
                }
                break;
        }
    }

    /**
     * Start gameplay with a chart
     */
    async _startGameplay(chart) {
        this.screen = 'gameplay';
        this.particles.clear();
        await this.game.startGame(chart);
    }
}

// === Application startup ===
window.addEventListener('DOMContentLoaded', () => {
    const app = new RhythmGame();
    app.start();
});
