const { app, BrowserWindow, Tray, Menu, Notification, ipcMain, nativeImage } = require('electron');
const path = require('path');

let win, tray;
let isQuitting = false;

function createWindow() {
  win = new BrowserWindow({
    width: 400,
    height: 520,
    resizable: false,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    center: true,
    skipTaskbar: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  win.setAlwaysOnTop(true, 'floating');
  win.loadFile('index.html');

  win.on('close', (e) => {
    if (!isQuitting) {
      e.preventDefault();
      win.hide();
    }
  });
}

function createTray() {
  // Generate a simple 16x16 tray icon programmatically
  const icon = nativeImage.createFromDataURL(
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAARklEQVQ4T2NkYPj/n4EBBJgYKAQMDAwMDJQAJgYqADYqPDQU+N+8efP/ixcvqCAbBgYmKmkwroWvX79m+PbtG9HqKCoBAQYGAF5QEi5hSuFAAAAAAElFTkSuQmCC'
  );
  tray = new Tray(icon);
  tray.setToolTip('番茄钟');

  const contextMenu = Menu.buildFromTemplate([
    { label: '显示窗口', click: () => win.show() },
    { type: 'separator' },
    { label: '退出', click: () => { isQuitting = true; app.quit(); } },
  ]);

  tray.setContextMenu(contextMenu);
  tray.on('click', () => {
    if (win.isVisible()) {
      win.hide();
    } else {
      win.show();
    }
  });
}

function sendNotification(title, body) {
  if (Notification.isSupported()) {
    new Notification({ title, body, silent: false }).show();
  }
}

// IPC handlers
ipcMain.handle('timer-complete', (_, mode) => {
  const title = mode === 'work'
    ? '🍅 工作时间结束！'
    : '☕ 休息时间结束！';
  const body = mode === 'work'
    ? '太棒了！休息一下吧。'
    : '休息结束，开始新的番茄钟吧！';
  sendNotification(title, body);
});

ipcMain.handle('update-tray-title', (_, text) => {
  if (tray) tray.setToolTip(text);
});

app.whenReady().then(() => {
  createWindow();
  createTray();
});

app.on('before-quit', () => { isQuitting = true; });
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
