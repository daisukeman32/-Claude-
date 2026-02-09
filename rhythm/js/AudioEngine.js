/**
 * AudioEngine - Web Audio API based sound synthesis
 * Generates realistic snare drum and hi-hat sounds
 * Also handles background metronome and music playback
 */
class AudioEngine {
    constructor() {
        this.ctx = null;
        this.masterGain = null;
        this.musicGain = null;
        this.sfxGain = null;
        this.initialized = false;
    }

    async init() {
        if (this.initialized) return;
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();

        // Master gain
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 0.8;
        this.masterGain.connect(this.ctx.destination);

        // SFX channel
        this.sfxGain = this.ctx.createGain();
        this.sfxGain.gain.value = 1.0;
        this.sfxGain.connect(this.masterGain);

        // Music channel
        this.musicGain = this.ctx.createGain();
        this.musicGain.gain.value = 0.35;
        this.musicGain.connect(this.masterGain);

        // Pre-generate noise buffer for drum synthesis
        this.noiseBuffer = this._createNoiseBuffer(0.5);

        this.initialized = true;
    }

    /**
     * Generate white noise buffer
     */
    _createNoiseBuffer(duration) {
        const sampleRate = this.ctx.sampleRate;
        const length = sampleRate * duration;
        const buffer = this.ctx.createBuffer(1, length, sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < length; i++) {
            data[i] = Math.random() * 2 - 1;
        }
        return buffer;
    }

    /**
     * Play a realistic snare drum sound
     * Uses noise burst + sine body + snare rattle
     */
    playSnare(time = 0) {
        if (!this.initialized) return;
        const now = time || this.ctx.currentTime;

        // === Body: Sine wave at ~180Hz with pitch bend ===
        const body = this.ctx.createOscillator();
        const bodyGain = this.ctx.createGain();
        body.type = 'triangle';
        body.frequency.setValueAtTime(220, now);
        body.frequency.exponentialRampToValueAtTime(120, now + 0.07);
        bodyGain.gain.setValueAtTime(0.7, now);
        bodyGain.gain.exponentialRampToValueAtTime(0.01, now + 0.15);
        body.connect(bodyGain);
        bodyGain.connect(this.sfxGain);
        body.start(now);
        body.stop(now + 0.15);

        // === Snare noise: Bandpass filtered noise burst ===
        const noiseSource = this.ctx.createBufferSource();
        noiseSource.buffer = this.noiseBuffer;
        const noiseBandpass = this.ctx.createBiquadFilter();
        noiseBandpass.type = 'bandpass';
        noiseBandpass.frequency.value = 3500;
        noiseBandpass.Q.value = 0.8;
        const noiseHighpass = this.ctx.createBiquadFilter();
        noiseHighpass.type = 'highpass';
        noiseHighpass.frequency.value = 1500;
        const noiseGain = this.ctx.createGain();
        noiseGain.gain.setValueAtTime(0.9, now);
        noiseGain.gain.exponentialRampToValueAtTime(0.01, now + 0.18);
        noiseSource.connect(noiseBandpass);
        noiseBandpass.connect(noiseHighpass);
        noiseHighpass.connect(noiseGain);
        noiseGain.connect(this.sfxGain);
        noiseSource.start(now);
        noiseSource.stop(now + 0.2);

        // === Snare rattle: High-frequency sizzle ===
        const rattle = this.ctx.createBufferSource();
        rattle.buffer = this.noiseBuffer;
        const rattleFilter = this.ctx.createBiquadFilter();
        rattleFilter.type = 'highpass';
        rattleFilter.frequency.value = 5000;
        const rattleGain = this.ctx.createGain();
        rattleGain.gain.setValueAtTime(0.3, now);
        rattleGain.gain.exponentialRampToValueAtTime(0.01, now + 0.25);
        rattle.connect(rattleFilter);
        rattleFilter.connect(rattleGain);
        rattleGain.connect(this.sfxGain);
        rattle.start(now);
        rattle.stop(now + 0.25);
    }

    /**
     * Play a realistic closed hi-hat sound
     * Uses filtered noise with metallic character
     */
    playHihat(time = 0) {
        if (!this.initialized) return;
        const now = time || this.ctx.currentTime;

        // === Metallic body: Square waves at inharmonic frequencies ===
        const fundamentals = [325, 507, 788, 1218];
        fundamentals.forEach(freq => {
            const osc = this.ctx.createOscillator();
            const oscGain = this.ctx.createGain();
            osc.type = 'square';
            osc.frequency.value = freq;
            oscGain.gain.setValueAtTime(0.12, now);
            oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
            osc.connect(oscGain);
            oscGain.connect(this.sfxGain);
            osc.start(now);
            osc.stop(now + 0.08);
        });

        // === Noise component: Highpass filtered ===
        const noise = this.ctx.createBufferSource();
        noise.buffer = this.noiseBuffer;
        const hp = this.ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 7000;
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 10000;
        bp.Q.value = 1.2;
        const noiseGain = this.ctx.createGain();
        noiseGain.gain.setValueAtTime(0.6, now);
        noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
        noise.connect(hp);
        hp.connect(bp);
        bp.connect(noiseGain);
        noiseGain.connect(this.sfxGain);
        noise.start(now);
        noise.stop(now + 0.1);
    }

    /**
     * Play a metronome click
     */
    playClick(high = false) {
        if (!this.initialized) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = high ? 1200 : 800;
        gain.gain.setValueAtTime(0.15, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(now);
        osc.stop(now + 0.05);
    }

    /**
     * Play judgment sound effect
     */
    playJudgment(type) {
        if (!this.initialized) return;
        const now = this.ctx.currentTime;

        if (type === 'perfect') {
            // Bright chime
            const osc1 = this.ctx.createOscillator();
            const osc2 = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc1.type = 'sine';
            osc1.frequency.value = 880;
            osc2.type = 'sine';
            osc2.frequency.value = 1320;
            gain.gain.setValueAtTime(0.12, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
            osc1.connect(gain);
            osc2.connect(gain);
            gain.connect(this.sfxGain);
            osc1.start(now);
            osc2.start(now);
            osc1.stop(now + 0.2);
            osc2.stop(now + 0.2);
        } else if (type === 'miss') {
            // Low buzz
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'sawtooth';
            osc.frequency.value = 110;
            gain.gain.setValueAtTime(0.08, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
            osc.connect(gain);
            gain.connect(this.sfxGain);
            osc.start(now);
            osc.stop(now + 0.3);
        }
    }

    /**
     * Play a procedurally generated background rhythm track
     * This creates a simple but musical backing track
     */
    playBackingTrack(bpm, startTime) {
        if (!this.initialized) return;
        // Backing track is a simple bass + chord pattern
        this._backingNodes = [];
        this._backingBpm = bpm;
        this._backingStartTime = startTime;
        this._backingPlaying = true;
    }

    /**
     * Generate a simple bass note
     */
    playBassNote(freq, time, duration = 0.3) {
        if (!this.initialized) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.15, time);
        gain.gain.setValueAtTime(0.15, time + duration * 0.7);
        gain.gain.exponentialRampToValueAtTime(0.001, time + duration);
        osc.connect(gain);
        gain.connect(this.musicGain);
        osc.start(time);
        osc.stop(time + duration + 0.01);
    }

    /**
     * Schedule a full backing track for a chart
     */
    scheduleBacking(chart, audioStartTime) {
        if (!this.initialized || !chart.backing) return;
        chart.backing.forEach(event => {
            const time = audioStartTime + (event.time / 1000);
            if (event.type === 'bass') {
                this.playBassNote(event.freq, time, event.duration || 0.3);
            } else if (event.type === 'chord') {
                this._playChord(event.freqs, time, event.duration || 0.4);
            }
        });
    }

    _playChord(freqs, time, duration) {
        freqs.forEach(freq => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.value = freq;
            gain.gain.setValueAtTime(0.06, time);
            gain.gain.setValueAtTime(0.06, time + duration * 0.7);
            gain.gain.exponentialRampToValueAtTime(0.001, time + duration);
            osc.connect(gain);
            gain.connect(this.musicGain);
            osc.start(time);
            osc.stop(time + duration + 0.01);
        });
    }

    /**
     * Get current audio time in ms
     */
    getCurrentTime() {
        return this.ctx ? this.ctx.currentTime * 1000 : 0;
    }

    /**
     * Resume audio context (required after user interaction)
     */
    async resume() {
        if (this.ctx && this.ctx.state === 'suspended') {
            await this.ctx.resume();
        }
    }

    setMasterVolume(v) {
        if (this.masterGain) this.masterGain.gain.value = v;
    }

    setSfxVolume(v) {
        if (this.sfxGain) this.sfxGain.gain.value = v;
    }

    setMusicVolume(v) {
        if (this.musicGain) this.musicGain.gain.value = v;
    }
}
