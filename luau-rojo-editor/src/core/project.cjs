const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');
const MAX_FILE = 5 * 1024 * 1024;
const ignored = new Set(['.git', 'node_modules', 'vendor', 'dist', 'build']);
function inside(root, file) {
  const rel = path.relative(root, file);
  return rel !== '' && !rel.startsWith('..' + path.sep) && rel !== '..' && !path.isAbsolute(rel);
}
async function openProject(file) {
  const real = await fs.realpath(file);
  if (!real.toLowerCase().endsWith('.project.json')) throw Error('Pilih file .project.json Rojo.');
  const stat = await fs.stat(real);
  if (!stat.isFile() || stat.size > MAX_FILE) throw Error('File proyek tidak valid atau terlalu besar.');
  const project = JSON.parse(await fs.readFile(real, 'utf8'));
  if (!project.name || !project.tree || typeof project.tree !== 'object') throw Error('Proyek harus memiliki name dan tree.');
  return { file: real, root: await fs.realpath(path.dirname(real)), name: String(project.name) };
}
async function filePath(project, rel) {
  if (!project || typeof rel !== 'string' || !rel.toLowerCase().endsWith('.luau')) throw Error('Pilih file .luau di proyek.');
  const resolved = await fs.realpath(path.resolve(project.root, rel));
  if (!inside(project.root, resolved)) throw Error('File berada di luar folder proyek.');
  const stat = await fs.stat(resolved);
  if (!stat.isFile() || stat.size > MAX_FILE) throw Error('File bukan file biasa atau lebih besar dari 5 MB.');
  return resolved;
}
async function listFiles(project) {
  if (!project) throw Error('Buka proyek terlebih dahulu.');
  const result = [];
  async function visit(dir) {
    for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
      if (entry.isSymbolicLink() || ignored.has(entry.name)) continue;
      const file = path.join(dir, entry.name);
      if (entry.isDirectory()) await visit(file);
      else if (entry.isFile() && entry.name.toLowerCase().endsWith('.luau')) result.push(path.relative(project.root, file));
      if (result.length > 10000) throw Error('Terlalu banyak file Luau (maksimum 10.000).');
    }
  }
  await visit(project.root);
  return result.sort((a, b) => a.localeCompare(b));
}
function hash(data) { return crypto.createHash('sha256').update(data).digest('hex'); }
async function readFile(project, rel) {
  const file = await filePath(project, rel);
  const bytes = await fs.readFile(file);
  return { text: bytes.toString('utf8'), hash: hash(bytes) };
}
async function saveFile(project, rel, text, expectedHash) {
  if (typeof text !== 'string' || Buffer.byteLength(text, 'utf8') > MAX_FILE) throw Error('Teks tidak valid atau lebih besar dari 5 MB.');
  const file = await filePath(project, rel);
  const original = await fs.readFile(file);
  if (hash(original) !== expectedHash) throw Error('File berubah di luar editor. Salin perubahan Anda, lalu buka ulang file.');
  // Write in place so permissions and Rojo watchers are preserved.
  await fs.writeFile(file, text, 'utf8');
  return { hash: hash(Buffer.from(text, 'utf8')) };
}
module.exports = { openProject, listFiles, filePath, readFile, saveFile };
