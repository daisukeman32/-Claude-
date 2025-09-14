// ゲームの初期化と起動
let game;

document.addEventListener('DOMContentLoaded', () => {
    // ゲームインスタンスの作成
    game = new Game();
    
    // デバッグ用コンソール出力
    console.log('Gals Panic Game initialized');
    
    // キーボードショートカット
    document.addEventListener('keydown', (e) => {
        // F11でフルスクリーン切り替え
        if (e.key === 'F11') {
            e.preventDefault();
            toggleFullscreen();
        }
    });
});

function toggleFullscreen() {
    if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen();
    } else {
        if (document.exitFullscreen) {
            document.exitFullscreen();
        }
    }
}