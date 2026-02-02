// --- DOM要素 ---
const gaugeEl = document.getElementById('gauge-fill');
const gaugeText = document.getElementById('gauge-text');
const gaugeDetail = document.getElementById('gauge-detail');
const memoryStatus = document.getElementById('memory-status');
const usedBar = document.getElementById('used-bar');
const freeBar = document.getElementById('free-bar');
const usedText = document.getElementById('used-text');
const freeText = document.getElementById('free-text');
const cpuBar = document.getElementById('cpu-bar');
const cpuText = document.getElementById('cpu-text');
const processList = document.getElementById('process-list');
const releaseBtn = document.getElementById('release-btn');
const releaseResult = document.getElementById('release-result');
const freedAmount = document.getElementById('freed-amount');
const refreshBtn = document.getElementById('refresh-btn');
const autoRefreshToggle = document.getElementById('auto-refresh-toggle');

const GAUGE_CIRCUMFERENCE = 2 * Math.PI * 85; // ~534

let autoRefreshInterval = null;

// --- 稼働時間フォーマット ---
function formatUptime(seconds) {
    const d = Math.floor(seconds / 86400);
    const h = Math.floor((seconds % 86400) / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    if (d > 0) return `${d}日 ${h}時間 ${m}分`;
    if (h > 0) return `${h}時間 ${m}分`;
    return `${m}分`;
}

// --- OS名整形 ---
function formatOS(platform) {
    const names = {
        darwin: 'macOS',
        win32: 'Windows',
        linux: 'Linux'
    };
    return names[platform] || platform;
}

// --- CPU名短縮 ---
function shortenCPU(model) {
    return model
        .replace(/\(R\)/g, '')
        .replace(/\(TM\)/g, '')
        .replace(/CPU\s+/g, '')
        .replace(/@.*$/, '')
        .trim();
}

// --- メモリゲージ更新 ---
function updateGauge(percent) {
    const offset = GAUGE_CIRCUMFERENCE * (1 - percent / 100);
    gaugeEl.style.strokeDashoffset = offset;
    gaugeText.textContent = `${percent}%`;

    if (percent < 60) {
        gaugeEl.style.stroke = 'var(--gauge-good)';
        memoryStatus.textContent = '正常';
        memoryStatus.className = 'status-badge status-good';
    } else if (percent < 85) {
        gaugeEl.style.stroke = 'var(--gauge-warn)';
        memoryStatus.textContent = '注意';
        memoryStatus.className = 'status-badge status-warn';
    } else {
        gaugeEl.style.stroke = 'var(--gauge-danger)';
        memoryStatus.textContent = '危険';
        memoryStatus.className = 'status-badge status-danger';
    }
}

// --- メモリ情報更新 ---
async function updateMemory() {
    const mem = await window.api.getMemoryInfo();
    updateGauge(mem.usagePercent);
    gaugeDetail.textContent = `${mem.usedGB} / ${mem.totalGB} GB`;
    usedBar.style.width = `${mem.usagePercent}%`;
    freeBar.style.width = `${(100 - mem.usagePercent)}%`;
    usedText.textContent = `${mem.usedGB} GB`;
    freeText.textContent = `${mem.freeGB} GB`;
}

// --- CPU情報更新 ---
async function updateCPU() {
    const usage = await window.api.getCpuUsage();
    cpuBar.style.width = `${usage}%`;
    cpuText.textContent = `${usage}%`;

    if (usage < 50) {
        cpuBar.style.background = 'linear-gradient(90deg, var(--accent-green), var(--accent-cyan))';
    } else if (usage < 80) {
        cpuBar.style.background = 'linear-gradient(90deg, var(--accent-orange), var(--accent-orange))';
    } else {
        cpuBar.style.background = 'linear-gradient(90deg, var(--accent-red), var(--accent-red))';
    }
}

// --- システム情報表示 ---
async function updateSystemInfo() {
    const info = await window.api.getSystemInfo();
    document.getElementById('info-os').textContent = formatOS(info.platform);
    document.getElementById('info-cpu').textContent = shortenCPU(info.cpuModel);
    document.getElementById('info-cores').textContent = `${info.cpuCores} コア`;
    document.getElementById('info-uptime').textContent = formatUptime(info.uptime);
}

// --- プロセス一覧更新 ---
async function updateProcesses() {
    const processes = await window.api.getTopProcesses();

    if (processes.length === 0) {
        processList.innerHTML = '<tr><td colspan="5" class="loading-text">プロセス情報を取得できませんでした</td></tr>';
        return;
    }

    const maxMem = processes.reduce((max, p) => Math.max(max, p.memoryKB), 0);

    processList.innerHTML = processes.map(p => {
        const barWidth = maxMem > 0 ? ((p.memoryKB / maxMem) * 100).toFixed(1) : 0;
        return `
            <tr>
                <td class="process-name" title="${p.name}">${p.name}</td>
                <td>${p.pid}</td>
                <td>${p.memoryMB} MB</td>
                <td>${p.cpuPercent}%</td>
                <td class="mem-bar-col">
                    <div class="process-mem-bar">
                        <div class="process-mem-fill" style="width: ${barWidth}%"></div>
                    </div>
                </td>
            </tr>
        `;
    }).join('');
}

// --- 全体更新 ---
async function updateAll() {
    await Promise.all([
        updateMemory(),
        updateCPU(),
        updateProcesses()
    ]);
}

// --- メモリ解放 ---
releaseBtn.addEventListener('click', async () => {
    releaseBtn.classList.add('releasing');
    releaseResult.classList.add('hidden');

    const result = await window.api.releaseMemory();

    releaseBtn.classList.remove('releasing');

    if (result.success) {
        freedAmount.textContent = `${result.freedMB} MB`;
        releaseResult.classList.remove('hidden');

        // メモリ表示を更新
        await updateMemory();

        // 5秒後に結果を非表示
        setTimeout(() => {
            releaseResult.classList.add('hidden');
        }, 5000);
    }
});

// --- 手動更新ボタン ---
refreshBtn.addEventListener('click', () => {
    updateAll();
});

// --- 自動更新トグル ---
function startAutoRefresh() {
    if (autoRefreshInterval) clearInterval(autoRefreshInterval);
    autoRefreshInterval = setInterval(updateAll, 3000);
}

function stopAutoRefresh() {
    if (autoRefreshInterval) {
        clearInterval(autoRefreshInterval);
        autoRefreshInterval = null;
    }
}

autoRefreshToggle.addEventListener('change', () => {
    if (autoRefreshToggle.checked) {
        startAutoRefresh();
    } else {
        stopAutoRefresh();
    }
});

// --- 初期化 ---
async function init() {
    await updateSystemInfo();
    await updateAll();
    startAutoRefresh();
}

init();
