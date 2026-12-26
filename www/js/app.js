/* ScanHarga — logika aplikasi (tanpa framework, jalan offline di APK) */
(function () {
  "use strict";
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));

  const LS_USER = "scanharga_user_products_v1";
  const LS_HISTORY = "scanharga_history_v1";

  function loadJSON(key, fallback) {
    try { const v = JSON.parse(localStorage.getItem(key)); return Array.isArray(v) ? v : fallback; }
    catch (e) { return fallback; }
  }
  function saveJSON(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {} }

  let userProducts = loadJSON(LS_USER, []);
  let history = loadJSON(LS_HISTORY, []);

  const fmtRp = (n) => (n == null || isNaN(n)) ? "—" : "Rp" + Math.round(Number(n)).toLocaleString("id-ID");
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function allProducts() {
    const userCodes = new Set(userProducts.map((p) => p.barcode).filter(Boolean));
    return userProducts.concat(window.SEED_PRODUCTS.filter((p) => !userCodes.has(p.barcode)));
  }
  function findByBarcode(code) {
    return allProducts().find((p) => p.barcode === code) || null;
  }
  function cheapest(p) {
    if (!p || !p.stores || !p.stores.length) return p ? p.hargaAsli : null;
    return Math.min.apply(null, p.stores.map((s) => s.price));
  }
  function hematPct(p) {
    const m = cheapest(p);
    if (!p || !p.hargaAsli || m == null || m >= p.hargaAsli) return 0;
    return Math.round(((p.hargaAsli - m) / p.hargaAsli) * 100);
  }

  /* ---------- Toast ---------- */
  let toastTimer = null;
  function toast(msg) {
    const t = $("#toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("show"), 2600);
  }

  /* ---------- Tab navigation ---------- */
  function switchTab(panelId) {
    $$(".nav-btn").forEach((b) => b.classList.toggle("active", b.dataset.target === panelId));
    $$(".panel").forEach((p) => p.classList.toggle("active", p.id === panelId));
    if (panelId !== "panel-scan") stopScan();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  $$(".nav-btn").forEach((b) => b.addEventListener("click", () => switchTab(b.dataset.target)));

  /* ---------- Hasil ---------- */
  let currentProduct = null;

  const SOURCE_BADGE = {
    lokal: ["badge-local", "Database aplikasi"],
    user: ["badge-user", "Data koleksimu"],
    estimasi: ["badge-est", "Estimasi — cek & simpan harga aslinya"],
    unknown: ["badge-est", "Belum ada data harga"]
  };

  function storeRows(p) {
    if (!p.stores || !p.stores.length) return '<p class="hint">Belum ada harga toko tercatat untuk barang ini.</p>';
    const max = Math.max.apply(null, p.stores.map((s) => s.price));
    const min = cheapest(p);
    return p.stores.map((s) => {
      const pct = max > 0 ? Math.max(6, Math.round((s.price / max) * 100)) : 0;
      const best = s.price === min;
      return '<div class="store-row">' +
        '<div class="store-name">' + esc(s.name) + (best ? '<span class="best-tag">TERMURAH</span>' : "") + "</div>" +
        '<div class="bar-track"><div class="bar-fill' + (best ? " best" : "") + '" style="width:' + pct + '%"></div></div>' +
        '<div class="store-price">' + fmtRp(s.price) + "</div></div>";
    }).join("");
  }

  function showResult(p, source) {
    currentProduct = p;
    const badge = SOURCE_BADGE[source] || SOURCE_BADGE.lokal;
    const murah = cheapest(p);
    const hemat = hematPct(p);
    const hasHemat = p.hargaAsli && murah != null && murah < p.hargaAsli;
    const overAsli = p.hargaAsli && murah != null && murah > p.hargaAsli;
    const metaParts = [p.brand && p.brand !== "-" ? p.brand : "", p.unit || "", p.category && p.category !== "-" ? p.category : ""]
      .filter(Boolean).join(" • ");
    const initial = (p.name || "?").trim().charAt(0).toUpperCase() || "?";
    const thumb = p.image
      ? '<div class="thumb"><img src="' + esc(p.image) + '" alt="" onerror="this.parentNode.textContent=\'' + initial + '\'"></div>'
      : '<div class="thumb">' + esc(initial) + "</div>";
    const openAttr = (source === "estimasi" || source === "unknown") ? " open" : "";

    $("#resultWrap").innerHTML =
      '<article class="card result-card" id="resultCard">' +
        '<div class="result-top">' + thumb +
          "<div>" +
            '<h2 class="result-name">' + esc(p.name || "Barang") + "</h2>" +
            '<div class="result-meta">' + esc(metaParts) + "</div>" +
            '<div class="result-meta">Barcode <span class="barcode">' + esc(p.barcode || "-") + "</span></div>" +
            '<span class="badge ' + badge[0] + '">' + badge[1] + "</span>" +
          "</div>" +
        "</div>" +
        '<div class="price-grid">' +
          '<div class="price-box asli"><div class="label">Harga Asli</div><div class="value">' + fmtRp(p.hargaAsli) + "</div>" +
            (hasHemat ? '<span class="hemat">hemat ' + hemat + "%</span>" : "") + "</div>" +
          '<div class="price-box murah"><div class="label">Termurah Sekarang</div><div class="value">' + fmtRp(murah) + "</div>" +
            (hasHemat ? '<span class="hemat">di bawah harga asli</span>' : "") + "</div>" +
        "</div>" +
        (overAsli ? '<p class="warn-note">Harga termurah saat ini di atas harga asli. Tunggu promo atau cek toko lain.</p>' : "") +
        "<strong>Perbandingan harga antar toko</strong>" + storeRows(p) +
        '<details class="save-form"' + openAttr + ">" +
          "<summary><strong>Harga di tempatmu beda? Simpan pengamatanmu</strong></summary>" +
          "<p>Simpan harga asli &amp; termurah yang kamu lihat. Data ini disimpan di perangkatmu dan diprioritaskan pada scan berikutnya.</p>" +
          '<form id="savePriceForm" class="form" style="margin-bottom:2px">' +
            '<label>Nama barang<input id="sp_nama" class="input" required value="' + esc(p.name || "") + '"></label>' +
            '<div class="form-grid">' +
              '<label>Harga asli (Rp)<input id="sp_asli" class="input" type="number" min="0" step="1" required value="' + (p.hargaAsli || "") + '"></label>' +
              '<label>Harga termurah (Rp)<input id="sp_murah" class="input" type="number" min="0" step="1" value="' + (murah || "") + '"></label>' +
            "</div>" +
            '<label>Nama toko termurah<input id="sp_toko" class="input" placeholder="cth. Warung Bu Tini / Indomaret"></label>' +
            '<button class="btn btn-primary btn-block" type="submit">Simpan Harga Ini</button>' +
          "</form>" +
        "</details>" +
        '<div class="result-actions">' +
          '<button id="btnShare" class="btn btn-soft" type="button">Bagikan Hasil</button>' +
        "</div>" +
      "</article>";

    const card = $("#resultCard");
    if (card && card.scrollIntoView) { try { card.scrollIntoView({ behavior: "smooth", block: "start" }); } catch (e) {} }

    $("#savePriceForm").addEventListener("submit", (ev) => {
      ev.preventDefault();
      const nama = $("#sp_nama").value.trim();
      const asli = parseInt($("#sp_asli").value, 10);
      const murahVal = parseInt($("#sp_murah").value, 10);
      const toko = $("#sp_toko").value.trim() || "Toko saya";
      if (!nama || !asli) { toast("Isi nama dan harga asli dulu ya"); return; }
      const stores = (murahVal > 0)
        ? (currentProduct.stores && currentProduct.stores.length && source === "lokal"
            ? currentProduct.stores.filter((s) => s.name !== toko).concat([{ name: toko, price: murahVal }])
            : [{ name: toko, price: murahVal }])
        : (currentProduct.stores || []);
      upsertUserProduct({
        barcode: currentProduct.barcode || "",
        name: nama, brand: currentProduct.brand || "-", category: currentProduct.category || "-",
        unit: currentProduct.unit || "", image: currentProduct.image || "",
        hargaAsli: asli, stores: stores
      });
      const saved = findByBarcode(currentProduct.barcode) || currentProduct;
      showResult(saved, "user");
      toast("Harga tersimpan di Koleksi Saya");
      renderKoleksi(); renderSearch($("#searchInput").value);
    });

    $("#btnShare").addEventListener("click", async () => {
      const text = p.name + " — Harga asli: " + fmtRp(p.hargaAsli) +
        " • Termurah: " + fmtRp(cheapest(p)) + " (via ScanHarga)";
      try {
        if (navigator.share) { await navigator.share({ title: "ScanHarga", text: text }); return; }
        throw new Error("no-share");
      } catch (e) {
        try { await navigator.clipboard.writeText(text); toast("Hasil disalin ke clipboard"); }
        catch (e2) { toast("Tidak bisa membagikan di perangkat ini"); }
      }
    });
  }

  function upsertUserProduct(prod) {
    const idx = prod.barcode
      ? userProducts.findIndex((x) => x.barcode === prod.barcode)
      : userProducts.findIndex((x) => !x.barcode && x.name.toLowerCase() === prod.name.toLowerCase());
    if (idx >= 0) userProducts[idx] = prod; else userProducts.unshift(prod);
    saveJSON(LS_USER, userProducts);
  }

  /* ---------- Riwayat ---------- */
  function addHistory(p) {
    history.unshift({
      barcode: p.barcode || "", name: p.name || "Barang",
      hargaAsli: p.hargaAsli || null, termurah: cheapest(p),
      at: new Date().toISOString()
    });
    history = history.slice(0, 50);
    saveJSON(LS_HISTORY, history);
    renderHistory(); renderKoleksi();
  }

  const HISTORY_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>';
  const fmtDate = (iso) => {
    try { return new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(iso)); }
    catch (e) { return ""; }
  };

  function renderHistory() {
    const box = $("#historyList");
    if (!history.length) {
      box.innerHTML = '<div class="empty">' + HISTORY_ICON + "<br>Belum ada riwayat. Hasil scan kamu akan muncul di sini.</div>";
      return;
    }
    box.innerHTML = history.map((h, i) =>
      '<button class="list-item" type="button" data-history-idx="' + i + '">' +
        '<div class="mini-thumb">' + esc((h.name || "?").charAt(0).toUpperCase()) + "</div>" +
        '<div class="list-main"><div class="list-name">' + esc(h.name) + "</div>" +
          '<div class="list-meta">' + esc(h.barcode || "-") + " • " + fmtDate(h.at) + "</div></div>" +
        '<div class="list-price"><div class="asli">' + fmtRp(h.hargaAsli) + '</div><div class="murah">' + fmtRp(h.termurah) + "</div></div>" +
      "</button>"
    ).join("");
    $$("[data-history-idx]", box).forEach((el) =>
      el.addEventListener("click", () => {
        const h = history[Number(el.dataset.historyIdx)];
        if (h && h.barcode) { switchTab("panel-scan"); lookupBarcode(h.barcode); }
      }));
  }
  $("#btnClearHistory").addEventListener("click", () => {
    history = []; saveJSON(LS_HISTORY, history); renderHistory(); renderKoleksi();
    toast("Riwayat dihapus");
  });

  /* ---------- Lookup barcode ---------- */
  function normalizeCode(raw) {
    const t = String(raw || "").trim();
    const digits = t.replace(/\D/g, "");
    return digits.length >= 8 ? digits : t;
  }
  function setStatus(msg, isError) {
    const el = $("#scanStatus");
    el.textContent = msg || "";
    el.classList.toggle("error", !!isError);
  }

  async function lookupBarcode(raw) {
    const code = normalizeCode(raw);
    if (!code) { setStatus("Kode kosong. Coba lagi ya.", true); return; }
    setStatus("Mengecek harga untuk " + code + " ...");
    const local = findByBarcode(code);
    if (local) {
      const isUser = userProducts.some((u) => u.barcode === code);
      if (navigator.vibrate) navigator.vibrate(120);
      showResult(local, isUser ? "user" : "lokal");
      addHistory(local);
      setStatus("Ketemu: " + local.name);
      return;
    }
    /* Belum ada di database lokal → coba Open Food Facts (butuh internet) */
    const off = await fetchOpenFoodFacts(code);
    if (off) {
      showResult(off, "estimasi");
      addHistory(off);
      setStatus("Produk ditemukan dari database terbuka. Harga masih estimasi — simpan harga aslinya di bawah.");
      return;
    }
    const unknown = { barcode: code, name: "Barang tidak dikenal", brand: "-", category: "-", unit: "", hargaAsli: null, stores: [] };
    showResult(unknown, "unknown");
    addHistory(unknown);
    setStatus("Barcode " + code + " belum ada di database. Isi nama & harga aslinya pada formulir di bawah.", true);
  }

  function estimateStores(code, base) {
    let sum = 0; for (const ch of code) if (/\d/.test(ch)) sum += Number(ch);
    const factors = [0.97, 1.0, 1.05, 0.94];
    const names = ["Indomaret", "Alfamart", "Warung", "Marketplace"];
    const round100 = (n) => Math.max(100, Math.round(n / 100) * 100);
    return factors.map((f, i) => ({ name: names[i], price: round100(base * f * (1 + ((sum + i * 3) % 5 - 2) / 100)) }));
  }

  async function fetchOpenFoodFacts(code) {
    if (!/^\d{8,14}$/.test(code)) return null;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 7000);
    try {
      const res = await fetch("https://world.openfoodfacts.org/api/v0/product/" + encodeURIComponent(code) + ".json", { signal: ctrl.signal });
      clearTimeout(timer);
      if (!res.ok) return null;
      const data = await res.json();
      if (!data || data.status !== 1 || !data.product) return null;
      const pr = data.product;
      const name = pr.product_name_id || pr.product_name || pr.generic_name_id || "Barang";
      const brand = (pr.brands || "").split(",")[0].trim() || "-";
      const catText = [name, brand, pr.categories || "", pr.category_id || ""].join(" ");
      const base = window.estimateHargaAsli(catText);
      return {
        barcode: code, name: name, brand: brand,
        category: (pr.categories || "").split(",").filter(Boolean).slice(-1)[0] || "-",
        unit: pr.quantity || pr.serving_size || "",
        image: pr.image_front_small_url || pr.image_small_url || "",
        hargaAsli: base, stores: estimateStores(code, base)
      };
    } catch (e) { clearTimeout(timer); return null; }
  }

  /* ---------- Scanner kamera (live) ---------- */
  let liveScanner = null, scanning = false;
  function setScannerUI(on) {
    $("#reader").hidden = !on;
    $("#scanPlaceholder").style.display = on ? "none" : "";
    $("#btnStartScan").hidden = on;
    $("#btnStopScan").hidden = !on;
  }
  async function startScan() {
    if (scanning) return;
    if (!window.Html5Qrcode) { setStatus("Library scanner belum termuat. Gunakan Foto Barcode atau ketik manual.", true); return; }
    setScannerUI(true);
    setStatus("Menyalakan kamera...");
    try {
      liveScanner = new Html5Qrcode("reader", { verbose: false });
      const formats = window.Html5QrcodeSupportedFormats;
      await liveScanner.start(
        { facingMode: "environment" },
        {
          fps: 10,
          qrbox: (vw, vh) => ({ width: Math.min(300, Math.floor(vw * 0.82)), height: Math.min(210, Math.floor(vh * 0.55)) }),
          formatsToSupport: formats ? [formats.EAN_13, formats.EAN_8, formats.UPC_A, formats.UPC_E, formats.CODE_128, formats.CODE_39, formats.QR_CODE] : undefined
        },
        (decodedText) => {
          stopScan();
          lookupBarcode(decodedText);
        },
        () => { /* abaikan error per-frame */ }
      );
      scanning = true;
      setStatus("Arahkan kamera ke barcode barang...");
    } catch (err) {
      scanning = false;
      setScannerUI(false);
      const name = (err && err.name) || "";
      if (name === "NotAllowedError" || /permission|denied/i.test(String(err))) {
        setStatus("Izin kamera ditolak. Izinkan akses kamera, atau pakai tombol Foto Barcode / ketik manual.", true);
      } else if (name === "NotFoundError" || /no camera|not found/i.test(String(err))) {
        setStatus("Kamera tidak ditemukan di perangkat ini. Pakai Foto Barcode atau ketik manual.", true);
      } else {
        setStatus("Kamera tidak bisa dibuka di halaman ini (di browser perlu HTTPS & izin kamera). Alternatif: Foto Barcode atau ketik manual.", true);
      }
    }
  }
  async function stopScan() {
    if (!scanning) { setScannerUI(false); return; }
    scanning = false;
    try { if (liveScanner) await liveScanner.stop(); } catch (e) {}
    try { if (liveScanner) liveScanner.clear(); } catch (e) {}
    liveScanner = null;
    setScannerUI(false);
  }
  $("#btnStartScan").addEventListener("click", startScan);
  $("#btnStopScan").addEventListener("click", () => { stopScan(); setStatus("Scan dihentikan."); });

  /* ---------- Scan dari foto/gambar ---------- */
  let decodeScanner = null;
  async function decodeImageFile(file) {
    if (!file) return;
    if (!window.Html5Qrcode) { setStatus("Library scanner belum termuat.", true); return; }
    setStatus("Membaca barcode dari gambar...");
    try {
      if (!document.getElementById("decodeTemp")) {
        const d = document.createElement("div"); d.id = "decodeTemp"; d.hidden = true; document.body.appendChild(d);
      }
      if (!decodeScanner) decodeScanner = new Html5Qrcode("decodeTemp", { verbose: false });
      const text = await decodeScanner.scanFile(file, false);
      lookupBarcode(text);
    } catch (e) {
      setStatus("Barcode tidak terbaca dari gambar itu. Coba foto yang lebih terang, tegak, dan barcode memenuhi layar.", true);
      toast("Barcode tidak terbaca — coba lagi");
    }
  }
  $("#inputPhoto").addEventListener("change", (e) => { decodeImageFile(e.target.files[0]); e.target.value = ""; });
  $("#inputGallery").addEventListener("change", (e) => { decodeImageFile(e.target.files[0]); e.target.value = ""; });

  /* ---------- Manual ---------- */
  $("#btnManual").addEventListener("click", () => lookupBarcode($("#manualBarcode").value));
  $("#manualBarcode").addEventListener("keydown", (e) => { if (e.key === "Enter") lookupBarcode(e.target.value); });

  /* ---------- Contoh cepat ---------- */
  function renderChips() {
    const picks = window.SEED_PRODUCTS.slice(0, 4);
    $("#contohChips").innerHTML = picks.map((p) =>
      '<button class="chip" type="button" data-barcode="' + esc(p.barcode) + '">' + esc(p.name) + " • " + fmtRp(p.hargaAsli) + "</button>"
    ).join("");
    $$("#contohChips .chip").forEach((c) => c.addEventListener("click", () => lookupBarcode(c.dataset.barcode)));
  }

  /* ---------- Cari ---------- */
  function productListItem(p, tagAttr) {
    const initial = (p.name || "?").charAt(0).toUpperCase();
    return '<button class="list-item" type="button" ' + tagAttr + ">" +
      '<div class="mini-thumb">' + (p.image ? '<img src="' + esc(p.image) + '" alt="" onerror="this.parentNode.textContent=\'' + initial + '\'">' : esc(initial)) + "</div>" +
      '<div class="list-main"><div class="list-name">' + esc(p.name) + "</div>" +
        '<div class="list-meta">' + esc([p.brand !== "-" ? p.brand : "", p.category !== "-" ? p.category : ""].filter(Boolean).join(" • ") || p.barcode || "") + "</div></div>" +
      '<div class="list-price"><div class="asli">' + fmtRp(p.hargaAsli) + '</div><div class="murah">termurah ' + fmtRp(cheapest(p)) + "</div></div>" +
    "</button>";
  }
  function renderSearch(q) {
    const query = String(q || "").trim().toLowerCase();
    const all = allProducts();
    const results = query
      ? all.filter((p) => [p.name, p.brand, p.category, p.barcode, p.unit].join(" ").toLowerCase().includes(query))
      : all;
    $("#searchMeta").textContent = query
      ? results.length + " barang cocok dengan \"" + q + "\""
      : "Semua barang (" + results.length + ") — ketuk untuk lihat harga";
    const box = $("#searchResults");
    if (!results.length) {
      box.innerHTML = '<div class="empty">Tidak ada barang yang cocok.<br>Scan barcode-nya untuk mencari harga, atau tambahkan manual di tab Koleksi.</div>';
      return;
    }
    box.innerHTML = results.slice(0, 40).map((p, i) => productListItem(p, 'data-search-idx="' + i + '"')).join("");
    const shown = results.slice(0, 40);
    $$("[data-search-idx]", box).forEach((el) => el.addEventListener("click", () => {
      const p = shown[Number(el.dataset.searchIdx)];
      const isUser = userProducts.some((u) => u.barcode && u.barcode === p.barcode);
      switchTab("panel-scan");
      showResult(p, isUser ? "user" : "lokal");
      addHistory(p);
    }));
  }
  $("#searchInput").addEventListener("input", (e) => renderSearch(e.target.value));

  /* ---------- Koleksi ---------- */
  const TRASH_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2m3 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/></svg>';
  function renderKoleksi() {
    const withHemat = userProducts.filter((p) => hematPct(p) > 0);
    const avgHemat = withHemat.length ? Math.round(withHemat.reduce((a, p) => a + hematPct(p), 0) / withHemat.length) : 0;
    $("#statsRow").innerHTML =
      '<div class="stat"><div class="num">' + userProducts.length + '</div><div class="lbl">Barang tersimpan</div></div>' +
      '<div class="stat"><div class="num">' + avgHemat + '%</div><div class="lbl">Rata-rata hemat vs harga asli</div></div>' +
      '<div class="stat"><div class="num">' + history.length + '</div><div class="lbl">Total scan</div></div>';

    const box = $("#userList");
    if (!userProducts.length) {
      box.innerHTML = '<div class="empty">Belum ada barang tersimpan.<br>Tambah manual lewat tombol di atas, atau simpan hasil scan.</div>';
      return;
    }
    box.innerHTML = userProducts.map((p, i) =>
      '<div class="list-item" style="cursor:default">' +
        '<div class="mini-thumb">' + esc((p.name || "?").charAt(0).toUpperCase()) + "</div>" +
        '<div class="list-main"><div class="list-name">' + esc(p.name) + "</div>" +
          '<div class="list-meta">Asli ' + fmtRp(p.hargaAsli) + " • " + esc(p.barcode || "tanpa barcode") + "</div></div>" +
        '<div class="list-price"><div class="murah" style="font-size:14px">' + fmtRp(cheapest(p)) + "</div></div>" +
        '<button class="icon-btn" type="button" data-del-idx="' + i + '" aria-label="Hapus ' + esc(p.name) + '">' + TRASH_ICON + "</button>" +
      "</div>"
    ).join("");
    $$("[data-del-idx]", box).forEach((el) => el.addEventListener("click", () => {
      const removed = userProducts.splice(Number(el.dataset.delIdx), 1)[0];
      saveJSON(LS_USER, userProducts);
      renderKoleksi(); renderSearch($("#searchInput").value);
      toast("Dihapus: " + (removed ? removed.name : ""));
    }));
  }

  $("#btnToggleAddForm").addEventListener("click", () => {
    const f = $("#addForm");
    f.hidden = !f.hidden;
    $("#btnToggleAddForm").textContent = f.hidden ? "+ Tambah" : "Tutup";
    if (!f.hidden) $("#f_nama").focus();
  });
  $("#addForm").addEventListener("submit", (ev) => {
    ev.preventDefault();
    const nama = $("#f_nama").value.trim();
    const asli = parseInt($("#f_asli").value, 10);
    const murah = parseInt($("#f_murah").value, 10);
    if (!nama || !asli) { toast("Isi nama dan harga asli dulu ya"); return; }
    const toko = $("#f_toko").value.trim() || "Toko saya";
    upsertUserProduct({
      barcode: normalizeCode($("#f_barcode").value),
      name: nama, brand: $("#f_brand").value.trim() || "-", category: "-",
      unit: $("#f_unit").value.trim(), image: "", hargaAsli: asli,
      stores: murah > 0 ? [{ name: toko, price: murah }] : []
    });
    ev.target.reset(); $("#addForm").hidden = true; $("#btnToggleAddForm").textContent = "+ Tambah";
    renderKoleksi(); renderSearch($("#searchInput").value);
    toast("Tersimpan di Koleksi Saya");
  });

  /* ---------- Init ---------- */
  renderChips();
  renderSearch("");
  renderHistory();
  renderKoleksi();
})();
