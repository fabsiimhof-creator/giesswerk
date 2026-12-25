// Desktop-Hülle für Steam: startet den Spielserver im selben Prozess und zeigt das Spiel im Vollbild.
const { app, BrowserWindow, shell } = require('electron'); const path = require('node:path'); const { pathToFileURL } = require('node:url');
if (!app.requestSingleInstanceLock()) app.quit(); else {
  let srv, win; app.on('second-instance', () => { win?.restore(); win?.focus(); });
  app.whenReady().then(async () => {
    const { startServer } = await import(pathToFileURL(path.join(__dirname, '../src/server/server.js'))); srv = await startServer({ port: 0, saveDir: path.join(app.getPath('userData'), 'save') });
    win = new BrowserWindow({ width: 1600, height: 900, fullscreen: !process.argv.includes('--windowed'), autoHideMenuBar: true, backgroundColor: '#1a1b1a', title: 'Giesswerk', webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false } });
    const home = `http://127.0.0.1:${srv.port}`; win.webContents.setWindowOpenHandler(({ url }) => { if (/^https:/.test(url)) shell.openExternal(url); return { action: 'deny' }; }); win.webContents.on('will-navigate', (e, u) => { if (!u.startsWith(home)) e.preventDefault(); }); win.webContents.on('before-input-event', (e, i) => { if (i.type === 'keyDown' && i.key === 'F11') win.setFullScreen(!win.isFullScreen()); });
    await win.loadURL(home);
    if (process.argv.includes('--smoke')) { await new Promise(r => setTimeout(r, 6000)); console.log('SMOKE', await win.webContents.executeJavaScript('JSON.stringify([__gw.ready,__gw.net.mode,__gw.S().money])')); app.quit(); }
  }).catch(e => { console.error(e); app.exit(1); });
  app.on('window-all-closed', () => app.quit()); app.on('will-quit', () => { try { srv?.save(); } catch (e) { console.error(e); } });
}
