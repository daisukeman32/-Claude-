const { app, BrowserWindow, ipcMain, Tray, Menu, nativeImage } = require('electron');
const path = require('path');
const os = require('os');
const { execSync, exec } = require('child_process');

let mainWindow;
let tray = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 900,
    height: 680,
    minWidth: 800,
    minHeight: 600,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    },
    resizable: true,
    frame: false,
    transparent: false,
    backgroundColor: '#0a0a1a',
    title: 'RisaHelper'
  });

  mainWindow.loadFile('index.html');

  if (process.argv.includes('--dev')) {
    mainWindow.webContents.openDevTools();
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// --- メモリ情報取得 ---
function getMemoryInfo() {
  const totalMem = os.totalmem();
  const freeMem = os.freemem();
  const usedMem = totalMem - freeMem;
  const usagePercent = ((usedMem / totalMem) * 100).toFixed(1);

  return {
    total: totalMem,
    free: freeMem,
    used: usedMem,
    usagePercent: parseFloat(usagePercent),
    totalGB: (totalMem / (1024 ** 3)).toFixed(2),
    freeGB: (freeMem / (1024 ** 3)).toFixed(2),
    usedGB: (usedMem / (1024 ** 3)).toFixed(2)
  };
}

// --- システム情報取得 ---
function getSystemInfo() {
  const cpus = os.cpus();
  return {
    platform: os.platform(),
    arch: os.arch(),
    hostname: os.hostname(),
    cpuModel: cpus.length > 0 ? cpus[0].model : 'Unknown',
    cpuCores: cpus.length,
    uptime: os.uptime(),
    nodeVersion: process.versions.node,
    electronVersion: process.versions.electron
  };
}

// --- プロセス一覧取得 ---
function getTopProcesses() {
  return new Promise((resolve) => {
    const platform = os.platform();
    let cmd;

    if (platform === 'darwin') {
      cmd = 'ps -arcwwwxo pid,rss,%mem,%cpu,comm | head -16';
    } else if (platform === 'linux') {
      cmd = 'ps -eo pid,rss,%mem,%cpu,comm --sort=-%mem | head -16';
    } else if (platform === 'win32') {
      cmd = 'powershell "Get-Process | Sort-Object -Property WorkingSet64 -Descending | Select-Object -First 15 Id,@{N=\\"MemMB\\";E={[math]::Round($_.WorkingSet64/1MB,1)}},@{N=\\"CPU\\";E={[math]::Round($_.CPU,1)}},ProcessName | Format-Table -AutoSize"';
    } else {
      resolve([]);
      return;
    }

    exec(cmd, { timeout: 5000 }, (error, stdout) => {
      if (error) {
        resolve([]);
        return;
      }

      const lines = stdout.trim().split('\n');
      const processes = [];

      for (let i = 1; i < lines.length; i++) {
        const parts = lines[i].trim().split(/\s+/);
        if (parts.length >= 5 && platform !== 'win32') {
          processes.push({
            pid: parseInt(parts[0]),
            memoryKB: parseInt(parts[1]),
            memoryMB: (parseInt(parts[1]) / 1024).toFixed(1),
            memPercent: parseFloat(parts[2]),
            cpuPercent: parseFloat(parts[3]),
            name: parts.slice(4).join(' ')
          });
        } else if (platform === 'win32' && parts.length >= 3) {
          processes.push({
            pid: parseInt(parts[0]),
            memoryMB: parseFloat(parts[1]),
            memoryKB: parseFloat(parts[1]) * 1024,
            cpuPercent: parseFloat(parts[2]) || 0,
            memPercent: 0,
            name: parts.slice(3).join(' ')
          });
        }
      }

      resolve(processes);
    });
  });
}

// --- メモリ解放処理 ---
function releaseMemory() {
  return new Promise((resolve) => {
    const platform = os.platform();
    const beforeMem = getMemoryInfo();

    // Node.js側のガベージコレクション
    if (global.gc) {
      global.gc();
    }

    let systemCleanup = Promise.resolve();

    if (platform === 'darwin') {
      systemCleanup = new Promise((res) => {
        exec('purge 2>/dev/null; echo done', { timeout: 10000 }, () => res());
      });
    } else if (platform === 'linux') {
      systemCleanup = new Promise((res) => {
        exec('sync && echo 3 > /proc/sys/vm/drop_caches 2>/dev/null; echo done', { timeout: 10000 }, () => res());
      });
    } else if (platform === 'win32') {
      systemCleanup = new Promise((res) => {
        exec('powershell "[System.GC]::Collect()" 2>nul', { timeout: 10000 }, () => res());
      });
    }

    systemCleanup.then(() => {
      // 少し待ってから計測
      setTimeout(() => {
        const afterMem = getMemoryInfo();
        const freedBytes = beforeMem.used - afterMem.used;
        const freedMB = Math.max(0, freedBytes / (1024 * 1024));

        resolve({
          success: true,
          freedMB: freedMB.toFixed(1),
          before: beforeMem,
          after: afterMem
        });
      }, 1500);
    });
  });
}

// --- CPU使用率取得 ---
function getCpuUsage() {
  return new Promise((resolve) => {
    const cpus1 = os.cpus();
    setTimeout(() => {
      const cpus2 = os.cpus();
      let totalIdle = 0;
      let totalTick = 0;

      for (let i = 0; i < cpus2.length; i++) {
        const c1 = cpus1[i].times;
        const c2 = cpus2[i].times;
        const idle = c2.idle - c1.idle;
        const total = (c2.user - c1.user) + (c2.nice - c1.nice) +
                      (c2.sys - c1.sys) + (c2.irq - c1.irq) + idle;
        totalIdle += idle;
        totalTick += total;
      }

      const usage = totalTick > 0 ? ((1 - totalIdle / totalTick) * 100).toFixed(1) : 0;
      resolve(parseFloat(usage));
    }, 500);
  });
}

// --- IPC ハンドラー ---
ipcMain.handle('get-memory-info', () => getMemoryInfo());
ipcMain.handle('get-system-info', () => getSystemInfo());
ipcMain.handle('get-top-processes', () => getTopProcesses());
ipcMain.handle('release-memory', () => releaseMemory());
ipcMain.handle('get-cpu-usage', () => getCpuUsage());

ipcMain.on('window-minimize', () => {
  if (mainWindow) mainWindow.minimize();
});

ipcMain.on('window-maximize', () => {
  if (mainWindow) {
    mainWindow.isMaximized() ? mainWindow.unmaximize() : mainWindow.maximize();
  }
});

ipcMain.on('window-close', () => {
  if (mainWindow) mainWindow.close();
});

// --- アプリ起動 ---
app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (mainWindow === null) {
    createWindow();
  }
});
