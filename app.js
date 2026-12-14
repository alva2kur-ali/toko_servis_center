// ==========================================
// KONFIGURASI UTAMA (GANTI SESUAI TOKO ANDA)
// ==========================================
const APPS_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbwAEKZhzWJT31rtyIMcnvttx45zmEwjh8F7ABldpaBtIyiEQTumBfuIVC_VJxEyZSFp/exec';
const ADMIN_WA_NUMBER = '6281394119545'; // Format internasional tanpa '+' atau spasi
const NAMA_TOKO = 'TechPart & Servis';

const SAMPLE_DATA = [
  { id: 'SPR-001', nama: 'SSD NVMe 512GB Gen3', kategori: 'Storage & RAM', tipe: 'Produk', harga: 585000, stok: 7, gambar: 'https://placehold.co/400x400/1e293b/34d399?text=SSD+NVMe+512GB', deskripsi: 'Kecepatan baca tinggi, cocok upgrade laptop lama maupun baru.', badge: 'Terlaris' },
  { id: 'SPR-002', nama: 'RAM DDR4 8GB 3200MHz SODIMM', kategori: 'Storage & RAM', tipe: 'Produk', harga: 295000, stok: 10, gambar: 'https://placehold.co/400x400/1e293b/34d399?text=RAM+DDR4+8GB', deskripsi: 'Mendukung multitasking dan aplikasi perkantoran/desain.', badge: 'Ready' },
  { id: 'SPR-003', nama: 'Keyboard Laptop Universal / Seri Populer', kategori: 'Sparepart Laptop', tipe: 'Produk', harga: 165000, stok: 5, gambar: 'https://placehold.co/400x400/1e293b/34d399?text=Keyboard+Laptop', deskripsi: 'Cek tipe seri laptop Anda sebelum order.', badge: 'Garansi' },
  { id: 'SPR-004', nama: 'Tinta Refill Printer 1 Set (4 Botol)', kategori: 'Sparepart Printer', tipe: 'Produk', harga: 140000, stok: 15, gambar: 'https://placehold.co/400x400/1e293b/34d399?text=Tinta+Printer', deskripsi: 'Hasil cetak tajam, aman untuk head printer.', badge: 'Hemat' },
  { id: 'SRV-001', nama: 'Servis Cleaning Fan + Ganti Thermal Paste', kategori: 'Servis Laptop', tipe: 'Jasa', harga: 100000, stok: 999, gambar: 'https://placehold.co/400x400/0f172a/38bdf8?text=Servis+Laptop', deskripsi: 'Mengatasi laptop cepat panas, mati mendadak, atau kipas bising.', badge: 'Bisa Ditunggu' },
  { id: 'SRV-002', nama: 'Perbaikan Engsel & Casing Laptop', kategori: 'Servis Laptop', tipe: 'Jasa', harga: 175000, stok: 999, gambar: 'https://placehold.co/400x400/0f172a/38bdf8?text=Perbaikan+Engsel', deskripsi: 'Perkuatan dudukan baut engsel agar layar tidak mudah patah.', badge: 'Bergaransi' },
  { id: 'SRV-003', nama: 'Servis Printer (Head Buntu / Paper Jam / Blink)', kategori: 'Servis Printer', tipe: 'Jasa', harga: 85000, stok: 999, gambar: 'https://placehold.co/400x400/0f172a/fbbf24?text=Servis+Printer', deskripsi: 'Pembersihan jalur tinta, roller penarik kertas, dan pengecekan error.', badge: 'Toko & Jemput' }
];

let katalogData = [];
let cart = [];
let activeTipe = 'Semua';
let activeKategori = 'Semua';

function formatRupiah(angka) {
  return 'Rp ' + Number(angka || 0).toLocaleString('id-ID');
}

function initWaConsultLink() {
  const btn = document.getElementById('waKonsultasiBtn');
  const teks = `Halo *${NAMA_TOKO}*, saya ingin konsultasi mengenai sparepart / servis laptop atau printer.`;
  btn.href = `https://wa.me/${ADMIN_WA_NUMBER}?text=${encodeURIComponent(teks)}`;
}

async function fetchKatalog(forceRefresh = false) {
  const grid = document.getElementById('katalogGrid');
  grid.innerHTML = Array.from({ length: 4 }, () =>
    `<div class="bg-white rounded-xl border border-slate-200 p-3 h-64 animate-pulse"></div>`
  ).join('');

  if (!APPS_SCRIPT_URL || APPS_SCRIPT_URL.startsWith('MASUKKAN_URL')) {
    katalogData = SAMPLE_DATA;
    renderKategoriList();
    renderKatalog();
    return;
  }

  const cacheKey = 'katalog_cache_v1';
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
    const res = await fetch(APPS_SCRIPT_URL);
    const json = await res.json();
    if (json.status !== 'success') throw new Error(json.message || 'Gagal memuat katalog.');
    katalogData = json.data || [];
    sessionStorage.setItem(cacheKey, JSON.stringify(katalogData));
    renderKategoriList();
    renderKatalog();
  } catch (err) {
    grid.innerHTML = `<div class="col-span-full bg-red-50 border border-red-200 text-red-700 rounded-xl p-6 text-center text-sm">
      Gagal mengambil data dari Google Apps Script: ${err.message}
    </div>`;
  }
}

function selectTipe(tipe) {
  activeTipe = tipe;
  document.querySelectorAll('.tipe-btn').forEach(btn => {
    const isSelected = btn.dataset.tipe === tipe;
    btn.className = isSelected
      ? 'tipe-btn shrink-0 text-left px-3 py-2 rounded-lg text-sm font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200'
      : 'tipe-btn shrink-0 text-left px-3 py-2 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-50';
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
          class="w-full text-left px-3 py-1.5 rounded-lg text-sm transition ${isActive ? 'bg-slate-900 text-white font-semibold' : 'text-slate-600 hover:bg-slate-100'}"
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
  const summaryParts = [];
  if (activeTipe !== 'Semua') summaryParts.push(activeTipe);
  if (activeKategori !== 'Semua') summaryParts.push(activeKategori);
  document.getElementById('filterSummary').textContent = summaryParts.length ? `Filter: ${summaryParts.join(' • ')}` : '';

  const grid = document.getElementById('katalogGrid');
  if (!list.length) {
    grid.innerHTML = `<div class="col-span-full bg-white rounded-xl border border-slate-200 p-10 text-center text-sm text-slate-500">
      Tidak ada sparepart atau layanan yang sesuai dengan filter.
    </div>`;
    return;
  }

  grid.innerHTML = list.map(item => {
    const isJasa = String(item.tipe).toLowerCase() === 'jasa';
    const stok = Number(item.stok) || 0;
    const habis = !isJasa && stok <= 0;

    return `
      <article class="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-md transition flex flex-col">
        <div class="relative aspect-square bg-slate-100">
          <img
            src="${item.gambar || 'https://placehold.co/400x400/e2e8f0/475569?text=Foto+Produk'}"
            alt="${item.nama}"
            loading="lazy"
            class="w-full h-full object-cover"
          />
          ${item.badge ? `
            <span class="absolute top-2 left-2 text-[10px] font-bold px-2 py-0.5 rounded ${isJasa ? 'bg-sky-600 text-white' : 'bg-emerald-500 text-slate-950'}">
              ${item.badge}
            </span>
          ` : ''}
        </div>

        <div class="p-3 flex-1 flex flex-col justify-between">
          <div>
            <p class="text-[11px] font-medium text-slate-400">${item.kategori || 'Umum'}</p>
            <h3 class="text-sm font-bold text-slate-800 line-clamp-2 mt-0.5">${item.nama}</h3>
            <p class="text-xs text-slate-500 line-clamp-2 mt-1">${item.deskripsi || ''}</p>
          </div>

          <div class="mt-3 pt-2 border-t border-slate-100">
            <div class="flex items-end justify-between gap-1 mb-2">
              <div>
                ${isJasa ? '<span class="block text-[10px] text-slate-400">Estimasi biaya</span>' : ''}
                <span class="text-sm font-extrabold text-emerald-600">${formatRupiah(item.harga)}</span>
              </div>
              <span class="text-[11px] ${habis ? 'text-red-600 font-bold' : 'text-slate-400'}">
                ${isJasa ? 'Layanan' : (habis ? 'Habis' : `Stok: ${stok}`)}
              </span>
            </div>

            <button
              onclick="addToCart('${String(item.id).replace(/'/g, "\\'")}')"
              ${habis ? 'disabled' : ''}
              class="w-full py-1.5 rounded-lg text-xs font-semibold transition ${habis ? 'bg-slate-200 text-slate-400 cursor-not-allowed' : 'bg-slate-900 hover:bg-emerald-600 text-white'}"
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
      alert(`Stok "${item.nama}" maksimal ${stok} unit.`);
      return;
    }
    existing.qty += 1;
  } else {
    cart.push({ ...item, qty: 1 });
  }
  renderCart();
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
    alert(`Stok tersedia hanya ${stok} unit.`);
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
    <div class="flex items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-lg p-3">
      <div class="min-w-0 flex-1">
        <p class="text-sm font-semibold text-slate-800 truncate">${c.nama}</p>
        <p class="text-xs font-bold text-emerald-600">${formatRupiah(Number(c.harga) * c.qty)}</p>
      </div>
      <div class="flex items-center gap-1.5 shrink-0">
        <button type="button" onclick="changeQty('${String(c.id).replace(/'/g, "\\'")}', -1)" class="w-7 h-7 rounded bg-slate-200 hover:bg-slate-300 font-bold text-xs">-</button>
        <span class="text-sm font-semibold w-6 text-center">${c.qty}</span>
        <button type="button" onclick="changeQty('${String(c.id).replace(/'/g, "\\'")}', 1)" class="w-7 h-7 rounded bg-slate-200 hover:bg-slate-300 font-bold text-xs">+</button>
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
    alert('Pilih minimal satu sparepart atau jasa servis.');
    return;
  }

  const nama = document.getElementById('namaPelanggan').value.trim();
  const wa = document.getElementById('noWaPelanggan').value.trim();
  const metode = document.getElementById('metodeLayanan').value;
  const catatan = document.getElementById('catatanKeluhan').value.trim();

  const btn = document.getElementById('submitOrderBtn');
  btn.disabled = true;
  btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin mr-1"></i> Memproses Pesanan...`;

  let orderId = 'ORD-PREVIEW';
  let totalFinal = cart.reduce((acc, c) => acc + (Number(c.harga) * c.qty), 0);
  let ringkasan = cart.map(c => `${c.nama} (${c.qty}x)`).join('\n- ');

  try {
    if (APPS_SCRIPT_URL && !APPS_SCRIPT_URL.startsWith('MASUKKAN_URL')) {
      const response = await fetch(APPS_SCRIPT_URL, {
        method: 'POST',
        body: JSON.stringify({
          nama,
          wa,
          metode,
          catatan,
          items: cart.map(c => ({ id: c.id, qty: c.qty }))
        })
      });
      const result = await response.json();
      if (result.status !== 'success') {
        throw new Error(result.message || 'Gagal mencatat pesanan.');
      }
      orderId = result.id_order;
      totalFinal = result.total;
      ringkasan = result.ringkasan;
      sessionStorage.removeItem('katalog_cache_v1');
    }

    const pesan =
      `Halo *${NAMA_TOKO}*, saya ingin konfirmasi pesanan/booking:\n\n` +
      `*ID Order:* ${orderId}\n` +
      `*Nama:* ${nama}\n` +
      `*No. WA:* ${wa}\n` +
      `*Layanan:* ${metode}\n\n` +
      `*Item / Jasa:*\n- ${ringkasan}\n\n` +
      `*Estimasi Total:* ${formatRupiah(totalFinal)}\n` +
      `*Catatan / Keluhan:* ${catatan || '-'}\n\n` +
      `Mohon informasi ketersediaan/jadwal pengerjaannya. Terima kasih.`;

    window.open(`https://wa.me/${ADMIN_WA_NUMBER}?text=${encodeURIComponent(pesan)}`, '_blank');

    cart = [];
    renderCart();
    document.getElementById('checkoutForm').reset();
    toggleCart(false);
    await fetchKatalog(true);
  } catch (err) {
    alert('Error: ' + err.message);
  } finally {
    btn.disabled = false;
    btn.innerHTML = `<i class="fa-brands fa-whatsapp text-base"></i> Simpan Pesanan & Kirim ke WA`;
  }
}

initWaConsultLink();
renderCart();
fetchKatalog();
