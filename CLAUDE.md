# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a complete recreation of the classic arcade game "Gals Panic" built as an Electron desktop application. The game uses HTML5 Canvas for rendering and JavaScript for game logic, implementing territory capture mechanics where players draw lines to claim areas while avoiding enemies.

## Development Commands

```bash
# Start the game in development mode
npm run dev

# Start the game normally
npm start

# Build for distribution (requires electron-builder setup)
npm run build
```

## Architecture Overview

### Core System Architecture
The game follows a modular entity-component architecture with clear separation of concerns:

- **Game Loop**: `src/core/Game.js` - Main game controller managing update/render cycles
- **Game State**: `src/core/GameState.js` - Central state management for score, lives, level progression
- **Input System**: `src/core/InputManager.js` - Keyboard/gamepad input handling with key mapping
- **Rendering**: `src/systems/Rendering.js` - Canvas rendering system with optimized drawing routines

### Territory System
The core gameplay revolves around territory capture implemented in `src/systems/Territory.js`:
- **Grid-based**: 80x60 tiles, each 8x8 pixels (640x480 total)
- **Ray-casting Algorithm**: Uses horizontal ray casting to determine enclosed areas
- **States**: EMPTY (0), FILLED (1), LINE (2), BORDER (3)

### Entity System
- **Player**: `src/entities/Player.js` - Handles movement, line drawing, state transitions
- **Enemies**: Located in `src/entities/enemies/` with different AI patterns:
  - SnakeBoss: Segmented movement with following behavior
  - NucleusBoss: Core with rotating satellites
  - ZigzagBoss: Rotating spikes with directional movement

### Collision System
`src/systems/Collision.js` handles:
- Player-enemy collisions (only during line drawing state)
- Safe zones: BORDER and FILLED tiles provide immunity
- Different collision shapes for each enemy type

## Critical Game Mechanics

### Territory Capture Logic
1. Player starts on border tiles (white boundary)
2. Space key initiates line drawing in empty space
3. Returning to border/filled area completes territory capture
4. Ray-casting determines enclosed areas and fills them
5. Background images appear in captured territory

### Player States
- `BORDER`: Safe on boundary lines (white tiles)
- `FILLED`: Safe in captured territory (bunny background)
- `DRAWING_LINE`: Vulnerable while drawing lines (yellow trail)

### Performance Optimizations
- Simplified background rendering (dot pattern vs full image tiling)
- Minimal debug output in production
- Efficient collision detection with early exits

## Testing Approaches

Since this is a real-time game, testing involves:
1. **Functional Testing**: Start with `npm run dev` and verify core mechanics
2. **Territory Testing**: Use simple rectangular captures first
3. **Performance Testing**: Monitor frame rates during complex captures
4. **Collision Testing**: Verify enemy interactions in different player states

## Working Test Files

The repository contains working reference implementations:
- `working-game.html`: Standalone functional version with proven territory capture
- `test-keys.html`: Input testing utility
- `simple-game.html`: Minimal game implementation

These can be opened directly in browsers for quick testing and reference.

## Development Patterns

### State Management
Game state flows through a central controller pattern:
```
InputManager → Player → TerritorySystem → GameState → Renderer
```

### Territory Capture Implementation
The working implementation uses ray-casting for area detection:
```javascript
isPointEnclosed(x, y) {
    let crossings = 0;
    for (let i = x + 1; i < width; i++) {
        if (tile[i][y] is boundary) crossings++;
    }
    return crossings % 2 === 1;
}
```

### Performance Considerations
- Canvas operations are batched where possible
- Background patterns use simple geometric shapes rather than complex images
- Collision detection includes early exit conditions for safe states

## Critical Implementation Notes

- Territory grid is 80x60 tiles (not 40x30) for proper screen utilization
- Player collision only occurs during `DRAWING_LINE` state
- Background bunny images display at full opacity in captured areas
- Line completion requires minimum 10 points to prevent accidental triggers
- Ray-casting uses horizontal rays for enclosed area detection
- Invincibility timer causes player blinking after respawn (2 seconds)