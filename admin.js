const APPS_SCRIPT_URL = (typeof TOKO_CONFIG !== 'undefined' && TOKO_CONFIG.appsScriptUrl) || 'https://script.google.com/macros/s/AKfycbyuY6LZtKwVD4XdKIRBhWsQoDKyTg2-wGjslSQSfnwgPCDks2tUbwetqNlroKcOmW4S/exec';
const ADMIN_WA_NUMBER = (typeof TOKO_CONFIG !== 'undefined' && TOKO_CONFIG.adminWa) || '6281394119545';

let adminPin = sessionStorage.getItem('admin_pin_session') || '';
let adminState = { katalog: [], pesanan: [], pesan: [] };

function formatRupiah(num) {
  return 'Rp ' + Number(num || 0).toLocaleString('id-ID');
}

function showAdminToast(msg, type = 'success') {
  const box = document.getElementById('adminToast');
  const div = document.createElement('div');
  div.className = `px-4 py-2.5 rounded-xl shadow-xl border text-xs sm:text-sm font-bold ${
    type === 'error'
      ? 'bg-red-600 text-white border-red-400/40'
      : 'bg-slate-900 text-emerald-300 border-emerald-400/40'
  }`;
  div.textContent = msg;
  box.appendChild(div);
  setTimeout(() => {
    div.style.opacity = '0';
    setTimeout(() => div.remove(), 250);
  }, 2800);
}

async function handlePinLogin(e) {
  e.preventDefault();
  const pinVal = document.getElementById('pinInput').value.trim();
  if (!pinVal) return;

  if (!APPS_SCRIPT_URL || APPS_SCRIPT_URL.startsWith('MASUKKAN_URL')) {
    showAdminToast('Isi appsScriptUrl di config.js terlebih dahulu.', 'error');
    return;
  }

  const btn = document.getElementById('pinSubmitBtn');
  btn.disabled = true;
  btn.textContent = 'Memeriksa PIN...';

  try {
    const res = await fetch(`${APPS_SCRIPT_URL}?action=admin_dashboard&pin=${encodeURIComponent(pinVal)}`);
    const json = await res.json();
    if (json.status !== 'success') throw new Error(json.message || 'PIN salah.');

    adminPin = pinVal;
    sessionStorage.setItem('admin_pin_session', adminPin);
    adminState = json.data || { katalog: [], pesanan: [], pesan: [] };

    document.getElementById('pinGate').classList.add('hidden');
    document.getElementById('adminDashboard').classList.remove('hidden');
    renderAdminAll();
    showAdminToast('Login admin berhasil!');
  } catch (err) {
    showAdminToast(err.message, 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Masuk Panel Admin';
  }
}

function logoutAdmin() {
  adminPin = '';
  sessionStorage.removeItem('admin_pin_session');
  document.getElementById('adminDashboard').classList.add('hidden');
  document.getElementById('pinGate').classList.remove('hidden');
  document.getElementById('pinInput').value = '';
}

async function loadAdminData() {
  if (!adminPin) return;
  try {
    const res = await fetch(`${APPS_SCRIPT_URL}?action=admin_dashboard&pin=${encodeURIComponent(adminPin)}`);
    const json = await res.json();
    if (json.status !== 'success') throw new Error(json.message);
    adminState = json.data || { katalog: [], pesanan: [], pesan: [] };
    renderAdminAll();
    showAdminToast('Data admin tersinkronisasi.');
  } catch (err) {
    showAdminToast(err.message, 'error');
  }
}

function switchAdminTab(tabName) {
  document.querySelectorAll('.admin-tab').forEach(btn => {
    const active = btn.dataset.tab === tabName;
    btn.className = active
      ? 'admin-tab px-4 py-2 rounded-xl text-sm font-bold bg-slate-900 text-emerald-300 shadow-xs'
      : 'admin-tab px-4 py-2 rounded-xl text-sm font-semibold bg-white text-slate-600 hover:bg-slate-50 border border-slate-200';
  });

  document.querySelectorAll('.admin-section').forEach(sec => sec.classList.add('hidden'));
  document.getElementById(`tab-${tabName}`).classList.remove('hidden');
}

function renderAdminAll() {
  const belumDibalas = (adminState.pesan || []).filter(p => !p.balasan_penjual || !String(p.balasan_penjual).trim()).length;
  document.getElementById('statKatalog').textContent = (adminState.katalog || []).length;
  document.getElementById('statPesanan').textContent = (adminState.pesanan || []).length;
  document.getElementById('statPesanBelum').textContent = belumDibalas;

  renderAdminKatalogTable();
  renderAdminPesanList();
  renderAdminPesananTable();
}
function renderAdminPesananTable() {
  const tbody = document.getElementById('adminPesananBody');
  const list = adminState.pesanan || [];
  if (!list.length) {
    tbody.innerHTML = `<tr><td colspan="5" class="py-6 text-center text-slate-400">Belum ada pesanan masuk.</td></tr>`;
    return;
  }

  const statuses = ['Menunggu Konfirmasi', 'Sedang Diproses / Dicek', 'Selesai', 'Dibatalkan'];
  tbody.innerHTML = list.map(o => {
    const safeOrderId = String(o.id_order).replace(/'/g, "\\'");
    return `
      <tr class="hover:bg-slate-50 align-top">
        <td class="py-3 pr-3">
          <div class="font-mono text-xs font-bold text-slate-800">${o.id_order}</div>
          <div class="text-[11px] text-slate-400">${o.tanggal}</div>
          <button type="button" onclick="cetakNotaByOrderId('${safeOrderId}')" class="mt-1.5 inline-flex items-center gap-1 text-[11px] font-bold bg-slate-900 hover:bg-emerald-600 text-white px-2.5 py-1 rounded-lg transition">
            <i class="fa-solid fa-print"></i> Cetak Nota
          </button>
        </td>
        <td class="py-3 pr-3">
          <div class="font-bold text-slate-800">${o.nama_pelanggan}</div>
          <div class="text-xs text-slate-500">${o.no_wa} • ${o.tipe_layanan}</div>
        </td>
        <td class="py-3 pr-3">
          <div class="text-xs font-semibold text-slate-700">${o.detail_item}</div>
          <div class="text-[11px] text-slate-400 mt-0.5">Catatan: ${o.keluhan_catatan || '-'}</div>
        </td>
        <td class="py-3 pr-3 font-extrabold text-emerald-600 whitespace-nowrap">${formatRupiah(o.total_estimasi)}</td>
        <td class="py-3">
          <select onchange="updateOrderStatus('${safeOrderId}', this.value)" class="text-xs font-bold border border-slate-300 rounded-xl px-2.5 py-1.5 bg-white">
            ${statuses.map(st => `<option value="${st}" ${o.status === st ? 'selected' : ''}>${st}</option>`).join('')}
          </select>
        </td>
      </tr>
    `;
  }).join('');
}

function cetakNotaByOrderId(orderId) {
  const order = (adminState.pesanan || []).find(o => String(o.id_order) === String(orderId));
  if (!order) {
    showAdminToast('Data pesanan tidak ditemukan.', 'error');
    return;
  }
  if (typeof bukaCetakNota === 'function') {
    bukaCetakNota(order, 'a4');
  }
}

function renderAdminKatalogTable() {
  const tbody = document.getElementById('adminKatalogBody');
  const items = adminState.katalog || [];
  if (!items.length) {
    tbody.innerHTML = `<tr><td colspan="6" class="py-6 text-center text-slate-400">Belum ada item di katalog.</td></tr>`;
    return;
  }

  tbody.innerHTML = items.map(item => {
    const isJasa = String(item.tipe).toLowerCase() === 'jasa';
    return `
      <tr class="hover:bg-slate-50">
        <td class="py-2.5 pr-3 font-mono text-xs font-bold text-slate-700">${item.id}</td>
        <td class="py-2.5 pr-3">
          <div class="font-bold text-slate-800">${item.nama}</div>
          <div class="text-xs text-slate-400">${item.kategori}</div>
        </td>
        <td class="py-2.5 pr-3">
          <span class="text-xs font-bold px-2 py-0.5 rounded-full ${isJasa ? 'bg-sky-100 text-sky-700' : 'bg-emerald-100 text-emerald-700'}">${item.tipe}</span>
        </td>
        <td class="py-2.5 pr-3 font-bold text-slate-800">${formatRupiah(item.harga)}</td>
        <td class="py-2.5 pr-3">${isJasa ? '-' : item.stok}</td>
        <td class="py-2.5 text-right whitespace-nowrap space-x-1.5">
          <button onclick="startEditItem('${String(item.id).replace(/'/g, "\\'")}')" class="px-2.5 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-800 text-xs font-bold">
            Edit
          </button>
          <button onclick="deleteKatalogItem('${String(item.id).replace(/'/g, "\\'")}')" class="px-2.5 py-1 rounded-lg bg-red-100 hover:bg-red-200 text-red-700 text-xs font-bold">
            Hapus
          </button>
        </td>
      </tr>
    `;
  }).join('');
}

function startEditItem(id) {
  const item = (adminState.katalog || []).find(i => String(i.id) === String(id));
  if (!item) return;

  document.getElementById('editMode').value = 'edit';
  document.getElementById('formKatalogTitle').innerHTML = `<i class="fa-solid fa-pen-to-square text-amber-500"></i> Edit Item: ${item.id}`;
  document.getElementById('itemId').value = item.id;
  document.getElementById('itemId').readOnly = true;
  document.getElementById('itemNama').value = item.nama;
  document.getElementById('itemKategori').value = item.kategori;
  document.getElementById('itemTipe').value = item.tipe;
  document.getElementById('itemHarga').value = item.harga;
  document.getElementById('itemStok').value = item.stok;
  document.getElementById('itemBadge').value = item.badge || '';
  document.getElementById('itemGambar').value = item.gambar || '';
  document.getElementById('itemDeskripsi').value = item.deskripsi || '';
  switchAdminTab('katalog');
}

function resetKatalogForm() {
  document.getElementById('editMode').value = 'create';
  document.getElementById('formKatalogTitle').innerHTML = `<i class="fa-solid fa-plus-circle text-emerald-600"></i> Tambah Item Katalog`;
  document.getElementById('katalogForm').reset();
  document.getElementById('itemId').readOnly = false;
  document.getElementById('itemStok').value = '5';
}

async function handleSaveKatalog(e) {
  e.preventDefault();
  const mode = document.getElementById('editMode').value;
  const payloadItem = {
    id: document.getElementById('itemId').value.trim(),
    nama: document.getElementById('itemNama').value.trim(),
    kategori: document.getElementById('itemKategori').value.trim(),
    tipe: document.getElementById('itemTipe').value,
    harga: Number(document.getElementById('itemHarga').value) || 0,
    stok: Number(document.getElementById('itemStok').value) || 0,
    badge: document.getElementById('itemBadge').value.trim(),
    gambar: document.getElementById('itemGambar').value.trim(),
    deskripsi: document.getElementById('itemDeskripsi').value.trim()
  };

  const btn = document.getElementById('saveKatalogBtn');
  btn.disabled = true;
  btn.textContent = 'Menyimpan...';

  try {
    const res = await fetch(APPS_SCRIPT_URL, {
      method: 'POST',
      body: JSON.stringify({
        action: 'admin',
        admin_action: mode === 'edit' ? 'edit_item' : 'tambah_item',
        pin: adminPin,
        item: payloadItem
      })
    });
    const json = await res.json();
    if (json.status !== 'success') throw new Error(json.message);

    sessionStorage.removeItem('katalog_cache_v2');
    resetKatalogForm();
    await loadAdminData();
    showAdminToast(json.message || 'Tersimpan!');
  } catch (err) {
    showAdminToast(err.message, 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Simpan Item';
  }
}

async function deleteKatalogItem(id) {
  if (!confirm(`Yakin ingin menghapus item "${id}" dari katalog?`)) return;
  try {
    const res = await fetch(APPS_SCRIPT_URL, {
      method: 'POST',
      body: JSON.stringify({
        action: 'admin',
        admin_action: 'hapus_item',
        pin: adminPin,
        id
      })
    });
    const json = await res.json();
    if (json.status !== 'success') throw new Error(json.message);

    sessionStorage.removeItem('katalog_cache_v2');
    await loadAdminData();
    showAdminToast(json.message || 'Item dihapus.');
  } catch (err) {
    showAdminToast(err.message, 'error');
  }
}

function renderAdminPesanList() {
  const box = document.getElementById('adminPesanList');
  const list = adminState.pesan || [];
  if (!list.length) {
    box.innerHTML = `<p class="text-sm text-slate-400">Belum ada pesan masuk dari pembeli.</p>`;
    return;
  }

  box.innerHTML = list.map(m => {
    const waClean = String(m.no_wa || '').replace(/\D/g, '').replace(/^0/, '62');
    const safeId = String(m.id_pesan).replace(/'/g, "\\'");
    return `
      <div class="border border-slate-200 rounded-2xl p-4 bg-slate-50/70 space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span class="text-xs font-mono font-bold bg-slate-200 text-slate-800 px-2 py-0.5 rounded">${m.id_pesan}</span>
            <strong class="text-sm text-slate-900 ml-1.5">${m.nama_pengirim}</strong>
            <span class="text-xs text-slate-500">• ${m.no_wa} • ${m.tanggal}</span>
          </div>
          <span class="text-xs font-bold px-2.5 py-0.5 rounded-full ${m.balasan_penjual ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}">
            ${m.status || (m.balasan_penjual ? 'Sudah Dibalas' : 'Menunggu Balasan')}
          </span>
        </div>

        <div class="text-xs font-bold text-sky-700">Subjek: ${m.subjek || '-'}</div>
        <div class="bg-white border border-slate-200 rounded-xl p-3 text-sm text-slate-700">${m.pesan}</div>

        <div class="space-y-2">
          <label class="block text-xs font-bold text-slate-600">Balasan Penjual (muncul saat pembeli cek balasan di web)</label>
          <textarea id="balasInput-${m.id_pesan}" rows="2" placeholder="Tulis balasan penjual di sini..." class="w-full text-sm border border-slate-300 rounded-xl px-3 py-2 bg-white">${m.balasan_penjual || ''}</textarea>
          <div class="flex flex-wrap items-center gap-2">
            <button onclick="saveBalasanPesan('${safeId}')" class="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold px-3.5 py-2 rounded-xl transition">
              <i class="fa-solid fa-reply mr-1"></i> Simpan Balasan
            </button>
            ${waClean ? `
              <a href="https://wa.me/${waClean}?text=${encodeURIComponent(`Halo ${m.nama_pengirim}, balasan terkait pesan ${m.id_pesan} (${m.subjek}):\n\n${m.balasan_penjual || ''}`)}" target="_blank" class="bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold px-3 py-2 rounded-xl transition">
                <i class="fa-brands fa-whatsapp mr-1 text-emerald-400"></i> Kirim Juga ke WA Pembeli
              </a>
            ` : ''}
          </div>
        </div>
      </div>
    `;
  }).join('');
}

async function saveBalasanPesan(idPesan) {
  const inputEl = document.getElementById(`balasInput-${idPesan}`);
  const balasan = inputEl ? inputEl.value.trim() : '';
  if (!balasan) {
    showAdminToast('Isi balasan terlebih dahulu.', 'error');
    return;
  }

  try {
    const res = await fetch(APPS_SCRIPT_URL, {
      method: 'POST',
      body: JSON.stringify({
        action: 'admin',
        admin_action: 'balas_pesan',
        pin: adminPin,
        id_pesan: idPesan,
        balasan
      })
    });
    const json = await res.json();
    if (json.status !== 'success') throw new Error(json.message);

    await loadAdminData();
    showAdminToast(json.message || 'Balasan tersimpan!');
  } catch (err) {
    showAdminToast(err.message, 'error');
  }
}

function renderAdminPesananTable() {
  const tbody = document.getElementById('adminPesananBody');
  const list = adminState.pesanan || [];
  if (!list.length) {
    tbody.innerHTML = `<tr><td colspan="5" class="py-6 text-center text-slate-400">Belum ada pesanan masuk.</td></tr>`;
    return;
  }

  const statuses = ['Menunggu Konfirmasi', 'Sedang Diproses / Dicek', 'Selesai', 'Dibatalkan'];
  tbody.innerHTML = list.map(o => {
    const safeOrderId = String(o.id_order).replace(/'/g, "\\'");
    return `
      <tr class="hover:bg-slate-50 align-top">
        <td class="py-3 pr-3">
          <div class="font-mono text-xs font-bold text-slate-800">${o.id_order}</div>
          <div class="text-[11px] text-slate-400">${o.tanggal}</div>
        </td>
        <td class="py-3 pr-3">
          <div class="font-bold text-slate-800">${o.nama_pelanggan}</div>
          <div class="text-xs text-slate-500">${o.no_wa} • ${o.tipe_layanan}</div>
        </td>
        <td class="py-3 pr-3">
          <div class="text-xs font-semibold text-slate-700">${o.detail_item}</div>
          <div class="text-[11px] text-slate-400 mt-0.5">Catatan: ${o.keluhan_catatan || '-'}</div>
        </td>
        <td class="py-3 pr-3 font-extrabold text-emerald-600 whitespace-nowrap">${formatRupiah(o.total_estimasi)}</td>
        <td class="py-3">
          <select onchange="updateOrderStatus('${safeOrderId}', this.value)" class="text-xs font-bold border border-slate-300 rounded-xl px-2.5 py-1.5 bg-white">
            ${statuses.map(st => `<option value="${st}" ${o.status === st ? 'selected' : ''}>${st}</option>`).join('')}
          </select>
        </td>
      </tr>
    `;
  }).join('');
}

async function updateOrderStatus(idOrder, status) {
  try {
    const res = await fetch(APPS_SCRIPT_URL, {
      method: 'POST',
      body: JSON.stringify({
        action: 'admin',
        admin_action: 'update_status_order',
        pin: adminPin,
        id_order: idOrder,
        status
      })
    });
    const json = await res.json();
    if (json.status !== 'success') throw new Error(json.message);

    await loadAdminData();
    showAdminToast(json.message || 'Status order diperbarui.');
  } catch (err) {
    showAdminToast(err.message, 'error');
  }
}

// Otomatis masuk jika PIN sudah tersimpan di sesi tab saat ini
if (adminPin && APPS_SCRIPT_URL && !APPS_SCRIPT_URL.startsWith('MASUKKAN_URL')) {
  document.getElementById('pinInput').value = adminPin;
  handlePinLogin(new Event('submit'));
}
function renderAdminPesananTable() {
  const tbody = document.getElementById('adminPesananBody');
  const list = adminState.pesanan || [];
  if (!list.length) {
    tbody.innerHTML = `<tr><td colspan="5" class="py-6 text-center text-slate-400">Belum ada pesanan masuk.</td></tr>`;
    return;
  }

  const statuses = ['Menunggu Konfirmasi', 'Sedang Diproses / Dicek', 'Selesai', 'Dibatalkan'];
  tbody.innerHTML = list.map(o => {
    const safeOrderId = String(o.id_order).replace(/'/g, "\\'");
    return `
      <tr class="hover:bg-slate-50 align-top">
        <td class="py-3 pr-3">
          <div class="font-mono text-xs font-bold text-slate-800">${o.id_order}</div>
          <div class="text-[11px] text-slate-400">${o.tanggal}</div>
          <button type="button" onclick="cetakNotaByOrderId('${safeOrderId}')" class="mt-1.5 inline-flex items-center gap-1 text-[11px] font-bold bg-slate-900 hover:bg-emerald-600 text-white px-2.5 py-1 rounded-lg transition">
            <i class="fa-solid fa-print"></i> Cetak Nota
          </button>
        </td>
        <td class="py-3 pr-3">
          <div class="font-bold text-slate-800">${o.nama_pelanggan}</div>
          <div class="text-xs text-slate-500">${o.no_wa} • ${o.tipe_layanan}</div>
        </td>
        <td class="py-3 pr-3">
          <div class="text-xs font-semibold text-slate-700">${o.detail_item}</div>
          <div class="text-[11px] text-slate-400 mt-0.5">Catatan: ${o.keluhan_catatan || '-'}</div>
        </td>
        <td class="py-3 pr-3 font-extrabold text-emerald-600 whitespace-nowrap">${formatRupiah(o.total_estimasi)}</td>
        <td class="py-3">
          <select onchange="updateOrderStatus('${safeOrderId}', this.value)" class="text-xs font-bold border border-slate-300 rounded-xl px-2.5 py-1.5 bg-white">
            ${statuses.map(st => `<option value="${st}" ${o.status === st ? 'selected' : ''}>${st}</option>`).join('')}
          </select>
        </td>
      </tr>
    `;
  }).join('');
}

function cetakNotaByOrderId(orderId) {
  const order = (adminState.pesanan || []).find(o => String(o.id_order) === String(orderId));
  if (!order) {
    showAdminToast('Data pesanan tidak ditemukan.', 'error');
    return;
  }
  if (typeof bukaCetakNota === 'function') {
    bukaCetakNota(order, 'a4');
  }
  function handleKategoriRadioChange() {
  const checked = document.querySelector('input[name="itemKategoriRadio"]:checked');
  const customInput = document.getElementById('itemKategoriCustom');
  if (!checked || !customInput) return;

  if (checked.value === '__LAINNYA__') {
    customInput.classList.remove('hidden');
    customInput.required = true;
    customInput.focus();
  } else {
    customInput.classList.add('hidden');
    customInput.required = false;
    customInput.value = '';
  }
}

function getSelectedKategoriValue() {
  const checked = document.querySelector('input[name="itemKategoriRadio"]:checked');
  if (!checked) return '';
  if (checked.value === '__LAINNYA__') {
    return document.getElementById('itemKategoriCustom').value.trim();
  }
  return checked.value;
}

function setSelectedKategoriValue(kategoriVal) {
  const radios = Array.from(document.querySelectorAll('input[name="itemKategoriRadio"]'));
  const customInput = document.getElementById('itemKategoriCustom');
  const cleanVal = String(kategoriVal || '').trim();

  const matched = radios.find(r => r.value !== '__LAINNYA__' && r.value.toLowerCase() === cleanVal.toLowerCase());
  if (matched) {
    matched.checked = true;
    customInput.classList.add('hidden');
    customInput.required = false;
    customInput.value = '';
  } else {
    const otherRadio = radios.find(r => r.value === '__LAINNYA__');
    if (otherRadio) otherRadio.checked = true;
    customInput.classList.remove('hidden');
    customInput.required = true;
    customInput.value = cleanVal;
  }
}
}
