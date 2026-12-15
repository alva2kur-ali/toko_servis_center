const APPS_SCRIPT_URL = (typeof TOKO_CONFIG !== 'undefined' && TOKO_CONFIG.appsScriptUrl) || 'https://script.google.com/macros/s/AKfycbzBChC7hPC6OCQPEDbnAreVXEEE78hXT9aFd9R3ZS07aIZRqtjut1l8_VUDz7th-WLw/exec';
const ADMIN_WA_NUMBER = (typeof TOKO_CONFIG !== 'undefined' && TOKO_CONFIG.adminWa) || '6281394119545';
const NAMA_TOKO = (typeof TOKO_CONFIG !== 'undefined' && TOKO_CONFIG.namaToko) || 'TOKO SERVIS CENTER';

const SAMPLE_DATA = [
  { id: 'SPR-001', nama: 'SSD NVMe 512GB Gen3', kategori: 'Storage & RAM', tipe: 'Produk', harga: 585000, stok: 7, gambar: 'https://placehold.co/400x400/0f172a/34d399?text=SSD+NVMe+512GB', deskripsi: 'Kecepatan baca tinggi untuk upgrade laptop harian maupun kerja berat.', badge: 'Terlaris' },
  { id: 'SPR-002', nama: 'RAM DDR4 8GB 3200MHz SODIMM', kategori: 'Storage & RAM', tipe: 'Produk', harga: 295000, stok: 10, gambar: 'https://placehold.co/400x400/0f172a/34d399?text=RAM+DDR4+8GB', deskripsi: 'Solusi anti lemot saat buka banyak tab dan aplikasi.', badge: 'Ready' },
  { id: 'SPR-003', nama: 'Baterai Laptop Original / OEM', kategori: 'Sparepart Laptop', tipe: 'Produk', harga: 275000, stok: 6, gambar: 'https://placehold.co/400x400/0f172a/34d399?text=Baterai+Laptop', deskripsi: 'Kapasitas stabil, sertakan seri laptop saat konfirmasi.', badge: 'Bergaransi' },
  { id: 'SPR-004', nama: 'Tinta Refill Printer 1 Set (4 Warna)', kategori: 'Sparepart Printer', tipe: 'Produk', harga: 135000, stok: 14, gambar: 'https://placehold.co/400x400/0f172a/34d399?text=Tinta+Printer', deskripsi: 'Warna tajam dan aman untuk head printer inkjet.', badge: 'Hemat' },
  { id: 'SRV-001', nama: 'Servis Cleaning Fan + Ganti Thermal Paste', kategori: 'Servis Laptop', tipe: 'Jasa', harga: 100000, stok: 999, gambar: 'https://placehold.co/400x400/082f49/38bdf8?text=Servis+Laptop', deskripsi: 'Atasi overheat, kipas berisik, dan mati mendadak.', badge: 'Bisa Ditunggu' },
  { id: 'SRV-002', nama: 'Perbaikan Engsel & Casing Laptop', kategori: 'Servis Laptop', tipe: 'Jasa', harga: 175000, stok: 999, gambar: 'https://placehold.co/400x400/082f49/38bdf8?text=Servis+Engsel', deskripsi: 'Perkuatan dudukan engsel agar casing tidak terangkat.', badge: 'Bergaransi' },
  { id: 'SRV-003', nama: 'Servis Printer (Head Buntu / Paper Jam / Blink)', kategori: 'Servis Printer', tipe: 'Jasa', harga: 85000, stok: 999, gambar: 'https://placehold.co/400x400/1e1b4b/facc15?text=Servis+Printer', deskripsi: 'Pembersihan head, roller penarik kertas, dan reset error.', badge: 'Toko & Jemput' }
];

let katalogData = [];
let cart = [];
let activeTipe = 'Semua';
let activeKategori = 'Semua';

function formatRupiah(angka) {
  return 'Rp ' + Number(angka || 0).toLocaleString('id-ID');
}

function showToast(pesan, type = 'success') {
  const container = document.getElementById('toastContainer');
  const el = document.createElement('div');
  const styleClass = type === 'error'
    ? 'bg-red-600 text-white border-red-400/40'
    : 'bg-slate-900 text-emerald-300 border-emerald-400/40';

  el.className = `px-4 py-2.5 rounded-xl border shadow-xl text-xs sm:text-sm font-semibold flex items-center gap-2 transition ${styleClass}`;
  el.innerHTML = `<i class="fa-solid ${type === 'error' ? 'fa-circle-exclamation' : 'fa-circle-check'}"></i><span>${pesan}</span>`;
  container.appendChild(el);

  setTimeout(() => {
    el.style.opacity = '0';
    setTimeout(() => el.remove(), 250);
  }, 2800);
}

function initBranding() {
  if (typeof TOKO_CONFIG !== 'undefined') {
    document.querySelectorAll('[data-store-name]').forEach(el => { el.textContent = TOKO_CONFIG.namaToko; });
    document.querySelectorAll('[data-store-tagline]').forEach(el => { el.textContent = TOKO_CONFIG.tagline; });
    document.title = `${TOKO_CONFIG.namaToko} — ${TOKO_CONFIG.tagline}`;
  }
  const waBtn = document.getElementById('waHeroBtn');
  if (waBtn) {
    const teks = `Halo *${NAMA_TOKO}*, saya ingin bertanya tentang sparepart / servis laptop atau printer.`;
    waBtn.href = `https://wa.me/${ADMIN_WA_NUMBER}?text=${encodeURIComponent(teks)}`;
  }
}

async function fetchKatalog(forceRefresh = false) {
  const grid = document.getElementById('katalogGrid');
  grid.innerHTML = Array.from({ length: 4 }, () =>
    `<div class="bg-white rounded-2xl border border-slate-200 p-3 h-72 animate-pulse"></div>`
  ).join('');

  if (!APPS_SCRIPT_URL || APPS_SCRIPT_URL.startsWith('https://script.google.com/macros/s/AKfycbzBChC7hPC6OCQPEDbnAreVXEEE78hXT9aFd9R3ZS07aIZRqtjut1l8_VUDz7th-WLw/exec')) {
    katalogData = SAMPLE_DATA;
    renderKategoriList();
    renderKatalog();
    return;
  }

  const cacheKey = 'katalog_cache_v2';
  if (!forceRefresh) {
    const cached = sessionStorage.getItem(cacheKey);
    if (cached) {
      katalogData = JSON.parse(cached);
      renderKategoriList();
      renderKatalog();
      return;
    }
  }

  try {
    const res = await fetch(`${https://script.google.com/macros/s/AKfycbzBChC7hPC6OCQPEDbnAreVXEEE78hXT9aFd9R3ZS07aIZRqtjut1l8_VUDz7th-WLw/exec}?action=katalog`);
    const json = await res.json();
    if (json.status !== 'success') throw new Error(json.message || 'Gagal memuat katalog.');
    katalogData = json.data || [];
    sessionStorage.setItem(cacheKey, JSON.stringify(katalogData));
    renderKategoriList();
    renderKatalog();
  } catch (err) {
    grid.innerHTML = `<div class="col-span-full bg-red-50 border border-red-200 text-red-700 rounded-2xl p-6 text-center text-sm">
      Gagal mengambil data dari Google Apps Script: ${err.message}
    </div>`;
  }
}

function selectTipe(tipe) {
  activeTipe = tipe;
  document.querySelectorAll('.tipe-btn').forEach(btn => {
    const isSelected = btn.dataset.tipe === tipe;
    btn.className = isSelected
      ? 'tipe-btn shrink-0 text-left px-3 py-2 rounded-xl text-sm font-bold bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 shadow-xs'
      : 'tipe-btn shrink-0 text-left px-3 py-2 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-100 transition';
  });
  renderKatalog();
}

function selectKategori(kat) {
  activeKategori = kat;
  renderKategoriList();
  renderKatalog();
}

function resetFilter() {
  activeTipe = 'Semua';
  activeKategori = 'Semua';
  document.getElementById('searchInput').value = '';
  document.getElementById('sortSelect').value = 'default';
  selectTipe('Semua');
  renderKategoriList();
  renderKatalog();
}

function renderKategoriList() {
  const uniqueCats = ['Semua', ...new Set(katalogData.map(item => String(item.kategori || '').trim()).filter(Boolean))];
  const ul = document.getElementById('kategoriList');
  ul.innerHTML = uniqueCats.map(kat => {
    const isActive = activeKategori === kat;
    return `
      <li class="shrink-0">
        <button
          onclick="selectKategori('${kat.replace(/'/g, "\\'")}')"
          class="w-full text-left px-3 py-1.5 rounded-xl text-sm transition ${isActive ? 'bg-slate-900 text-emerald-300 font-bold shadow-xs' : 'text-slate-600 hover:bg-slate-100'}"
        >
          ${kat}
        </button>
      </li>
    `;
  }).join('');
}

function renderKatalog() {
  const keyword = document.getElementById('searchInput').value.trim().toLowerCase();
  const sortOrder = document.getElementById('sortSelect').value;

  let list = katalogData.filter(item => {
    const itemTipe = String(item.tipe || 'Produk');
    const itemKat = String(item.kategori || '');
    const nama = String(item.nama || '').toLowerCase();
    const desk = String(item.deskripsi || '').toLowerCase();

    const matchTipe = activeTipe === 'Semua' || itemTipe.toLowerCase() === activeTipe.toLowerCase();
    const matchKat = activeKategori === 'Semua' || itemKat === activeKategori;
    const matchSearch = !keyword || nama.includes(keyword) || desk.includes(keyword);

    return matchTipe && matchKat && matchSearch;
  });

  if (sortOrder === 'asc') list.sort((a, b) => Number(a.harga) - Number(b.harga));
  if (sortOrder === 'desc') list.sort((a, b) => Number(b.harga) - Number(a.harga));

  document.getElementById('totalTampil').textContent = list.length;
  const parts = [];
  if (activeTipe !== 'Semua') parts.push(activeTipe);
  if (activeKategori !== 'Semua') parts.push(activeKategori);
  document.getElementById('filterSummary').textContent = parts.length ? parts.join(' • ') : '';

  const grid = document.getElementById('katalogGrid');
  if (!list.length) {
    grid.innerHTML = `<div class="col-span-full bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
      Tidak ada sparepart atau jasa servis yang cocok.
    </div>`;
    return;
  }

  grid.innerHTML = list.map(item => {
    const isJasa = String(item.tipe).toLowerCase() === 'jasa';
    const stok = Number(item.stok) || 0;
    const habis = !isJasa && stok <= 0;

    return `
      <article class="product-card bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-xs hover:shadow-xl hover:-translate-y-1 transition-all duration-200 flex flex-col">
        <div class="relative aspect-square bg-slate-100 overflow-hidden">
          <img
            src="${item.gambar || 'https://placehold.co/400x400/e2e8f0/475569?text=Sparepart'}"
            alt="${item.nama}"
            loading="lazy"
            class="product-img w-full h-full object-cover transition-transform duration-300"
          />
          ${item.badge ? `
            <span class="absolute top-2.5 left-2.5 text-[10px] font-extrabold px-2.5 py-0.5 rounded-full shadow ${isJasa ? 'bg-sky-500 text-slate-950' : 'bg-emerald-400 text-slate-950'}">
              ${item.badge}
            </span>
          ` : ''}
        </div>

        <div class="p-3.5 flex-1 flex flex-col justify-between">
          <div>
            <span class="text-[11px] font-semibold text-slate-400">${item.kategori || 'Umum'}</span>
            <h3 class="text-sm font-bold text-slate-800 line-clamp-2 mt-0.5">${item.nama}</h3>
            <p class="text-xs text-slate-500 line-clamp-2 mt-1">${item.deskripsi || ''}</p>
          </div>

          <div class="mt-3 pt-2.5 border-t border-slate-100">
            <div class="flex items-end justify-between gap-1 mb-2.5">
              <div>
                ${isJasa ? '<span class="block text-[10px] text-slate-400">Estimasi biaya</span>' : ''}
                <span class="text-sm font-black text-emerald-600">${formatRupiah(item.harga)}</span>
              </div>
              <span class="text-[11px] ${habis ? 'text-red-600 font-bold' : 'text-slate-400 font-medium'}">
                ${isJasa ? 'Servis' : (habis ? 'Habis' : `Stok: ${stok}`)}
              </span>
            </div>

            <button
              onclick="addToCart('${String(item.id).replace(/'/g, "\\'")}')"
              ${habis ? 'disabled' : ''}
              class="w-full py-2 rounded-xl text-xs font-bold transition ${habis ? 'bg-slate-200 text-slate-400 cursor-not-allowed' : 'bg-slate-900 hover:bg-gradient-to-r hover:from-emerald-600 hover:to-teal-600 text-white shadow-xs'}"
            >
              <i class="fa-solid ${isJasa ? 'fa-wrench' : 'fa-cart-plus'} mr-1"></i>
              ${isJasa ? 'Booking Servis' : 'Tambah'}
            </button>
          </div>
        </div>
      </article>
    `;
  }).join('');
}

function addToCart(id) {
  const item = katalogData.find(d => String(d.id) === String(id));
  if (!item) return;

  const isJasa = String(item.tipe).toLowerCase() === 'jasa';
  const stok = Number(item.stok) || 0;
  const existing = cart.find(c => String(c.id) === String(id));

  if (existing) {
    if (!isJasa && existing.qty >= stok) {
      showToast(`Stok "${item.nama}" maksimal ${stok} unit.`, 'error');
      return;
    }
    existing.qty += 1;
  } else {
    cart.push({ ...item, qty: 1 });
  }
  renderCart();
  showToast(`"${item.nama}" masuk keranjang.`);
}

function changeQty(id, delta) {
  const idx = cart.findIndex(c => String(c.id) === String(id));
  if (idx === -1) return;

  const item = cart[idx];
  const isJasa = String(item.tipe).toLowerCase() === 'jasa';
  const stok = Number(item.stok) || 0;
  const nextQty = item.qty + delta;

  if (nextQty <= 0) {
    cart.splice(idx, 1);
  } else if (!isJasa && nextQty > stok) {
    showToast(`Stok tersedia hanya ${stok} unit.`, 'error');
    return;
  } else {
    item.qty = nextQty;
  }
  renderCart();
}

function renderCart() {
  const totalQty = cart.reduce((acc, c) => acc + c.qty, 0);
  const subtotal = cart.reduce((acc, c) => acc + (Number(c.harga) * c.qty), 0);

  document.getElementById('cartBadge').textContent = totalQty;
  document.getElementById('cartSubtotal').textContent = formatRupiah(subtotal);

  const listEl = document.getElementById('cartList');
  if (!cart.length) {
    listEl.innerHTML = `<div class="text-center text-slate-400 text-sm py-12">Keranjang masih kosong.</div>`;
    return;
  }

  listEl.innerHTML = cart.map(c => `
    <div class="flex items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-xl p-3">
      <div class="min-w-0 flex-1">
        <p class="text-sm font-bold text-slate-800 truncate">${c.nama}</p>
        <p class="text-xs font-extrabold text-emerald-600">${formatRupiah(Number(c.harga) * c.qty)}</p>
      </div>
      <div class="flex items-center gap-1.5 shrink-0">
        <button type="button" onclick="changeQty('${String(c.id).replace(/'/g, "\\'")}', -1)" class="w-7 h-7 rounded-lg bg-slate-200 hover:bg-slate-300 font-bold text-xs">-</button>
        <span class="text-sm font-bold w-6 text-center">${c.qty}</span>
        <button type="button" onclick="changeQty('${String(c.id).replace(/'/g, "\\'")}', 1)" class="w-7 h-7 rounded-lg bg-slate-200 hover:bg-slate-300 font-bold text-xs">+</button>
      </div>
    </div>
  `).join('');
}

function toggleCart(open) {
  const drawer = document.getElementById('cartDrawer');
  if (open) drawer.classList.remove('hidden');
  else drawer.classList.add('hidden');
}

async function handleCheckout(e) {
  e.preventDefault();
  if (!cart.length) {
    showToast('Pilih minimal satu item terlebih dahulu.', 'error');
    return;
  }

  const nama = document.getElementById('namaPelanggan').value.trim();
  const wa = document.getElementById('noWaPelanggan').value.trim();
  const metode = document.getElementById('metodeLayanan').value;
  const catatan = document.getElementById('catatanKeluhan').value.trim();

  const btn = document.getElementById('submitOrderBtn');
  btn.disabled = true;
  btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin mr-1"></i> Memproses...`;

  let orderId = 'ORD-PREVIEW';
  let totalFinal = cart.reduce((acc, c) => acc + (Number(c.harga) * c.qty), 0);
  let ringkasan = cart.map(c => `${c.nama} (${c.qty}x)`).join('\n- ');
const dataNotaTerakhir = {
      id_order: orderId,
      tanggal: result.tanggal || new Date().toLocaleString('id-ID'),
      nama_pelanggan: nama,
      no_wa: wa,
      tipe_layanan: metode,
      detail_item: `- ${ringkasan}`,
      total_estimasi: totalFinal,
      keluhan_catatan: catatan || '-',
      status: 'Menunggu Konfirmasi'
    };

    window.open(`https://wa.me/${ADMIN_WA_NUMBER}?text=${encodeURIComponent(pesan)}`, '_blank');

    cart = [];
    renderCart();
    document.getElementById('checkoutForm').reset();
    toggleCart(false);
    await fetchKatalog(true);
    showToast(`Pesanan ${orderId} berhasil dicatat!`);

    if (typeof bukaCetakNota === 'function') {
      bukaCetakNota(dataNotaTerakhir, 'a4');
    }
  try {
    if (APPS_SCRIPT_URL && !APPS_SCRIPT_URL.startsWith('https://script.google.com/macros/s/AKfycbzBChC7hPC6OCQPEDbnAreVXEEE78hXT9aFd9R3ZS07aIZRqtjut1l8_VUDz7th-WLw/exec')) {
      const response = await fetch(APPS_SCRIPT_URL, {
        method: 'POST',
        body: JSON.stringify({
          action: 'checkout',
          nama,
          wa,
          metode,
          catatan,
          items: cart.map(c => ({ id: c.id, qty: c.qty }))
        })
      });
      const result = await response.json();
      if (result.status !== 'success') throw new Error(result.message || 'Gagal mencatat pesanan.');

      orderId = result.id_order;
      totalFinal = result.total;
      ringkasan = result.ringkasan;
      sessionStorage.removeItem('katalog_cache_v2');
    }

    const pesan =
      `Halo *${NAMA_TOKO}*, saya mau konfirmasi pesanan/booking:\n\n` +
      `*ID Order:* ${orderId}\n` +
      `*Nama:* ${nama}\n` +
      `*No. WA:* ${wa}\n` +
      `*Layanan:* ${metode}\n\n` +
      `*Detail Item / Servis:*\n- ${ringkasan}\n\n` +
      `*Estimasi Total:* ${formatRupiah(totalFinal)}\n` +
      `*Catatan / Keluhan:* ${catatan || '-'}`;

    window.open(`https://wa.me/${ADMIN_WA_NUMBER}?text=${encodeURIComponent(pesan)}`, '_blank');

    cart = [];
    renderCart();
    document.getElementById('checkoutForm').reset();
    toggleCart(false);
    await fetchKatalog(true);
    showToast(`Pesanan ${orderId} berhasil dicatat!`);
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    btn.disabled = false;
    btn.innerHTML = `<i class="fa-brands fa-whatsapp text-base"></i> Simpan Pesanan & Kirim ke WA`;
  }
}

// Fitur Hubungi Penjual & Cek Balasan
function toggleMessageModal(open) {
  const modal = document.getElementById('messageModal');
  if (open) modal.classList.remove('hidden');
  else modal.classList.add('hidden');
}

async function handleKirimPesan(e) {
  e.preventDefault();
  const nama = document.getElementById('pesanNama').value.trim();
  const wa = document.getElementById('pesanWa').value.trim();
  const subjek = document.getElementById('pesanSubjek').value.trim() || 'Konsultasi Produk & Servis';
  const pesan = document.getElementById('pesanIsi').value.trim();

  const btn = document.getElementById('btnKirimPesan');
  btn.disabled = true;
  btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin mr-1"></i> Mengirim...`;

  try {
    if (!APPS_SCRIPT_URL || APPS_SCRIPT_URL.startsWith('https://script.google.com/macros/s/AKfycbzBChC7hPC6OCQPEDbnAreVXEEE78hXT9aFd9R3ZS07aIZRqtjut1l8_VUDz7th-WLw/exec')) {
      throw new Error('Isi appsScriptUrl di config.js terlebih dahulu agar pesan tersimpan ke Google Sheets.');
    }

    const res = await fetch(https://script.google.com/macros/s/AKfycbzBChC7hPC6OCQPEDbnAreVXEEE78hXT9aFd9R3ZS07aIZRqtjut1l8_VUDz7th-WLw/exec, {
      method: 'POST',
      body: JSON.stringify({
        action: 'kirim_pesan',
        nama,
        wa,
        subjek,
        pesan
      })
    });
    const json = await res.json();
    if (json.status !== 'success') throw new Error(json.message || 'Gagal mengirim pesan.');

    document.getElementById('lastMessageIdInfo').textContent = `Terkirim! ID Pesan Anda: ${json.id_pesan} (simpan untuk cek balasan)`;
    document.getElementById('cekPesanInput').value = json.id_pesan;
    document.getElementById('pesanIsi').value = '';
    showToast(`Pesan terkirim (${json.id_pesan})`);
    await cekBalasanPesan();
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    btn.disabled = false;
    btn.innerHTML = `<i class="fa-solid fa-paper-plane mr-1"></i> Kirim Pesan`;
  }
}

async function cekBalasanPesan() {
  const q = document.getElementById('cekPesanInput').value.trim();
  const box = document.getElementById('hasilBalasanList');

  if (!q) {
    box.innerHTML = `<p class="text-xs text-red-500">Masukkan ID Pesan atau No. WA terlebih dahulu.</p>`;
    return;
  }
  if (!APPS_SCRIPT_URL || APPS_SCRIPT_URL.startsWith('https://script.google.com/macros/s/AKfycbzBChC7hPC6OCQPEDbnAreVXEEE78hXT9aFd9R3ZS07aIZRqtjut1l8_VUDz7th-WLw/exec')) {
    box.innerHTML = `<p class="text-xs text-amber-600">Atur appsScriptUrl di config.js untuk memuat data pesan.</p>`;
    return;
  }

  box.innerHTML = `<p class="text-xs text-slate-400"><i class="fa-solid fa-spinner fa-spin mr-1"></i> Mencari pesan...</p>`;

  try {
    const res = await fetch(`${APPS_SCRIPT_URL}?action=cek_pesan&q=${encodeURIComponent(q)}`);
    const json = await res.json();
    if (json.status !== 'success') throw new Error(json.message);

    const list = json.data || [];
    if (!list.length) {
      box.innerHTML = `<div class="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-500">Pesan tidak ditemukan.</div>`;
      return;
    }

    box.innerHTML = list.map(m => {
      const sudahDibalas = Boolean(m.balasan_penjual && m.balasan_penjual.trim() !== '');
      return `
        <div class="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <span class="text-xs font-extrabold text-slate-800">${m.id_pesan} • ${m.subjek}</span>
            <span class="text-[11px] font-bold px-2.5 py-0.5 rounded-full ${sudahDibalas ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}">
              ${sudahDibalas ? 'Sudah Dibalas' : 'Menunggu Balasan'}
            </span>
          </div>
          <p class="text-xs text-slate-400">Dari: <strong>${m.nama_pengirim}</strong> (${m.tanggal})</p>
          <p class="text-sm text-slate-700 bg-white p-2.5 rounded-lg border border-slate-100">${m.pesan}</p>
          ${sudahDibalas ? `
            <div class="bg-emerald-50 border border-emerald-200 rounded-lg p-2.5">
              <p class="text-[11px] font-bold text-emerald-800 mb-0.5">
                <i class="fa-solid fa-reply mr-1"></i> Balasan Penjual (${m.tanggal_balas || 'Admin'}):
              </p>
              <p class="text-sm text-emerald-950">${m.balasan_penjual}</p>
            </div>
          ` : ''}
        </div>
      `;
    }).join('');
  } catch (err) {
    box.innerHTML = `<p class="text-xs text-red-600">Error: ${err.message}</p>`;
  }
}

initBranding();
renderCart();
fetchKatalog();
