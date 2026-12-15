// =========================================================
// KOMPONEN CETAK NOTA PESANAN & SERVIS (nota.js)
// =========================================================
function formatRupiahNota(num) {
  return 'Rp ' + Number(num || 0).toLocaleString('id-ID');
}

function bukaCetakNota(orderData, modeKertas = 'a4') {
  const storeName = (typeof TOKO_CONFIG !== 'undefined' && TOKO_CONFIG.namaToko) || 'TOKO SERVIS CENTER';
  const tagline = (typeof TOKO_CONFIG !== 'undefined' && TOKO_CONFIG.tagline) || 'Sparepart Laptop • Servis Laptop & Printer';
  const alamat = (typeof TOKO_CONFIG !== 'undefined' && TOKO_CONFIG.alamatToko) || '';
  const catatanFooter = (typeof TOKO_CONFIG !== 'undefined' && TOKO_CONFIG.catatanNota) || 'Terima kasih atas kepercayaan Anda.';

  let modal = document.getElementById('notaPrintModal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'notaPrintModal';
    modal.className = 'fixed inset-0 z-[70] hidden overflow-y-auto bg-slate-950/70 backdrop-blur-xs p-4';
    modal.innerHTML = `
      <style>
        @media print {
          body > *:not(#notaPrintModal) { display: none !important; }
          #notaPrintModal {
            position: static !important;
            display: block !important;
            background: #fff !important;
            padding: 0 !important;
            overflow: visible !important;
          }
          .no-print { display: none !important; }
          #notaSheet {
            box-shadow: none !important;
            border: none !important;
            margin: 0 auto !important;
          }
          .nota-a4 { max-width: 100% !important; width: 100% !important; padding: 12px !important; }
          .nota-struk { max-width: 80mm !important; width: 80mm !important; padding: 6px !important; font-size: 11px !important; }
        }
      </style>
      <div class="max-w-3xl mx-auto my-4">
        <div class="no-print bg-slate-900 text-white rounded-t-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-2">
            <span class="text-xs sm:text-sm font-bold text-emerald-400"><i class="fa-solid fa-receipt mr-1"></i> Pratinjau Nota</span>
            <select id="notaPaperSize" onchange="gantiUkuranNota(this.value)" class="text-xs bg-slate-800 border border-slate-700 text-white rounded-lg px-2 py-1">
              <option value="a4">Format Kertas Lebar (A4 / Folio)</option>
              <option value="struk">Format Struk Kasir (80mm)</option>
            </select>
          </div>
          <div class="flex items-center gap-2">
            <button type="button" onclick="window.print()" class="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs px-3.5 py-1.5 rounded-lg transition">
              <i class="fa-solid fa-print mr-1"></i> Cetak Sekarang
            </button>
            <button type="button" onclick="tutupCetakNota()" class="bg-slate-700 hover:bg-slate-600 text-white text-xs font-bold px-3 py-1.5 rounded-lg transition">
              Tutup
            </button>
          </div>
        </div>

        <div id="notaSheet" class="nota-a4 bg-white text-slate-900 rounded-b-2xl shadow-2xl border border-slate-200 p-6 sm:p-8 space-y-5">
          <div class="flex flex-wrap items-start justify-between gap-4 border-b-2 border-slate-800 pb-4">
            <div>
              <h2 class="text-xl font-black tracking-tight text-slate-900">${storeName}</h2>
              <p class="text-xs text-slate-500">${tagline}</p>
              ${alamat ? `<p class="text-xs text-slate-500 mt-0.5">${alamat}</p>` : ''}
            </div>
            <div class="text-left sm:text-right">
              <div class="text-xs font-extrabold uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded inline-block">
                NOTA TRANSAKSI / SERVIS
              </div>
              <p class="text-xs font-mono font-bold text-slate-800 mt-1.5">No: <span id="notaIdOrder">-</span></p>
              <p class="text-xs text-slate-500">Tanggal: <span id="notaTanggal">-</span></p>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-slate-50 p-3.5 rounded-xl border border-slate-200">
            <div>
              <p class="text-slate-400 font-bold uppercase text-[10px]">Pelanggan</p>
              <p id="notaNama" class="font-bold text-slate-900 text-sm">-</p>
              <p id="notaWa" class="text-slate-600">-</p>
            </div>
            <div>
              <p class="text-slate-400 font-bold uppercase text-[10px]">Layanan &amp; Status</p>
              <p id="notaMetode" class="font-semibold text-slate-800">-</p>
              <p class="mt-0.5">Status: <strong id="notaStatus" class="text-emerald-700">-</strong></p>
            </div>
          </div>

          <div>
            <p class="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-2">Rincian Sparepart / Jasa Servis</p>
            <div id="notaDetail" class="text-xs sm:text-sm text-slate-800 bg-white border border-slate-200 rounded-xl p-3.5 whitespace-pre-line leading-relaxed">-</div>
          </div>

          <div class="border-t border-slate-200 pt-3 flex items-center justify-between">
            <span class="text-xs sm:text-sm font-bold text-slate-600">Estimasi Total Tagihan</span>
            <span id="notaTotal" class="text-lg sm:text-xl font-black text-slate-900">Rp 0</span>
          </div>

          <div class="bg-amber-50/80 border border-amber-200 rounded-xl p-3 text-xs text-slate-700">
            <strong class="text-amber-900">Catatan / Keluhan:</strong>
            <p id="notaCatatan" class="mt-0.5">-</p>
          </div>

          <div class="border-t border-dashed border-slate-300 pt-3 text-center text-[11px] text-slate-500">
            ${catatanFooter}
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
  }

  document.getElementById('notaIdOrder').textContent = orderData.id_order || '-';
  document.getElementById('notaTanggal').textContent = orderData.tanggal || '-';
  document.getElementById('notaNama').textContent = orderData.nama_pelanggan || '-';
  document.getElementById('notaWa').textContent = `WA: ${orderData.no_wa || '-'}`;
  document.getElementById('notaMetode').textContent = orderData.tipe_layanan || '-';
  document.getElementById('notaStatus').textContent = orderData.status || 'Menunggu Konfirmasi';
  document.getElementById('notaDetail').textContent = orderData.detail_item || '-';
  document.getElementById('notaTotal').textContent = formatRupiahNota(orderData.total_estimasi);
  document.getElementById('notaCatatan').textContent = orderData.keluhan_catatan || '-';

  const sizeSel = document.getElementById('notaPaperSize');
  sizeSel.value = modeKertas;
  gantiUkuranNota(modeKertas);

  modal.classList.remove('hidden');
}

function gantiUkuranNota(mode) {
  const sheet = document.getElementById('notaSheet');
  if (!sheet) return;
  if (mode === 'struk') {
    sheet.classList.remove('nota-a4', 'p-6', 'sm:p-8');
    sheet.classList.add('nota-struk', 'p-4');
  } else {
    sheet.classList.remove('nota-struk', 'p-4');
    sheet.classList.add('nota-a4', 'p-6', 'sm:p-8');
  }
}

function tutupCetakNota() {
  const modal = document.getElementById('notaPrintModal');
  if (modal) modal.classList.add('hidden');
}
