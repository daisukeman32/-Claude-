# CLAUDE.md

## Project Overview

RisaHelper - メモリ解放 & システム監視アプリ。Electronベースのデスクトップアプリケーション。

## Development Commands

```bash
npm install        # 依存関係インストール
npm start          # アプリ起動
npm run dev        # 開発モード (DevTools付き)
npm run build:mac  # macOS用ビルド
npm run build:win  # Windows用ビルド
npm run build:linux # Linux用ビルド
```

## Architecture

- `main.js` - Electron メインプロセス (メモリ情報取得、プロセス一覧、メモリ解放機能)
- `preload.js` - IPC ブリッジ (contextIsolation対応)
- `index.html` - メインUI
- `styles.css` - スタイルシート (ダークテーマ)
- `renderer.js` - フロントエンドロジック (リアルタイム更新、ゲージ表示)

## Features

- リアルタイムメモリ使用量モニタ (円形ゲージ)
- CPU使用率表示
- メモリ使用量TOPプロセス一覧
- ワンクリックメモリ解放
- システム情報表示
- 自動更新 (3秒間隔)
- クロスプラットフォーム対応 (macOS / Windows / Linux)
