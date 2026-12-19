const { app, BrowserWindow, dialog, ipcMain, shell } = require('electron');
const path = require('node:path');
const fs = require('node:fs/promises');
const projectApi = require('./core/project.cjs');
const { Processes } = require('./core/processes.cjs');
let win, project = null;
const processes = new Processes(event => { if (win && !win.isDestroyed()) win.webContents.send('process-event', event); });
function toolsDir() { return app.isPackaged ? path.join(process.resourcesPath, 'tools') : path.join(__dirname, '..', 'vendor', process.platform === 'win32' ? 'win-x64' : 'linux-x64'); }
function executable(name) { return path.join(toolsDir(), name + (process.platform === 'win32' ? '.exe' : '')); }
function createWindow() {
  win = new BrowserWindow({ width: 1350, height: 850, minWidth: 880, minHeight: 620, backgroundColor: '#0b101b', title: 'Lunyx Luau Studio', webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, nodeIntegration: false, sandbox: true } });
  win.setMenuBarVisibility(false);
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', event => event.preventDefault());
  win.on('close', event => { if (!win.isDestroyed() && dialog.showMessageBoxSync(win, { type: 'question', buttons: ['Batal', 'Tutup'], defaultId: 0, cancelId: 0, message: 'Tutup aplikasi?', detail: 'Perubahan yang belum disimpan akan hilang; proses Luau dan Rojo akan dihentikan.' }) !== 1) event.preventDefault(); });
  win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
}
function ensureProject() { if (!project) throw Error('Buka proyek terlebih dahulu.'); }
ipcMain.handle('choose-project', async () => {
  const r = await dialog.showOpenDialog(win, { title: 'Buka file proyek Rojo', properties: ['openFile'], filters: [{name:'Rojo project', extensions:['json']}] });
  if (r.canceled) return null;
  const next = await projectApi.openProject(r.filePaths[0]);
  processes.stopAll(); project = next;
  return { name: project.name, file: project.file, files: await projectApi.listFiles(project) };
});
ipcMain.handle('list-files', async () => projectApi.listFiles(project));
ipcMain.handle('read-file', async (_, rel) => projectApi.readFile(project, rel));
ipcMain.handle('save-file', async (_, rel, text, hash) => projectApi.saveFile(project, rel, text, hash));
ipcMain.handle('run-script', async (_, rel) => { ensureProject(); const file = await projectApi.filePath(project, rel); await fs.access(executable('luau')); processes.start('luau', executable('luau'), [file], path.dirname(file)); });
ipcMain.handle('start-rojo', async () => { ensureProject(); await fs.access(executable('rojo')); processes.start('rojo', executable('rojo'), ['serve', project.file, '--address', '127.0.0.1', '--port', '34872'], project.root); });
ipcMain.handle('stop-process', (_, kind) => { if (!['luau','rojo'].includes(kind)) throw Error('Proses tidak valid'); processes.stop(kind); });
ipcMain.handle('copy-sample', async () => {
  const chosen = await dialog.showOpenDialog(win, { title: 'Pilih folder untuk salinan proyek contoh', properties: ['openDirectory', 'createDirectory'] });
  if (chosen.canceled) return null;
  const source = app.isPackaged ? path.join(process.resourcesPath, 'sample') : path.join(__dirname, '..', 'sample');
  const dest = path.join(chosen.filePaths[0], 'LunyxRojoSample');
  await fs.mkdir(dest); // Refuse overwriting an existing copy.
  try { await fs.cp(source, dest, {recursive: true, errorOnExist: true, force: false}); } catch (error) { throw Error('Salinan gagal di ' + dest + ': ' + error.message); }
  return path.join(dest, 'default.project.json');
});
ipcMain.handle('open-docs', () => shell.openExternal('https://rojo.space/docs/v7/getting-started/installation/'));
app.whenReady().then(createWindow);
app.on('before-quit', () => processes.stopAll());
app.on('window-all-closed', () => app.quit());
