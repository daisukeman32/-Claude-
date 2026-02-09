/**
 * Charts - Song and beatmap definitions
 *
 * Note format:
 *   { time: ms, type: 'snare'|'hihat', big: false }
 *
 * Backing track format:
 *   { time: ms, type: 'bass'|'chord', freq/freqs, duration }
 *
 * All times are in milliseconds from song start.
 */

/**
 * Helper: Generate notes from a pattern string
 * Pattern characters:
 *   d = snare, k = hi-hat, D = big snare, K = big hi-hat
 *   - = rest, | = bar separator (ignored)
 *
 * @param {string} pattern - Pattern string
 * @param {number} bpm - Beats per minute
 * @param {number} subdivision - Notes per beat (4 = 16th notes, 2 = 8th notes, 1 = quarter)
 * @param {number} offset - Start time offset in ms
 * @returns {Array} Array of note objects
 */
function generateNotesFromPattern(pattern, bpm, subdivision = 2, offset = 0) {
    const notes = [];
    const msPerBeat = 60000 / bpm;
    const msPerNote = msPerBeat / subdivision;
    let noteIndex = 0;

    for (let i = 0; i < pattern.length; i++) {
        const ch = pattern[i];
        if (ch === '|' || ch === ' ') continue;
        const time = offset + noteIndex * msPerNote;
        if (ch === 'd') {
            notes.push({ time, type: 'snare', big: false });
        } else if (ch === 'D') {
            notes.push({ time, type: 'snare', big: true });
        } else if (ch === 'k') {
            notes.push({ time, type: 'hihat', big: false });
        } else if (ch === 'K') {
            notes.push({ time, type: 'hihat', big: true });
        }
        // '-' is a rest, just increment
        noteIndex++;
    }
    return notes;
}

/**
 * Helper: Generate simple bass/chord backing
 */
function generateBacking(bpm, measures, chordProg, offset = 0) {
    const events = [];
    const msPerBeat = 60000 / bpm;
    const msPerMeasure = msPerBeat * 4;

    // Bass note frequencies for common keys
    const bassNotes = {
        'C': 65.41, 'D': 73.42, 'E': 82.41, 'F': 87.31,
        'G': 98.00, 'A': 110.00, 'Bb': 116.54, 'B': 123.47
    };

    const chords = {
        'C':  [130.81, 164.81, 196.00],
        'Dm': [146.83, 174.61, 220.00],
        'Em': [164.81, 196.00, 246.94],
        'F':  [174.61, 220.00, 261.63],
        'G':  [196.00, 246.94, 293.66],
        'Am': [220.00, 261.63, 329.63],
        'Bb': [233.08, 293.66, 349.23],
        'E':  [164.81, 207.65, 246.94]
    };

    for (let m = 0; m < measures; m++) {
        const chordName = chordProg[m % chordProg.length];
        const root = chordName.replace('m', '').replace('b', '');
        const baseTime = offset + m * msPerMeasure;

        // Bass on beats 1 and 3
        events.push({
            time: baseTime,
            type: 'bass',
            freq: bassNotes[root] || 110,
            duration: msPerBeat * 0.8 / 1000
        });
        events.push({
            time: baseTime + msPerBeat * 2,
            type: 'bass',
            freq: (bassNotes[root] || 110) * 1.5, // Fifth
            duration: msPerBeat * 0.6 / 1000
        });

        // Chord on beats 2 and 4
        events.push({
            time: baseTime + msPerBeat,
            type: 'chord',
            freqs: chords[chordName] || chords['C'],
            duration: msPerBeat * 0.5 / 1000
        });
        events.push({
            time: baseTime + msPerBeat * 3,
            type: 'chord',
            freqs: chords[chordName] || chords['C'],
            duration: msPerBeat * 0.5 / 1000
        });
    }
    return events;
}


// ============================================================
// SONG DEFINITIONS
// ============================================================

const CHARTS = {

    // --- Song 1: Tutorial ---
    tutorial: {
        id: 'tutorial',
        title: 'はじめてのリズム',
        titleEn: 'First Rhythm',
        artist: 'リズムの達人',
        bpm: 100,
        difficulty: 1,
        difficultyName: 'かんたん',
        starRating: 1,
        previewStart: 2000,
        color: '#4CAF50',
        countIn: 4, // 4 beats count-in
        get notes() {
            const bpm = 100;
            // Simple quarter note pattern
            // 4 bars of snare only, then 4 bars alternating
            const p1 = 'd---|d---|d---|d---';
            const p2 = 'd---|k---|d---|k---';
            const p3 = 'd-k-|d-k-|d-k-|d-k-';
            const p4 = 'd-k-|d-d-|k-k-|d-k-';
            const msPerBeat = 60000 / bpm;
            const offset = msPerBeat * 4; // After count-in
            const notes = [
                ...generateNotesFromPattern(p1, bpm, 2, offset),
                ...generateNotesFromPattern(p2, bpm, 2, offset + msPerBeat * 8),
                ...generateNotesFromPattern(p3, bpm, 2, offset + msPerBeat * 16),
                ...generateNotesFromPattern(p4, bpm, 2, offset + msPerBeat * 24),
            ];
            return notes;
        },
        get backing() {
            const bpm = 100;
            const msPerBeat = 60000 / bpm;
            return generateBacking(bpm, 16, ['C', 'F', 'G', 'C'], msPerBeat * 4);
        },
        get duration() {
            return (60000 / 100) * 36; // 36 beats total
        }
    },

    // --- Song 2: Basic Rock Beat ---
    rockBeat: {
        id: 'rockBeat',
        title: 'ロックビート',
        titleEn: 'Rock Beat',
        artist: 'リズムの達人',
        bpm: 120,
        difficulty: 2,
        difficultyName: 'ふつう',
        starRating: 3,
        previewStart: 2000,
        color: '#FF5722',
        countIn: 4,
        get notes() {
            const bpm = 120;
            const msPerBeat = 60000 / bpm;
            const offset = msPerBeat * 4;
            // Standard rock: hi-hat 8ths, snare on 2 & 4
            //   k-k-k-k- with d on beats 2 and 4
            const p1 = 'k-d-|k-d-|k-d-|k-d-'; // basic
            const p2 = 'kkd-|kkd-|kkd-|kkd-'; // 8th hats + snare
            const p3 = 'kkdk|kkdk|kkdk|kkDK'; // busier
            const p4 = 'dkdk|kdkd|dkdk|DKDK'; // fill
            // Repeat patterns for a full song
            const notes = [
                ...generateNotesFromPattern(p1, bpm, 2, offset),
                ...generateNotesFromPattern(p1, bpm, 2, offset + msPerBeat * 8),
                ...generateNotesFromPattern(p2, bpm, 2, offset + msPerBeat * 16),
                ...generateNotesFromPattern(p2, bpm, 2, offset + msPerBeat * 24),
                ...generateNotesFromPattern(p3, bpm, 2, offset + msPerBeat * 32),
                ...generateNotesFromPattern(p3, bpm, 2, offset + msPerBeat * 40),
                ...generateNotesFromPattern(p4, bpm, 2, offset + msPerBeat * 48),
                ...generateNotesFromPattern(p4, bpm, 2, offset + msPerBeat * 56),
            ];
            return notes;
        },
        get backing() {
            const bpm = 120;
            const msPerBeat = 60000 / bpm;
            return generateBacking(bpm, 16, ['Am', 'F', 'C', 'G'], msPerBeat * 4);
        },
        get duration() {
            return (60000 / 120) * 68;
        }
    },

    // --- Song 3: Funky Groove ---
    funkyGroove: {
        id: 'funkyGroove',
        title: 'ファンキーグルーヴ',
        titleEn: 'Funky Groove',
        artist: 'リズムの達人',
        bpm: 110,
        difficulty: 3,
        difficultyName: 'むずかしい',
        starRating: 5,
        previewStart: 2000,
        color: '#9C27B0',
        countIn: 4,
        get notes() {
            const bpm = 110;
            const msPerBeat = 60000 / bpm;
            const offset = msPerBeat * 4;
            // Syncopated funk patterns (16th note subdivision)
            const p1 = 'k-d-k-dk|-kd-k-d-|k-d-k-dk|-kd-k-D-';
            const p2 = 'dkdkkddk|kdkkdkdk|dkdkkddk|DKDKKDDK';
            const p3 = 'd--kd-k-|d-k-d-kk|d--kd-k-|D-K-D-KK';
            const p4 = 'dkkdkkdk|dkkdkkdk|dkdkdkdk|DKDKDKDK';
            const notes = [
                ...generateNotesFromPattern(p1, bpm, 4, offset),
                ...generateNotesFromPattern(p1, bpm, 4, offset + msPerBeat * 8),
                ...generateNotesFromPattern(p2, bpm, 4, offset + msPerBeat * 16),
                ...generateNotesFromPattern(p2, bpm, 4, offset + msPerBeat * 24),
                ...generateNotesFromPattern(p3, bpm, 4, offset + msPerBeat * 32),
                ...generateNotesFromPattern(p3, bpm, 4, offset + msPerBeat * 40),
                ...generateNotesFromPattern(p4, bpm, 4, offset + msPerBeat * 48),
                ...generateNotesFromPattern(p4, bpm, 4, offset + msPerBeat * 56),
            ];
            return notes;
        },
        get backing() {
            const bpm = 110;
            const msPerBeat = 60000 / bpm;
            return generateBacking(bpm, 16, ['Em', 'Am', 'Dm', 'G'], msPerBeat * 4);
        },
        get duration() {
            return (60000 / 110) * 68;
        }
    },

    // --- Song 4: Speed Demon ---
    speedDemon: {
        id: 'speedDemon',
        title: 'スピードデーモン',
        titleEn: 'Speed Demon',
        artist: 'リズムの達人',
        bpm: 160,
        difficulty: 4,
        difficultyName: 'おに',
        starRating: 8,
        previewStart: 2000,
        color: '#F44336',
        countIn: 4,
        get notes() {
            const bpm = 160;
            const msPerBeat = 60000 / bpm;
            const offset = msPerBeat * 4;
            // Fast and intense patterns
            const p1 = 'dkdkdkdk|dkdkdkdk|dkdkdkdk|dkdkDKDK';
            const p2 = 'ddkkddkk|kkddkkdd|dkdkkdkd|DDKKDDKK';
            const p3 = 'dddkdddK|kkkdkkkD|dkdkkkdd|DKDKDKDK';
            const p4 = 'dkdkdkdk|dkdkdkdk|ddddkkkk|DDDDKKKK';
            const notes = [
                ...generateNotesFromPattern(p1, bpm, 4, offset),
                ...generateNotesFromPattern(p1, bpm, 4, offset + msPerBeat * 8),
                ...generateNotesFromPattern(p2, bpm, 4, offset + msPerBeat * 16),
                ...generateNotesFromPattern(p2, bpm, 4, offset + msPerBeat * 24),
                ...generateNotesFromPattern(p3, bpm, 4, offset + msPerBeat * 32),
                ...generateNotesFromPattern(p3, bpm, 4, offset + msPerBeat * 40),
                ...generateNotesFromPattern(p4, bpm, 4, offset + msPerBeat * 48),
                ...generateNotesFromPattern(p4, bpm, 4, offset + msPerBeat * 56),
            ];
            return notes;
        },
        get backing() {
            const bpm = 160;
            const msPerBeat = 60000 / bpm;
            return generateBacking(bpm, 16, ['E', 'Am', 'E', 'Am'], msPerBeat * 4);
        },
        get duration() {
            return (60000 / 160) * 68;
        }
    },

    // --- Song 5: さくらリズム ---
    sakura: {
        id: 'sakura',
        title: 'さくらリズム',
        titleEn: 'Sakura Rhythm',
        artist: 'リズムの達人',
        bpm: 130,
        difficulty: 3,
        difficultyName: 'むずかしい',
        starRating: 6,
        previewStart: 2000,
        color: '#E91E63',
        countIn: 4,
        get notes() {
            const bpm = 130;
            const msPerBeat = 60000 / bpm;
            const offset = msPerBeat * 4;
            // Japanese festival-style rhythm (matsuri)
            const p1 = 'dd-kdd-k|dd-kdd-k|dd-kdd-k|DD-KDD-K';
            const p2 = 'dkd-dkd-|kdkdkdkd|dkd-dkd-|DKDKDKDK';
            const p3 = 'd-dkk-dk|d-dkk-dk|dkdkkdkk|DKDKKDKK';
            const p4 = 'ddkddkdk|kkdkkdkd|dkdkdkdk|DDKKDDKK';
            const notes = [
                ...generateNotesFromPattern(p1, bpm, 4, offset),
                ...generateNotesFromPattern(p2, bpm, 4, offset + msPerBeat * 8),
                ...generateNotesFromPattern(p1, bpm, 4, offset + msPerBeat * 16),
                ...generateNotesFromPattern(p3, bpm, 4, offset + msPerBeat * 24),
                ...generateNotesFromPattern(p2, bpm, 4, offset + msPerBeat * 32),
                ...generateNotesFromPattern(p4, bpm, 4, offset + msPerBeat * 40),
                ...generateNotesFromPattern(p3, bpm, 4, offset + msPerBeat * 48),
                ...generateNotesFromPattern(p4, bpm, 4, offset + msPerBeat * 56),
            ];
            return notes;
        },
        get backing() {
            const bpm = 130;
            const msPerBeat = 60000 / bpm;
            return generateBacking(bpm, 16, ['Am', 'Dm', 'E', 'Am'], msPerBeat * 4);
        },
        get duration() {
            return (60000 / 130) * 68;
        }
    }
};

// Chart list for menu
const CHART_LIST = [
    CHARTS.tutorial,
    CHARTS.rockBeat,
    CHARTS.sakura,
    CHARTS.funkyGroove,
    CHARTS.speedDemon
];
