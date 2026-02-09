/**
 * GameEngine - Core game logic for the rhythm game
 *
 * Handles:
 * - Game timing synchronized with audio
 * - Note spawning and lifecycle
 * - Hit detection with timing windows
 * - Scoring, combo, and soul gauge
 * - Game flow (count-in → play → results)
 */
class GameEngine {
    constructor(audio, renderer, particles, input) {
        this.audio = audio;
        this.renderer = renderer;
        this.particles = particles;
        this.input = input;

        // Timing windows (in milliseconds)
        this.TIMING = {
            PERFECT: 30,    // ±30ms
            GREAT: 60,      // ±60ms
            GOOD: 100,      // ±100ms
            MISS: 140       // Beyond this = miss (auto-miss when note passes)
        };

        // Scoring
        this.SCORE = {
            PERFECT: 300,
            GREAT: 200,
            GOOD: 100,
            MISS: 0
        };

        // Soul gauge settings
        this.SOUL = {
            PERFECT: 0.015,
            GREAT: 0.010,
            GOOD: 0.005,
            MISS: -0.025
        };

        this.reset();
    }

    /**
     * Reset all game state
     */
    reset() {
        this.state = {
            phase: 'idle',          // idle, countIn, playing, finished
            chart: null,
            notes: [],
            currentTime: 0,         // Current song time in ms
            audioStartTime: 0,      // When audio started (performance.now)

            // Scoring
            score: 0,
            displayScore: 0,        // Animated score display
            combo: 0,
            maxCombo: 0,
            comboAnim: 0,           // Combo animation scale

            // Soul gauge (0-1)
            soul: 0.5,

            // Stats
            perfect: 0,
            great: 0,
            good: 0,
            miss: 0,
            totalNotes: 0,

            // Count-in
            countInBeat: 0,
            countInProgress: 0,

            // Last judgment (for display)
            lastJudgment: null,
            lastJudgmentTime: 0
        };
    }

    /**
     * Start a new game with the given chart
     */
    async startGame(chart) {
        this.reset();
        this.state.chart = chart;
        this.state.phase = 'countIn';
        this.state.countInBeat = 0;

        // Deep copy notes array
        this.state.notes = chart.notes.map(n => ({
            ...n,
            hit: false,
            missed: false,
            judgment: null
        }));
        this.state.totalNotes = this.state.notes.length;

        // Ensure audio is ready
        await this.audio.resume();

        // Start count-in
        this._countInStartTime = performance.now();
        this._countInBeatDuration = 60000 / chart.bpm;
        this._countInBeats = chart.countIn || 4;

        // Register drum hit callback
        this.input.clearCallbacks();
        this.input.onDrumHit('any', (type, timestamp) => {
            this._onDrumHit(type, timestamp);
        });
    }

    /**
     * Handle drum hit input
     */
    _onDrumHit(type, timestamp) {
        if (this.state.phase !== 'playing') return;

        // Play the drum sound
        if (type === 'snare') {
            this.audio.playSnare();
        } else {
            this.audio.playHihat();
        }

        // Flash the hit zone
        this.renderer.triggerHitFlash(type);

        // Find the closest un-hit note of matching type within timing window
        let closestNote = null;
        let closestDiff = Infinity;

        for (const note of this.state.notes) {
            if (note.hit || note.missed) continue;
            if (note.type !== type) continue;

            const diff = Math.abs(note.time - this.state.currentTime);
            if (diff < this.TIMING.MISS && diff < closestDiff) {
                closestNote = note;
                closestDiff = diff;
            }
        }

        if (!closestNote) {
            // No matching note - empty hit (no penalty for now, but no points)
            return;
        }

        // Determine judgment
        let judgment, score, soulDelta, color;
        if (closestDiff <= this.TIMING.PERFECT) {
            judgment = 'PERFECT';
            score = this.SCORE.PERFECT;
            soulDelta = this.SOUL.PERFECT;
            color = '#FFD700';
        } else if (closestDiff <= this.TIMING.GREAT) {
            judgment = 'GREAT';
            score = this.SCORE.GREAT;
            soulDelta = this.SOUL.GREAT;
            color = '#FF8800';
        } else if (closestDiff <= this.TIMING.GOOD) {
            judgment = 'GOOD';
            score = this.SCORE.GOOD;
            soulDelta = this.SOUL.GOOD;
            color = '#44CC44';
        } else {
            judgment = 'MISS';
            score = 0;
            soulDelta = this.SOUL.MISS;
            color = '#888888';
        }

        // Apply hit
        closestNote.hit = true;
        closestNote.judgment = judgment;

        // Update state
        if (judgment !== 'MISS') {
            this.state.combo++;
            if (this.state.combo > this.state.maxCombo) {
                this.state.maxCombo = this.state.combo;
            }

            // Combo multiplier
            const comboMultiplier = 1 + Math.floor(this.state.combo / 10) * 0.1;
            const finalScore = Math.floor(score * comboMultiplier);
            this.state.score += finalScore;
            this.state.comboAnim = 1.0;

            // Particles
            const noteColor = type === 'snare' ? '#FF3344' : '#3399FF';
            const hitX = this.renderer.HIT_ZONE_X;
            const hitY = this.renderer.LANE_Y;

            this.particles.emitHitBurst(hitX, hitY, noteColor, closestNote.big ? 30 : 15, closestNote.big);
            if (judgment === 'PERFECT') {
                this.particles.emitRingBurst(hitX, hitY, '#FFD700');
                this.audio.playJudgment('perfect');
            }
            this.particles.emitScoreText(hitX, hitY, finalScore);

            // Combo fire
            if (this.state.combo >= 10) {
                this.particles.emitComboFire(hitX, hitY - 60, Math.floor(this.state.combo / 10));
            }
        } else {
            this.state.combo = 0;
            this.particles.emitMiss(this.renderer.HIT_ZONE_X, this.renderer.LANE_Y);
            this.renderer.triggerShake(3);
        }

        // Update stats
        this.state[judgment.toLowerCase()]++;

        // Update soul gauge
        this.state.soul = Math.max(0, Math.min(1, this.state.soul + soulDelta));

        // Judgment text
        this.state.lastJudgment = judgment;
        this.state.lastJudgmentTime = performance.now();
        this.particles.emitJudgmentText(
            this.renderer.HIT_ZONE_X,
            this.renderer.LANE_Y + 55,
            judgment === 'PERFECT' ? 'PERFECT!' :
            judgment === 'GREAT' ? 'GREAT!' :
            judgment === 'GOOD' ? 'GOOD' : 'MISS',
            color,
            judgment === 'PERFECT' ? 1.2 : 1.0
        );
    }

    /**
     * Main update loop
     * @param {number} dt - Delta time in seconds
     * @param {number} now - Current performance.now() timestamp
     */
    update(dt, now) {
        // Update animations
        this.state.comboAnim = Math.max(0, this.state.comboAnim - dt * 5);

        // Animate display score toward actual score
        const scoreDiff = this.state.score - this.state.displayScore;
        if (Math.abs(scoreDiff) > 1) {
            this.state.displayScore += scoreDiff * dt * 10;
        } else {
            this.state.displayScore = this.state.score;
        }

        // Phase handling
        if (this.state.phase === 'countIn') {
            this._updateCountIn(now);
        } else if (this.state.phase === 'playing') {
            this._updatePlaying(dt, now);
        }

        // Update particles
        this.particles.update(dt);

        // Update renderer
        this.renderer.update(dt);
    }

    /**
     * Count-in phase
     */
    _updateCountIn(now) {
        const elapsed = now - this._countInStartTime;
        const beatIndex = Math.floor(elapsed / this._countInBeatDuration);
        const beatProgress = (elapsed % this._countInBeatDuration) / this._countInBeatDuration;

        if (beatIndex !== this.state.countInBeat && beatIndex < this._countInBeats) {
            this.state.countInBeat = beatIndex;
            this.audio.playClick(beatIndex === 0);
            this.renderer.triggerBeatPulse();
        }
        this.state.countInProgress = beatProgress;

        // Count-in finished
        if (beatIndex >= this._countInBeats) {
            this.state.phase = 'playing';
            this.state.audioStartTime = now;
            this.state.currentTime = 0;

            // Schedule backing track
            const audioTime = this.audio.ctx.currentTime;
            this.audio.scheduleBacking(this.state.chart, audioTime);
        }
    }

    /**
     * Playing phase update
     */
    _updatePlaying(dt, now) {
        // Update current time
        this.state.currentTime = now - this.state.audioStartTime;

        // Check for auto-miss (notes that passed the hit zone)
        for (const note of this.state.notes) {
            if (note.hit || note.missed) continue;

            const timePast = this.state.currentTime - note.time;
            if (timePast > this.TIMING.MISS) {
                note.missed = true;
                note.judgment = 'MISS';
                this.state.miss++;
                this.state.combo = 0;
                this.state.soul = Math.max(0, this.state.soul + this.SOUL.MISS);

                // Miss visual
                this.particles.emitMiss(this.renderer.HIT_ZONE_X, this.renderer.LANE_Y);
                this.particles.emitJudgmentText(
                    this.renderer.HIT_ZONE_X,
                    this.renderer.LANE_Y + 55,
                    'MISS',
                    '#FF4444'
                );
                this.audio.playJudgment('miss');
            }
        }

        // Metronome clicks on beat (subtle)
        const msPerBeat = 60000 / this.state.chart.bpm;
        const currentBeat = Math.floor(this.state.currentTime / msPerBeat);
        if (currentBeat !== this._lastBeat && this.state.currentTime > 0) {
            this._lastBeat = currentBeat;
            this.renderer.triggerBeatPulse();
        }

        // Check if song is finished
        const allProcessed = this.state.notes.every(n => n.hit || n.missed);
        const pastEnd = this.state.currentTime > this.state.chart.duration + 2000;
        if (allProcessed || pastEnd) {
            this.state.phase = 'finished';
        }
    }

    /**
     * Render the current game state
     */
    render(now) {
        if (this.state.phase === 'countIn') {
            this.renderer.renderGame(this.state, this.particles);
            this.renderer.renderCountIn(
                this._countInBeats - this.state.countInBeat,
                this.state.countInProgress
            );
        } else if (this.state.phase === 'playing') {
            this.renderer.renderGame(this.state, this.particles);
        }
    }

    /**
     * Get final results for the result screen
     */
    getResults() {
        const total = this.state.totalNotes;
        const hitCount = this.state.perfect + this.state.great + this.state.good;
        const accuracy = total > 0 ? hitCount / total : 0;

        // Calculate grade
        let grade;
        if (this.state.miss === 0 && this.state.perfect === total) {
            grade = 'S'; // All perfect
        } else if (accuracy >= 0.95 && this.state.soul >= 0.7) {
            grade = 'S';
        } else if (accuracy >= 0.85 && this.state.soul >= 0.7) {
            grade = 'A';
        } else if (accuracy >= 0.70 && this.state.soul >= 0.5) {
            grade = 'B';
        } else if (accuracy >= 0.50) {
            grade = 'C';
        } else if (this.state.soul >= 0.3) {
            grade = 'D';
        } else {
            grade = 'F';
        }

        return {
            title: this.state.chart.title,
            score: Math.floor(this.state.score),
            grade,
            perfect: this.state.perfect,
            great: this.state.great,
            good: this.state.good,
            miss: this.state.miss,
            maxCombo: this.state.maxCombo,
            totalNotes: total,
            accuracy,
            soul: this.state.soul
        };
    }

    /**
     * Check if game is finished
     */
    isFinished() {
        return this.state.phase === 'finished';
    }

    /**
     * Cleanup
     */
    destroy() {
        this.input.clearCallbacks();
    }
}
