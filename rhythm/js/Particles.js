/**
 * Particles - Visual effects system for the rhythm game
 * Handles hit bursts, combo fires, sparkles, and judgment text
 */
class ParticleSystem {
    constructor() {
        this.particles = [];
        this.texts = [];
    }

    /**
     * Create a hit burst effect at the target zone
     */
    emitHitBurst(x, y, color, count = 20, big = false) {
        const size = big ? 1.5 : 1.0;
        for (let i = 0; i < count; i++) {
            const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.3;
            const speed = (80 + Math.random() * 120) * size;
            const life = 0.4 + Math.random() * 0.3;
            this.particles.push({
                x, y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                life, maxLife: life,
                size: (3 + Math.random() * 4) * size,
                color,
                type: 'circle',
                gravity: 150,
                friction: 0.97
            });
        }
    }

    /**
     * Create a ring burst (for Perfect hits)
     */
    emitRingBurst(x, y, color) {
        this.particles.push({
            x, y,
            vx: 0, vy: 0,
            life: 0.5, maxLife: 0.5,
            size: 20,
            maxSize: 80,
            color,
            type: 'ring',
            lineWidth: 4
        });
        // Inner sparkles
        for (let i = 0; i < 8; i++) {
            const angle = (Math.PI * 2 * i) / 8;
            this.particles.push({
                x, y,
                vx: Math.cos(angle) * 60,
                vy: Math.sin(angle) * 60,
                life: 0.3, maxLife: 0.3,
                size: 2,
                color: '#FFFFFF',
                type: 'circle',
                gravity: 0,
                friction: 0.95
            });
        }
    }

    /**
     * Create combo fire effect
     */
    emitComboFire(x, y, intensity) {
        const count = Math.min(intensity, 8);
        for (let i = 0; i < count; i++) {
            this.particles.push({
                x: x + (Math.random() - 0.5) * 30,
                y: y + Math.random() * 10,
                vx: (Math.random() - 0.5) * 40,
                vy: -60 - Math.random() * 80,
                life: 0.3 + Math.random() * 0.3,
                maxLife: 0.6,
                size: 4 + Math.random() * 6,
                color: this._fireColor(),
                type: 'circle',
                gravity: -100,
                friction: 0.98
            });
        }
    }

    /**
     * Create miss effect (dark cross)
     */
    emitMiss(x, y) {
        for (let i = 0; i < 6; i++) {
            const angle = (Math.PI * 2 * i) / 6;
            this.particles.push({
                x, y,
                vx: Math.cos(angle) * 30,
                vy: Math.sin(angle) * 30,
                life: 0.5, maxLife: 0.5,
                size: 3,
                color: '#666666',
                type: 'circle',
                gravity: 80,
                friction: 0.95
            });
        }
    }

    /**
     * Create floating judgment text
     */
    emitJudgmentText(x, y, text, color, scale = 1.0) {
        this.texts.push({
            x, y,
            text,
            color,
            life: 0.8,
            maxLife: 0.8,
            scale,
            vy: -40,
            opacity: 1
        });
    }

    /**
     * Create score popup text
     */
    emitScoreText(x, y, score) {
        this.texts.push({
            x: x + 60,
            y: y - 20,
            text: `+${score}`,
            color: '#FFD700',
            life: 0.6,
            maxLife: 0.6,
            scale: 0.6,
            vy: -30,
            opacity: 1
        });
    }

    /**
     * Create lane flash effect
     */
    emitLaneFlash(x, y, width, height, color) {
        this.particles.push({
            x, y, width, height,
            vx: 0, vy: 0,
            life: 0.15, maxLife: 0.15,
            color,
            type: 'rect',
            gravity: 0,
            friction: 1
        });
    }

    /**
     * Create sparkle trail for notes approaching hit zone
     */
    emitNoteTrail(x, y, color) {
        this.particles.push({
            x: x + (Math.random() - 0.5) * 8,
            y: y + (Math.random() - 0.5) * 8,
            vx: -20 + Math.random() * 10,
            vy: (Math.random() - 0.5) * 20,
            life: 0.2, maxLife: 0.2,
            size: 1 + Math.random() * 2,
            color,
            type: 'circle',
            gravity: 0,
            friction: 0.9
        });
    }

    _fireColor() {
        const colors = ['#FF4500', '#FF6600', '#FF8800', '#FFAA00', '#FFDD00', '#FFFFFF'];
        return colors[Math.floor(Math.random() * colors.length)];
    }

    /**
     * Update all particles
     */
    update(dt) {
        // Update particles
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.life -= dt;
            if (p.life <= 0) {
                this.particles.splice(i, 1);
                continue;
            }

            if (p.type === 'ring') {
                const progress = 1 - (p.life / p.maxLife);
                p.size = p.size + (p.maxSize - p.size) * progress;
            } else {
                if (p.vx !== undefined) {
                    p.x += p.vx * dt;
                    p.vx *= (p.friction || 1);
                }
                if (p.vy !== undefined) {
                    p.y += p.vy * dt;
                    p.vy += (p.gravity || 0) * dt;
                    p.vy *= (p.friction || 1);
                }
            }
        }

        // Update texts
        for (let i = this.texts.length - 1; i >= 0; i--) {
            const t = this.texts[i];
            t.life -= dt;
            if (t.life <= 0) {
                this.texts.splice(i, 1);
                continue;
            }
            t.y += t.vy * dt;
            t.opacity = Math.min(1, t.life / (t.maxLife * 0.3));
        }
    }

    /**
     * Render all particles to canvas
     */
    render(ctx) {
        // Draw particles
        for (const p of this.particles) {
            const alpha = Math.min(1, p.life / (p.maxLife * 0.3));
            ctx.globalAlpha = alpha;

            if (p.type === 'ring') {
                ctx.strokeStyle = p.color;
                ctx.lineWidth = (p.lineWidth || 2) * (p.life / p.maxLife);
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
                ctx.stroke();
            } else if (p.type === 'rect') {
                ctx.fillStyle = p.color;
                ctx.fillRect(p.x, p.y, p.width, p.height);
            } else {
                ctx.fillStyle = p.color;
                ctx.beginPath();
                ctx.arc(p.x, p.y, Math.max(0.5, p.size * (p.life / p.maxLife)), 0, Math.PI * 2);
                ctx.fill();
            }
        }

        // Draw texts
        for (const t of this.texts) {
            ctx.globalAlpha = t.opacity;
            ctx.fillStyle = t.color;
            ctx.strokeStyle = '#000000';
            ctx.lineWidth = 3;
            const fontSize = Math.round(28 * t.scale * (0.8 + 0.4 * (1 - t.life / t.maxLife)));
            ctx.font = `bold ${fontSize}px 'Hiragino Kaku Gothic Pro', 'Yu Gothic', sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.strokeText(t.text, t.x, t.y);
            ctx.fillText(t.text, t.x, t.y);
        }

        ctx.globalAlpha = 1;
    }

    /**
     * Clear all particles
     */
    clear() {
        this.particles = [];
        this.texts = [];
    }
}
