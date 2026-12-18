// Vücut Yarışı masaüstü uygulaması (Electron): Windows'ta .exe olarak çalışır.
// Uygulama açılınca birlikte oyun sunucusunu da kendi içinde başlatır;
// böylece bu bilgisayar tahta olur, telefonlar aynı Wi-Fi'dan bağlanabilir.
// Çalıştırmak: npm run uygulama    .exe üretmek: npm run exe
const { app, BrowserWindow, Menu, dialog } = require('electron');
const path = require('path');

process.env.VY_OYUN_KLASORU = path.join(__dirname, '..', 'oyun');
const sunucu = require('../sunucu/sunucu.js');

let pencere = null;

async function ac() {
  let port;
  try {
    port = await sunucu.baslat(Number(process.env.PORT) || 3000);
  } catch (e) {
    dialog.showErrorBox('Vücut Yarışı', `Oyun sunucusu açılamadı: ${e.message}`);
    app.quit();
    return;
  }
  pencere = new BrowserWindow({
    width: 560,
    height: 940,
    minWidth: 380,
    minHeight: 640,
    title: 'Vücut Yarışı',
    backgroundColor: '#fff4e6',
    autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true }
  });
  Menu.setApplicationMenu(null);
  pencere.loadURL(`http://localhost:${port}/`);
  pencere.on('closed', () => { pencere = null; });
}

// Aynı anda yalnızca bir kopya açık olsun
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (pencere) { if (pencere.isMinimized()) pencere.restore(); pencere.focus(); } });
  app.whenReady().then(ac);
  app.on('window-all-closed', () => app.quit());
}
