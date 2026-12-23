// Cebimdeki Biyoloji masaüstü uygulaması (Electron): Windows'ta .exe olarak çalışır.
// Oyun kendi penceresinde açılır. Birlikte oyun için internetteki oyun sunucusuna bağlanır
// (adres package.json > oyunSunucusu), böylece farklı Wi-Fi'lardaki gruplar aynı odada oynar.
// Çalıştırmak: npm start    .exe üretmek: npm run exe
const { app, BrowserWindow, Menu, shell } = require('electron');
const path = require('path');

let pencere = null;

function ac() {
  pencere = new BrowserWindow({
    width: 560,
    height: 940,
    minWidth: 380,
    minHeight: 640,
    title: 'Cebimdeki Biyoloji',
    backgroundColor: '#fff4e6',
    autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true }
  });
  Menu.setApplicationMenu(null);
  pencere.loadFile(path.join(__dirname, '..', 'oyun', 'index.html'));
  // Oyundaki dış bağlantılar normal tarayıcıda açılsın
  pencere.webContents.setWindowOpenHandler(({ url }) => { shell.openExternal(url); return { action: 'deny' }; });
  pencere.on('closed', () => { pencere = null; });
}

// Aynı anda yalnızca bir kopya açık olsun
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (pencere) { if (pencere.isMinimized()) pencere.restore(); pencere.focus(); } });
  app.whenReady().then(ac);
  app.on('window-all-closed', () => app.quit());
}
