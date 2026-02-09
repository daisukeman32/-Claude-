/**
 * Renderer - Canvas rendering system for the rhythm game
 * Handles the note highway, hit zone, notes, UI overlays, and effects
 *
 * Layout (left to right):
 *   [Hit Zone] ---- [Note Highway] ---- [Note Spawn]
 *
 * Visual style: Arcade-quality with gradients, glow effects, and smooth animations
 */
class Renderer {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.width = canvas.width;
        this.height = canvas.height;

        // Layout constants
        this.HIT_ZONE_X = 180;       // X position of hit zone center
        this.LANE_Y = this.height / 2; // Y center of the lane
        this.LANE_HEIGHT = 100;       // Height of the note lane
        this.NOTE_RADIUS = 28;        // Base note radius
        this.BIG_NOTE_RADIUS = 38;    // Big note radius

        // Scroll speed: pixels per millisecond
        this.SCROLL_SPEED = 0.5;

        // Colors
        this.SNARE_COLOR = '#FF3344';       // Red for snare (ドン)
        this.SNARE_COLOR_INNER = '#FF6677';
        this.HIHAT_COLOR = '#3399FF';       // Blue for hi-hat (カッ)
        this.HIHAT_COLOR_INNER = '#66BBFF';
        this.LANE_BG = 'rgba(20, 20, 40, 0.85)';
        this.LANE_BORDER = 'rgba(100, 100, 255, 0.3)';

        // Animation state
        this.hitZonePulse = 0;
        this.drumHitFlash = { snare: 0, hihat: 0 };
        this.screenShake = { x: 0, y: 0, intensity: 0 };
        this.bgScroll = 0;
        this.beatPulse = 0;

        // Precompute gradients
        this._createGradients();
    }

    _createGradients() {
        // Background gradient
        this.bgGradient = this.ctx.createLinearGradient(0, 0, 0, this.height);
        this.bgGradient.addColorStop(0, '#0a0a1a');
        this.bgGradient.addColorStop(0.5, '#111133');
        this.bgGradient.addColorStop(1, '#0a0a1a');

        // Lane gradient
        this.laneGradient = this.ctx.createLinearGradient(
            0, this.LANE_Y - this.LANE_HEIGHT / 2,
            0, this.LANE_Y + this.LANE_HEIGHT / 2
        );
        this.laneGradient.addColorStop(0, 'rgba(30, 30, 80, 0.9)');
        this.laneGradient.addColorStop(0.5, 'rgba(40, 40, 100, 0.95)');
        this.laneGradient.addColorStop(1, 'rgba(30, 30, 80, 0.9)');
    }

    /**
     * Trigger hit zone animation
     */
    triggerHitFlash(type) {
        this.drumHitFlash[type] = 1.0;
    }

    /**
     * Trigger screen shake
     */
    triggerShake(intensity = 5) {
        this.screenShake.intensity = intensity;
    }

    /**
     * Trigger beat pulse (for metronome visualization)
     */
    triggerBeatPulse() {
        this.beatPulse = 1.0;
    }

    /**
     * Update animation states
     */
    update(dt) {
        this.hitZonePulse += dt * 3;
        this.bgScroll += dt * 20;

        // Decay flash effects
        this.drumHitFlash.snare = Math.max(0, this.drumHitFlash.snare - dt * 5);
        this.drumHitFlash.hihat = Math.max(0, this.drumHitFlash.hihat - dt * 5);
        this.beatPulse = Math.max(0, this.beatPulse - dt * 4);

        // Decay screen shake
        if (this.screenShake.intensity > 0) {
            this.screenShake.x = (Math.random() - 0.5) * this.screenShake.intensity * 2;
            this.screenShake.y = (Math.random() - 0.5) * this.screenShake.intensity * 2;
            this.screenShake.intensity *= 0.9;
            if (this.screenShake.intensity < 0.1) {
                this.screenShake.intensity = 0;
                this.screenShake.x = 0;
                this.screenShake.y = 0;
            }
        }
    }

    /**
     * Render the complete game frame
     */
    renderGame(state, particles) {
        const ctx = this.ctx;
        ctx.save();

        // Apply screen shake
        ctx.translate(this.screenShake.x, this.screenShake.y);

        // Background
        this._renderBackground(ctx);

        // Note lane
        this._renderLane(ctx);

        // Beat lines (measure markers)
        this._renderBeatLines(ctx, state);

        // Notes
        this._renderNotes(ctx, state);

        // Hit zone (on top of notes)
        this._renderHitZone(ctx);

        // Drum display
        this._renderDrumDisplay(ctx);

        // Particles
        if (particles) {
            particles.render(ctx);
        }

        // UI overlays
        this._renderScore(ctx, state);
        this._renderCombo(ctx, state);
        this._renderSoulGauge(ctx, state);
        this._renderSongInfo(ctx, state);
        this._renderProgress(ctx, state);

        ctx.restore();
    }

    // === BACKGROUND ===
    _renderBackground(ctx) {
        ctx.fillStyle = this.bgGradient;
        ctx.fillRect(0, 0, this.width, this.height);

        // Animated background pattern (subtle grid)
        ctx.strokeStyle = 'rgba(60, 60, 120, 0.15)';
        ctx.lineWidth = 1;
        const gridSize = 40;
        const offsetX = this.bgScroll % gridSize;
        for (let x = -gridSize + offsetX; x < this.width + gridSize; x += gridSize) {
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, this.height);
            ctx.stroke();
        }
        for (let y = 0; y < this.height; y += gridSize) {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(this.width, y);
            ctx.stroke();
        }

        // Beat pulse overlay
        if (this.beatPulse > 0) {
            ctx.fillStyle = `rgba(100, 100, 255, ${this.beatPulse * 0.05})`;
            ctx.fillRect(0, 0, this.width, this.height);
        }
    }

    // === NOTE LANE ===
    _renderLane(ctx) {
        const y = this.LANE_Y - this.LANE_HEIGHT / 2;

        // Lane background
        ctx.fillStyle = this.laneGradient;
        ctx.fillRect(0, y, this.width, this.LANE_HEIGHT);

        // Lane borders (glowing)
        const glowIntensity = 0.3 + Math.sin(this.hitZonePulse) * 0.1;
        ctx.strokeStyle = `rgba(100, 150, 255, ${glowIntensity})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(this.width, y);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, y + this.LANE_HEIGHT);
        ctx.lineTo(this.width, y + this.LANE_HEIGHT);
        ctx.stroke();

        // Glow lines
        ctx.shadowBlur = 10;
        ctx.shadowColor = 'rgba(100, 150, 255, 0.5)';
        ctx.strokeStyle = `rgba(100, 150, 255, ${glowIntensity * 0.6})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(this.width, y);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, y + this.LANE_HEIGHT);
        ctx.lineTo(this.width, y + this.LANE_HEIGHT);
        ctx.stroke();
        ctx.shadowBlur = 0;
    }

    // === BEAT LINES ===
    _renderBeatLines(ctx, state) {
        if (!state.chart) return;
        const bpm = state.chart.bpm;
        const msPerBeat = 60000 / bpm;
        const currentTime = state.currentTime;

        // Draw beat lines visible in the lane
        const laneTop = this.LANE_Y - this.LANE_HEIGHT / 2;
        ctx.save();
        ctx.beginPath();
        ctx.rect(this.HIT_ZONE_X, laneTop, this.width - this.HIT_ZONE_X, this.LANE_HEIGHT);
        ctx.clip();

        // Calculate visible time range
        const visibleDuration = (this.width - this.HIT_ZONE_X) / this.SCROLL_SPEED;
        const startBeat = Math.floor(currentTime / msPerBeat);
        const endBeat = Math.ceil((currentTime + visibleDuration) / msPerBeat);

        for (let beat = startBeat; beat <= endBeat; beat++) {
            const beatTime = beat * msPerBeat;
            const timeDiff = beatTime - currentTime;
            const x = this.HIT_ZONE_X + timeDiff * this.SCROLL_SPEED;

            if (x < this.HIT_ZONE_X || x > this.width) continue;

            const isMeasure = beat % 4 === 0;
            ctx.strokeStyle = isMeasure
                ? 'rgba(200, 200, 255, 0.25)'
                : 'rgba(150, 150, 200, 0.1)';
            ctx.lineWidth = isMeasure ? 2 : 1;
            ctx.beginPath();
            ctx.moveTo(x, laneTop);
            ctx.lineTo(x, laneTop + this.LANE_HEIGHT);
            ctx.stroke();
        }
        ctx.restore();
    }

    // === HIT ZONE ===
    _renderHitZone(ctx) {
        const x = this.HIT_ZONE_X;
        const y = this.LANE_Y;

        // Vertical hit line
        const laneTop = y - this.LANE_HEIGHT / 2;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x, laneTop - 10);
        ctx.lineTo(x, laneTop + this.LANE_HEIGHT + 10);
        ctx.stroke();

        // Hit zone circle (outer glow)
        const pulseSize = Math.sin(this.hitZonePulse) * 3;
        const baseRadius = 42 + pulseSize;

        // Glow
        ctx.shadowBlur = 20;
        ctx.shadowColor = 'rgba(255, 255, 255, 0.4)';

        // Outer ring
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(x, y, baseRadius, 0, Math.PI * 2);
        ctx.stroke();

        // Inner circle
        const innerGrad = ctx.createRadialGradient(x, y, 0, x, y, baseRadius - 5);
        innerGrad.addColorStop(0, 'rgba(60, 60, 100, 0.8)');
        innerGrad.addColorStop(1, 'rgba(30, 30, 60, 0.9)');
        ctx.fillStyle = innerGrad;
        ctx.beginPath();
        ctx.arc(x, y, baseRadius - 5, 0, Math.PI * 2);
        ctx.fill();

        ctx.shadowBlur = 0;

        // Flash on hit
        const snareFlash = this.drumHitFlash.snare;
        const hihatFlash = this.drumHitFlash.hihat;
        if (snareFlash > 0 || hihatFlash > 0) {
            const flashColor = snareFlash > hihatFlash
                ? `rgba(255, 51, 68, ${snareFlash * 0.6})`
                : `rgba(51, 153, 255, ${hihatFlash * 0.6})`;
            ctx.fillStyle = flashColor;
            ctx.beginPath();
            ctx.arc(x, y, baseRadius - 5, 0, Math.PI * 2);
            ctx.fill();
        }

        // "叩" text in center
        ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
        ctx.font = 'bold 22px "Hiragino Kaku Gothic Pro", "Yu Gothic", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('叩', x, y);
    }

    // === DRUM DISPLAY ===
    _renderDrumDisplay(ctx) {
        const drumX = 70;
        const drumY = this.LANE_Y;
        const drumR = 38;

        // Snare drum (left)
        const snareActive = this.drumHitFlash.snare > 0;
        const snareScale = snareActive ? 1.0 + this.drumHitFlash.snare * 0.15 : 1.0;

        ctx.save();
        ctx.translate(drumX, drumY - 5);
        ctx.scale(snareScale, snareScale);

        // Drum body
        const snareGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, drumR);
        snareGrad.addColorStop(0, snareActive ? '#FF6677' : '#CC2233');
        snareGrad.addColorStop(1, snareActive ? '#CC2233' : '#881122');
        ctx.fillStyle = snareGrad;
        ctx.beginPath();
        ctx.arc(0, 0, drumR, 0, Math.PI * 2);
        ctx.fill();

        // Drum rim
        ctx.strokeStyle = snareActive ? '#FFAAAA' : '#FF6666';
        ctx.lineWidth = 3;
        ctx.stroke();

        // Inner circle
        ctx.strokeStyle = 'rgba(255,255,255,0.3)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(0, 0, drumR * 0.6, 0, Math.PI * 2);
        ctx.stroke();

        // Label
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 14px "Hiragino Kaku Gothic Pro", "Yu Gothic", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('ドン', 0, -2);
        ctx.font = '10px monospace';
        ctx.fillStyle = 'rgba(255,255,255,0.6)';
        ctx.fillText('D / F', 0, 14);

        ctx.restore();

        // Hi-hat (below, smaller)
        const hihatActive = this.drumHitFlash.hihat > 0;
        const hihatR = 30;
        const hihatYOff = drumR + hihatR + 20;

        ctx.save();
        ctx.translate(drumX, drumY + hihatYOff - 35);
        const hihatScale = hihatActive ? 1.0 + this.drumHitFlash.hihat * 0.12 : 1.0;
        ctx.scale(hihatScale, hihatScale);

        const hihatGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, hihatR);
        hihatGrad.addColorStop(0, hihatActive ? '#66BBFF' : '#2266CC');
        hihatGrad.addColorStop(1, hihatActive ? '#2266CC' : '#113388');
        ctx.fillStyle = hihatGrad;
        ctx.beginPath();
        ctx.arc(0, 0, hihatR, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = hihatActive ? '#AADDFF' : '#6699FF';
        ctx.lineWidth = 3;
        ctx.stroke();

        ctx.strokeStyle = 'rgba(255,255,255,0.3)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(0, 0, hihatR * 0.6, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 13px "Hiragino Kaku Gothic Pro", "Yu Gothic", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('カッ', 0, -2);
        ctx.font = '10px monospace';
        ctx.fillStyle = 'rgba(255,255,255,0.6)';
        ctx.fillText('J / K', 0, 13);

        ctx.restore();
    }

    // === NOTES ===
    _renderNotes(ctx, state) {
        if (!state.notes) return;

        const laneTop = this.LANE_Y - this.LANE_HEIGHT / 2;
        ctx.save();
        // Clip to lane area (right of hit zone)
        ctx.beginPath();
        ctx.rect(this.HIT_ZONE_X - 50, laneTop - 10, this.width - this.HIT_ZONE_X + 60, this.LANE_HEIGHT + 20);
        ctx.clip();

        for (const note of state.notes) {
            if (note.hit || note.missed) continue;

            const timeDiff = note.time - state.currentTime;
            const x = this.HIT_ZONE_X + timeDiff * this.SCROLL_SPEED;

            // Only render visible notes
            if (x < this.HIT_ZONE_X - 60 || x > this.width + 60) continue;

            const y = this.LANE_Y;
            const isSnare = note.type === 'snare';
            const radius = note.big ? this.BIG_NOTE_RADIUS : this.NOTE_RADIUS;
            const color = isSnare ? this.SNARE_COLOR : this.HIHAT_COLOR;
            const innerColor = isSnare ? this.SNARE_COLOR_INNER : this.HIHAT_COLOR_INNER;

            // Note shadow
            ctx.shadowBlur = 12;
            ctx.shadowColor = color;

            // Note body
            const noteGrad = ctx.createRadialGradient(x - 3, y - 3, 0, x, y, radius);
            noteGrad.addColorStop(0, innerColor);
            noteGrad.addColorStop(0.7, color);
            noteGrad.addColorStop(1, isSnare ? '#AA1122' : '#1155AA');
            ctx.fillStyle = noteGrad;
            ctx.beginPath();
            ctx.arc(x, y, radius, 0, Math.PI * 2);
            ctx.fill();

            // Note border
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
            ctx.lineWidth = 2.5;
            ctx.stroke();

            ctx.shadowBlur = 0;

            // Inner symbol
            ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
            ctx.font = `bold ${note.big ? 18 : 14}px "Hiragino Kaku Gothic Pro", "Yu Gothic", sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(isSnare ? 'ド' : 'カ', x, y);

            // Highlight ring for notes close to hit zone
            if (Math.abs(timeDiff) < 200) {
                const proximity = 1 - Math.abs(timeDiff) / 200;
                ctx.strokeStyle = `rgba(255, 255, 255, ${proximity * 0.4})`;
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(x, y, radius + 5 + proximity * 3, 0, Math.PI * 2);
                ctx.stroke();
            }
        }

        ctx.restore();
    }

    // === SCORE DISPLAY ===
    _renderScore(ctx, state) {
        // Score background panel
        const panelX = this.width - 280;
        const panelY = 15;
        const panelW = 265;
        const panelH = 55;

        ctx.fillStyle = 'rgba(0, 0, 20, 0.7)';
        this._roundRect(ctx, panelX, panelY, panelW, panelH, 8);
        ctx.fill();
        ctx.strokeStyle = 'rgba(100, 150, 255, 0.4)';
        ctx.lineWidth = 1;
        this._roundRect(ctx, panelX, panelY, panelW, panelH, 8);
        ctx.stroke();

        // Score label
        ctx.fillStyle = 'rgba(200, 200, 255, 0.7)';
        ctx.font = '12px "Hiragino Kaku Gothic Pro", "Yu Gothic", sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText('SCORE', panelX + 12, panelY + 8);

        // Score value
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 28px "Courier New", monospace';
        ctx.textAlign = 'right';
        ctx.fillText(String(state.displayScore || 0).padStart(8, '0'), panelX + panelW - 12, panelY + 18);
    }

    // === COMBO DISPLAY ===
    _renderCombo(ctx, state) {
        if (state.combo <= 0) return;

        const x = this.HIT_ZONE_X;
        const y = this.LANE_Y - this.LANE_HEIGHT / 2 - 50;

        // Combo scale animation
        const comboScale = 1.0 + (state.comboAnim || 0) * 0.3;

        ctx.save();
        ctx.translate(x, y);
        ctx.scale(comboScale, comboScale);

        // Combo number
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 4;
        const fontSize = state.combo >= 100 ? 36 : state.combo >= 50 ? 40 : 44;
        ctx.font = `bold ${fontSize}px "Impact", "Arial Black", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.strokeText(state.combo, 0, 0);
        ctx.fillText(state.combo, 0, 0);

        // "COMBO" label
        ctx.font = 'bold 12px "Hiragino Kaku Gothic Pro", "Yu Gothic", sans-serif';
        ctx.fillStyle = '#FFD700';
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 2;
        ctx.strokeText('COMBO', 0, 22);
        ctx.fillText('COMBO', 0, 22);

        ctx.restore();

        // Fire effect for high combos
        if (state.combo >= 10) {
            const fireIntensity = Math.min(1, state.combo / 50);
            const fireGrad = ctx.createRadialGradient(x, y + 30, 0, x, y + 30, 40);
            fireGrad.addColorStop(0, `rgba(255, 100, 0, ${fireIntensity * 0.15})`);
            fireGrad.addColorStop(1, 'rgba(255, 100, 0, 0)');
            ctx.fillStyle = fireGrad;
            ctx.fillRect(x - 50, y - 10, 100, 80);
        }
    }

    // === SOUL GAUGE ===
    _renderSoulGauge(ctx, state) {
        const gaugeX = 15;
        const gaugeY = 15;
        const gaugeW = 300;
        const gaugeH = 24;
        const soulPercent = state.soul || 0;

        // Background
        ctx.fillStyle = 'rgba(0, 0, 20, 0.7)';
        this._roundRect(ctx, gaugeX, gaugeY, gaugeW, gaugeH, 6);
        ctx.fill();
        ctx.strokeStyle = 'rgba(100, 150, 255, 0.4)';
        ctx.lineWidth = 1;
        this._roundRect(ctx, gaugeX, gaugeY, gaugeW, gaugeH, 6);
        ctx.stroke();

        // Fill
        const fillW = (gaugeW - 4) * Math.min(1, soulPercent);
        if (fillW > 0) {
            const fillGrad = ctx.createLinearGradient(gaugeX + 2, 0, gaugeX + 2 + fillW, 0);
            if (soulPercent >= 0.75) {
                fillGrad.addColorStop(0, '#FF4400');
                fillGrad.addColorStop(0.5, '#FF8800');
                fillGrad.addColorStop(1, '#FFCC00');
            } else if (soulPercent >= 0.5) {
                fillGrad.addColorStop(0, '#FF6600');
                fillGrad.addColorStop(1, '#FFAA00');
            } else {
                fillGrad.addColorStop(0, '#4444FF');
                fillGrad.addColorStop(1, '#6688FF');
            }
            ctx.fillStyle = fillGrad;
            this._roundRect(ctx, gaugeX + 2, gaugeY + 2, fillW, gaugeH - 4, 4);
            ctx.fill();
        }

        // Pass line marker
        const passX = gaugeX + 2 + (gaugeW - 4) * 0.7;
        ctx.strokeStyle = soulPercent >= 0.7 ? '#FFDD00' : 'rgba(255, 255, 255, 0.5)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(passX, gaugeY);
        ctx.lineTo(passX, gaugeY + gaugeH);
        ctx.stroke();

        // Label
        ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
        ctx.font = 'bold 11px "Hiragino Kaku Gothic Pro", "Yu Gothic", sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText('魂', gaugeX + 6, gaugeY + gaugeH / 2);

        // Percentage
        ctx.textAlign = 'right';
        ctx.fillText(`${Math.floor(soulPercent * 100)}%`, gaugeX + gaugeW - 6, gaugeY + gaugeH / 2);
    }

    // === SONG INFO ===
    _renderSongInfo(ctx, state) {
        if (!state.chart) return;

        // Song title (bottom left)
        ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
        ctx.font = '14px "Hiragino Kaku Gothic Pro", "Yu Gothic", sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'bottom';
        ctx.fillText(`♪ ${state.chart.title}`, 15, this.height - 35);

        // BPM
        ctx.fillStyle = 'rgba(200, 200, 255, 0.5)';
        ctx.font = '12px monospace';
        ctx.fillText(`BPM ${state.chart.bpm}`, 15, this.height - 18);

        // Difficulty
        ctx.fillStyle = state.chart.color || '#FFFFFF';
        ctx.font = 'bold 12px "Hiragino Kaku Gothic Pro", "Yu Gothic", sans-serif';
        ctx.fillText(`★${state.chart.starRating} ${state.chart.difficultyName}`, 150, this.height - 18);
    }

    // === PROGRESS BAR ===
    _renderProgress(ctx, state) {
        if (!state.chart) return;

        const barX = this.width / 2 - 200;
        const barY = this.height - 18;
        const barW = 400;
        const barH = 6;
        const progress = Math.min(1, state.currentTime / state.chart.duration);

        // Background
        ctx.fillStyle = 'rgba(50, 50, 80, 0.5)';
        this._roundRect(ctx, barX, barY, barW, barH, 3);
        ctx.fill();

        // Fill
        ctx.fillStyle = 'rgba(100, 150, 255, 0.7)';
        if (progress > 0) {
            this._roundRect(ctx, barX, barY, barW * progress, barH, 3);
            ctx.fill();
        }

        // Current position marker
        const markerX = barX + barW * progress;
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(markerX, barY + barH / 2, 4, 0, Math.PI * 2);
        ctx.fill();
    }

    // === TITLE SCREEN ===
    renderTitleScreen(time) {
        const ctx = this.ctx;
        ctx.save();

        // Background
        ctx.fillStyle = '#0a0a1a';
        ctx.fillRect(0, 0, this.width, this.height);

        // Animated background circles
        for (let i = 0; i < 5; i++) {
            const phase = time * 0.001 + i * 1.2;
            const x = this.width / 2 + Math.cos(phase) * 100;
            const y = this.height / 2 + Math.sin(phase * 0.7) * 80;
            const r = 100 + Math.sin(phase * 1.5) * 30;
            const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
            grad.addColorStop(0, `rgba(${100 + i * 30}, ${50 + i * 20}, ${200 - i * 20}, 0.08)`);
            grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, this.width, this.height);
        }

        // Title
        const titleY = this.height * 0.32;
        const bounce = Math.sin(time * 0.003) * 5;

        // Title shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
        ctx.font = 'bold 72px "Hiragino Kaku Gothic Pro", "Yu Gothic", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('リズムの達人', this.width / 2 + 3, titleY + bounce + 3);

        // Title gradient
        const titleGrad = ctx.createLinearGradient(this.width / 2 - 200, titleY - 30, this.width / 2 + 200, titleY + 30);
        titleGrad.addColorStop(0, '#FF4466');
        titleGrad.addColorStop(0.3, '#FF8844');
        titleGrad.addColorStop(0.5, '#FFDD44');
        titleGrad.addColorStop(0.7, '#44DDFF');
        titleGrad.addColorStop(1, '#4466FF');
        ctx.fillStyle = titleGrad;
        ctx.fillText('リズムの達人', this.width / 2, titleY + bounce);

        // Subtitle
        ctx.fillStyle = 'rgba(200, 200, 255, 0.7)';
        ctx.font = '20px "Hiragino Kaku Gothic Pro", "Yu Gothic", sans-serif';
        ctx.fillText('- RHYTHM MASTER -', this.width / 2, titleY + bounce + 50);

        // Drum icons
        const drumY = titleY + 130;
        // Snare
        ctx.fillStyle = '#FF3344';
        ctx.beginPath();
        ctx.arc(this.width / 2 - 60, drumY, 30, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#FF8899';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#FFF';
        ctx.font = 'bold 16px "Hiragino Kaku Gothic Pro", "Yu Gothic", sans-serif';
        ctx.fillText('ドン', this.width / 2 - 60, drumY);

        // Hi-hat
        ctx.fillStyle = '#3399FF';
        ctx.beginPath();
        ctx.arc(this.width / 2 + 60, drumY, 30, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#88CCFF';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#FFF';
        ctx.fillText('カッ', this.width / 2 + 60, drumY);

        // Instructions
        const blink = Math.sin(time * 0.005) > 0;
        if (blink) {
            ctx.fillStyle = '#FFFFFF';
            ctx.font = '22px "Hiragino Kaku Gothic Pro", "Yu Gothic", sans-serif';
            ctx.fillText('Press ENTER to Start', this.width / 2, this.height * 0.78);
        }

        // Key guide
        ctx.fillStyle = 'rgba(200, 200, 255, 0.4)';
        ctx.font = '14px "Hiragino Kaku Gothic Pro", "Yu Gothic", sans-serif';
        ctx.fillText('スネア: D / F キー    ハイハット: J / K キー', this.width / 2, this.height * 0.88);

        ctx.restore();
    }

    // === SONG SELECT SCREEN ===
    renderSongSelect(charts, selectedIndex, time) {
        const ctx = this.ctx;
        ctx.save();

        // Background
        ctx.fillStyle = '#0a0a1a';
        ctx.fillRect(0, 0, this.width, this.height);

        // Header
        ctx.fillStyle = 'rgba(0, 0, 40, 0.8)';
        ctx.fillRect(0, 0, this.width, 70);
        ctx.strokeStyle = 'rgba(100, 150, 255, 0.3)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, 70);
        ctx.lineTo(this.width, 70);
        ctx.stroke();

        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 28px "Hiragino Kaku Gothic Pro", "Yu Gothic", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('♪ 曲を選んでください', this.width / 2, 35);

        // Song cards
        const cardW = 600;
        const cardH = 70;
        const startY = 100;
        const gap = 10;

        for (let i = 0; i < charts.length; i++) {
            const chart = charts[i];
            const isSelected = i === selectedIndex;
            const cardX = (this.width - cardW) / 2;
            const cardY = startY + i * (cardH + gap);

            // Selection animation
            const selOffset = isSelected ? Math.sin(time * 0.005) * 3 : 0;

            // Card background
            ctx.fillStyle = isSelected
                ? 'rgba(40, 40, 100, 0.9)'
                : 'rgba(20, 20, 50, 0.7)';
            this._roundRect(ctx, cardX + selOffset, cardY, cardW, cardH, 8);
            ctx.fill();

            // Card border
            ctx.strokeStyle = isSelected
                ? chart.color || '#FFD700'
                : 'rgba(80, 80, 120, 0.5)';
            ctx.lineWidth = isSelected ? 2 : 1;
            this._roundRect(ctx, cardX + selOffset, cardY, cardW, cardH, 8);
            ctx.stroke();

            // Difficulty color bar
            ctx.fillStyle = chart.color || '#888';
            ctx.fillRect(cardX + selOffset, cardY, 6, cardH);

            // Title
            ctx.fillStyle = isSelected ? '#FFFFFF' : 'rgba(200, 200, 200, 0.8)';
            ctx.font = `bold ${isSelected ? 22 : 18}px "Hiragino Kaku Gothic Pro", "Yu Gothic", sans-serif`;
            ctx.textAlign = 'left';
            ctx.textBaseline = 'middle';
            ctx.fillText(chart.title, cardX + 25 + selOffset, cardY + 25);

            // Artist
            ctx.fillStyle = 'rgba(150, 150, 200, 0.6)';
            ctx.font = '12px "Hiragino Kaku Gothic Pro", "Yu Gothic", sans-serif';
            ctx.fillText(chart.artist, cardX + 25 + selOffset, cardY + 48);

            // BPM
            ctx.fillStyle = 'rgba(150, 200, 255, 0.6)';
            ctx.font = '12px monospace';
            ctx.textAlign = 'center';
            ctx.fillText(`BPM ${chart.bpm}`, cardX + cardW - 180 + selOffset, cardY + 25);

            // Stars
            ctx.fillStyle = chart.color || '#FFD700';
            ctx.font = '16px sans-serif';
            let starStr = '';
            for (let s = 0; s < 10; s++) {
                starStr += s < chart.starRating ? '★' : '☆';
            }
            ctx.textAlign = 'right';
            ctx.fillText(starStr, cardX + cardW - 15 + selOffset, cardY + 25);

            // Difficulty name
            ctx.fillStyle = chart.color || '#FFF';
            ctx.font = 'bold 14px "Hiragino Kaku Gothic Pro", "Yu Gothic", sans-serif';
            ctx.textAlign = 'right';
            ctx.fillText(chart.difficultyName, cardX + cardW - 15 + selOffset, cardY + 50);

            // Selection arrow
            if (isSelected) {
                ctx.fillStyle = '#FFD700';
                ctx.font = 'bold 24px sans-serif';
                ctx.textAlign = 'right';
                ctx.fillText('▶', cardX - 5 + selOffset, cardY + cardH / 2);
            }
        }

        // Instructions
        ctx.fillStyle = 'rgba(200, 200, 255, 0.5)';
        ctx.font = '14px "Hiragino Kaku Gothic Pro", "Yu Gothic", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('↑↓: 選択   Enter: 決定   ESC: 戻る', this.width / 2, this.height - 30);

        ctx.restore();
    }

    // === RESULT SCREEN ===
    renderResultScreen(result, time) {
        const ctx = this.ctx;
        ctx.save();

        ctx.fillStyle = '#0a0a1a';
        ctx.fillRect(0, 0, this.width, this.height);

        // Grade display
        const gradeY = 140;
        const gradeScale = 1.0 + Math.sin(time * 0.003) * 0.05;

        ctx.save();
        ctx.translate(this.width / 2, gradeY);
        ctx.scale(gradeScale, gradeScale);

        const gradeColors = {
            'S': '#FFD700', 'A': '#FF4444', 'B': '#4488FF',
            'C': '#44CC44', 'D': '#888888', 'F': '#444444'
        };
        ctx.fillStyle = gradeColors[result.grade] || '#FFFFFF';
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 5;
        ctx.font = 'bold 100px "Impact", "Arial Black", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.strokeText(result.grade, 0, 0);
        ctx.fillText(result.grade, 0, 0);
        ctx.restore();

        // Pass/Fail
        const passed = result.soul >= 0.7;
        ctx.fillStyle = passed ? '#FF8800' : '#4444AA';
        ctx.font = 'bold 30px "Hiragino Kaku Gothic Pro", "Yu Gothic", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(passed ? 'クリア！' : 'クリア失敗...', this.width / 2, gradeY + 70);

        // Song title
        ctx.fillStyle = 'rgba(200, 200, 255, 0.7)';
        ctx.font = '18px "Hiragino Kaku Gothic Pro", "Yu Gothic", sans-serif';
        ctx.fillText(`♪ ${result.title}`, this.width / 2, 40);

        // Score
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 36px "Courier New", monospace';
        ctx.fillText(String(result.score).padStart(8, '0'), this.width / 2, gradeY + 120);

        // Stats panel
        const statsX = this.width / 2 - 150;
        const statsY = gradeY + 160;
        const lineH = 36;

        const stats = [
            { label: 'Perfect', value: result.perfect, color: '#FFD700' },
            { label: 'Great', value: result.great, color: '#FF8800' },
            { label: 'Good', value: result.good, color: '#44CC44' },
            { label: 'Miss', value: result.miss, color: '#FF4444' },
            { label: 'Max Combo', value: result.maxCombo, color: '#44DDFF' }
        ];

        stats.forEach((stat, i) => {
            const y = statsY + i * lineH;
            ctx.fillStyle = stat.color;
            ctx.font = 'bold 18px "Hiragino Kaku Gothic Pro", "Yu Gothic", sans-serif';
            ctx.textAlign = 'left';
            ctx.fillText(stat.label, statsX, y);
            ctx.textAlign = 'right';
            ctx.fillText(stat.value, statsX + 300, y);
        });

        // Full combo badge
        if (result.miss === 0 && result.totalNotes > 0) {
            ctx.save();
            ctx.translate(this.width / 2, statsY + stats.length * lineH + 30);
            const badgeScale = 1 + Math.sin(time * 0.005) * 0.08;
            ctx.scale(badgeScale, badgeScale);
            ctx.fillStyle = '#FFD700';
            ctx.strokeStyle = '#FF8800';
            ctx.lineWidth = 3;
            ctx.font = 'bold 28px "Hiragino Kaku Gothic Pro", "Yu Gothic", sans-serif';
            ctx.textAlign = 'center';
            ctx.strokeText('★ FULL COMBO ★', 0, 0);
            ctx.fillText('★ FULL COMBO ★', 0, 0);
            ctx.restore();
        }

        // Instructions
        const blink = Math.sin(time * 0.004) > 0;
        if (blink) {
            ctx.fillStyle = 'rgba(200, 200, 255, 0.6)';
            ctx.font = '16px "Hiragino Kaku Gothic Pro", "Yu Gothic", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('Enter: もう一度   ESC: 曲選択', this.width / 2, this.height - 30);
        }

        ctx.restore();
    }

    // === COUNT-IN DISPLAY ===
    renderCountIn(count, progress) {
        const ctx = this.ctx;
        const scale = 1.5 - progress * 0.5;
        const alpha = 1 - progress * 0.5;

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(this.width / 2, this.height / 2 - 20);
        ctx.scale(scale, scale);

        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 5;
        ctx.font = 'bold 80px "Impact", "Arial Black", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.strokeText(count, 0, 0);
        ctx.fillText(count, 0, 0);

        ctx.restore();
    }

    // === UTILITY ===
    _roundRect(ctx, x, y, w, h, r) {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.lineTo(x + w - r, y);
        ctx.quadraticCurveTo(x + w, y, x + w, y + r);
        ctx.lineTo(x + w, y + h - r);
        ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
        ctx.lineTo(x + r, y + h);
        ctx.quadraticCurveTo(x, y + h, x, y + h - r);
        ctx.lineTo(x, y + r);
        ctx.quadraticCurveTo(x, y, x + r, y);
        ctx.closePath();
    }

    /**
     * Clear the canvas
     */
    clear() {
        this.ctx.clearRect(0, 0, this.width, this.height);
    }

    /**
     * Resize canvas to fit container
     */
    resize(width, height) {
        this.canvas.width = width;
        this.canvas.height = height;
        this.width = width;
        this.height = height;
        this.LANE_Y = height / 2;
        this._createGradients();
    }
}
