const $ = s => document.querySelector(s), rp = n => 'Rp' + Math.round(n || 0).toLocaleString('id-ID');
const EM = ['', '☕', '🍤', '🍿', '🍰', '🍛'], LOK = ['Kantin FST', 'Depan Perpustakaan', 'Lobi Fakultas', 'Gerbang Kampus 3'];
const STS = ['Menunggu', 'Dibayar', 'Diambil', 'Batal'];
let P = [], M = { kategori: [], penjual: [] }, cart = {}, key = sessionStorage.k || '', tab = 'katalog', F = { q: '', k: '', j: '' };

const slug = s => String(s || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const fotoProduk = p => p.gambar || `/images/${slug(p.nama_produk)}.jpg`;

async function api(u, o = {}) {
  const [base, qs] = u.split('?');
  const clean = base.replace(/^\/+|\/+$/g, '');
  const url = '/api/' + clean + (qs ? '?' + qs : '');
  const r = await fetch(url, {
    ...o,
    headers: { 'Content-Type': 'application/json', 'x-admin-key': key, ...(o.headers || {}) },
    body: o.body ? JSON.stringify(o.body) : undefined
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw Error(d.error || 'Terjadi kesalahan');
  return d;
}
const toast = (t, err) => { const e = $('#toast'); e.textContent = t; e.className = 'on' + (err ? ' err' : ''); clearTimeout(toast.t); toast.t = setTimeout(() => e.className = '', 2800); };
const tryDo = async f => { try { await f(); } catch (e) { toast(e.message, 1); } };

function nav() {
  const t = [['katalog', 'Katalog'], ['pesanan', 'Pesanan saya']].concat(key ? [['dashboard', 'Dashboard'], ['kelola', 'Kelola']] : []);
  $('#nav').innerHTML = t.map(([k, l]) => `<button class="${k === tab ? 'on' : ''}" onclick="go('${k}')">${l}</button>`).join('') +
    `<button onclick="login()">${key ? 'Keluar admin' : 'Masuk admin'}</button>`;
  $('#cc').textContent = Object.values(cart).reduce((a, b) => a + b, 0);
}
function login() {
  if (key) { key = ''; sessionStorage.k = ''; if (/dashboard|kelola/.test(tab)) tab = 'katalog'; return go(tab); }
  const k = prompt('Kunci admin:'); if (!k) return;
  key = k; api('rekap').then(() => { sessionStorage.k = k; toast('Masuk sebagai admin'); go('dashboard'); }).catch(e => { key = ''; toast(e.message, 1); });
}
const go = t => { tab = t; nav(); ({ katalog, pesanan, dashboard, kelola })[t](); scrollTo(0, 0); };

/* FITUR 1: Katalog + foto produk + filter */
async function katalog() {
  $('#view').innerHTML = `<h2>Katalog produk</h2><div class="bar"><input id="q" placeholder="Cari kopi, risol, cireng…" value="${F.q}" aria-label="Cari produk">
  <select id="k"><option value="">Semua kategori</option>${M.kategori.map(k => `<option value="${k.id_kategori}">${k.nama_kategori}</option>`).join('')}</select>
  <select id="j"><option value="">Semua penjual</option><option>Perorangan</option><option>Organisasi</option></select></div><div class="grid" id="grid"></div>`;
  $('#k').value = F.k; $('#j').value = F.j;
  ['q', 'k', 'j'].forEach(i => $('#' + i).oninput = e => { F[i] = e.target.value; grid(); });
  grid();
}
function grid() {
  const l = P.filter(p => p.nama_produk.toLowerCase().includes(F.q.toLowerCase()) && (!F.k || p.id_kategori == F.k) && (!F.j || p.jenis_penjual === F.j));
  $('#grid').innerHTML = l.map(p => {
    const out = p.stok <= 0, po = p.status_produk === 'Pre-order';
    const em = EM[p.id_kategori] || '🍽️';
    return `<article class="card">
      <div class="thumb">
        <img src="${fotoProduk(p)}" alt="${p.nama_produk}" loading="lazy" onerror="this.outerHTML='<span class=\'em\'>${em}</span>'">
        <span class="tag ${out ? 'habis' : po ? 'po' : ''}">${out ? 'Habis' : po ? 'Pre-order' : 'Tersedia'}</span>
      </div>
      <h3>${p.nama_produk}</h3>
      <small>${p.deskripsi_produk}</small>
      <div class="meta"><span class="tag ${p.jenis_penjual === 'Organisasi' ? 'org' : ''}">${p.jenis_penjual === 'Organisasi' ? 'Danusan' : 'Mahasiswa'}</span> <small>${p.nama_penjual} · ${p.fakultas.replace('Fakultas ', 'F. ')}</small></div>
      <div class="meter ${p.stok < 30 ? 'low' : ''}"><i style="width:${Math.min(100, p.stok * 2)}%"></i></div>
      <small>${po ? 'Kuota' : 'Stok'} tersisa ${p.stok}</small>
      <div class="foot"><span class="price">${rp(p.harga)}</span><button ${out ? 'disabled' : ''} onclick="add(${p.id_produk})">Tambah</button></div>
    </article>`;
  }).join('') || '<div class="empty">Tidak ada produk yang cocok. Ubah kata kunci atau filter.</div>';
}

/* FITUR 2: Keranjang + buat pesanan */
function add(id) { const p = P.find(x => x.id_produk == id); if ((cart[id] || 0) >= p.stok) return toast('Stok ' + p.nama_produk + ' tinggal ' + p.stok, 1); cart[id] = (cart[id] || 0) + 1; nav(); toast(p.nama_produk + ' masuk keranjang'); }
const chg = (id, d) => { cart[id] = (cart[id] || 0) + d; if (cart[id] <= 0) delete cart[id]; nav(); drawer(1); };
function drawer(on) {
  $('#dr').classList.toggle('on', !!on); $('#scrim').classList.toggle('on', !!on); if (!on) return;
  const ids = Object.keys(cart), tot = ids.reduce((s, i) => s + cart[i] * P.find(p => p.id_produk == i).harga, 0);
  $('#dr').innerHTML = `<div class="row"><h2>Keranjang</h2><button class="ghost" onclick="drawer(0)">Tutup</button></div>` + (ids.length ? ids.map(i => { const p = P.find(x => x.id_produk == i);
    return `<div class="item"><div><b>${p.nama_produk}</b><br><small>${rp(p.harga)} × ${cart[i]}</small></div><div class="qty"><button class="ghost" onclick="chg(${i},-1)">−</button> <button class="ghost" onclick="chg(${i},1)">+</button></div></div>`; }).join('') +
    `<div class="row"><b>Total</b><span class="price">${rp(tot)}</span></div>
    <input id="n" placeholder="Nama lengkap"><input id="f" placeholder="Fakultas"><input id="w" inputmode="numeric" placeholder="No. WhatsApp (08…)">
    <select id="m"><option>QRIS</option><option>Tunai</option><option>Transfer</option></select><select id="l">${LOK.map(l => `<option>${l}</option>`).join('')}</select>
    <button onclick="order()">Pesan sekarang</button>` : '<div class="empty">Keranjang kosong. Pilih jajanan di katalog dulu.</div>');
}
const order = () => tryDo(async () => {
  const r = await api('pesanan', { method: 'POST', body: { nama: $('#n').value.trim(), fakultas: $('#f').value.trim(), no_wa: $('#w').value.trim(), metode: $('#m').value, lokasi: $('#l').value, items: Object.entries(cart).map(([id, qty]) => ({ id, qty })) } });
  sessionStorage.wa = $('#w').value.trim(); cart = {}; drawer(0); await load(); toast('Pesanan #' + r.id + ' tercatat. Cek statusnya di Pesanan saya.'); go('pesanan');
});

/* FITUR 3: Riwayat & status pesanan pembeli */
function pesanan() {
  $('#view').innerHTML = `<h2>Pesanan saya</h2><div class="row"><input id="wa" inputmode="numeric" placeholder="Masukkan nomor WhatsApp pemesan" value="${sessionStorage.wa || ''}"><button onclick="cari()">Lihat</button></div><div id="ord" style="margin-top:1rem"></div>`;
  if (sessionStorage.wa) cari();
}
const cari = () => tryDo(async () => { sessionStorage.wa = $('#wa').value.trim(); const o = await api('pesanan?wa=' + encodeURIComponent(sessionStorage.wa));
  $('#ord').innerHTML = o.length ? `<div class="grid">${o.map(x => `<div class="card"><div class="row"><b>Pesanan #${x.id}</b><span class="tag ${x.status}">${x.status}</span></div><small>${x.tgl} · ${x.metode} · ${x.lokasi}</small><div>${x.item}</div><span class="price">${rp(x.total)}</span></div>`).join('')}</div>` : '<div class="empty">Belum ada pesanan dengan nomor ini.</div>'; });

/* FITUR 4: Dashboard rekap */
const bars = (a, f = rp) => { const mx = Math.max(...a.map(x => +x.v), 1); return a.map(x => `<div class="hb"><span>${x.n}</span><div><i data-w="${x.v / mx * 100}"></i></div><b>${f(x.v)}</b></div>`).join('') || '<small class="mut">Belum ada data</small>'; };
const dashboard = () => tryDo(async () => { const d = await api('rekap'), tot = d.jenis.reduce((s, x) => s + +x.v, 0), n = d.status.reduce((s, x) => s + +x.v, 0);
  $('#view').innerHTML = `<h2>Dashboard penjualan</h2><div class="kpis"><div class="kpi"><b>${rp(tot)}</b>Omzet (tanpa batal)</div><div class="kpi"><b>${n}</b>Total pesanan</div>
  <div class="kpi"><b>${d.langganan}</b>Pembeli langganan</div><div class="kpi"><b>${d.menipis.length}</b>Produk stok menipis</div></div>
  <div class="two"><div class="card"><h3>Omzet per penjual</h3>${bars(d.penjual.map(x => ({ n: x.n + ' (' + x.j + ')', v: x.v })))}</div>
  <div class="card"><h3>Perorangan vs organisasi (danusan)</h3>${bars(d.jenis)}<h3>Pesanan per status</h3>${bars(d.status, v => v)}</div>
  <div class="card"><h3>Produk terlaris</h3>${bars(d.terlaris, v => v + ' pcs')}</div>
  <div class="card"><h3>Stok menipis (&lt;30)</h3>${bars(d.menipis, v => v)}<h3>Belum pernah dipesan</h3><small>${d.belumLaku.map(x => x.n).join(', ') || '–'}</small></div></div>`;
  requestAnimationFrame(() => document.querySelectorAll('[data-w]').forEach(e => e.style.width = e.dataset.w + '%')); });

/* FITUR 5: Kelola produk, stok, & status pesanan (admin) */
const kelola = () => tryDo(async () => { const o = await api('pesanan');
  $('#view').innerHTML = `<h2>Kelola produk & stok</h2><div class="wrap"><table class="tbl"><tr><th>Produk</th><th>Harga</th><th>Stok</th><th>Status</th><th></th></tr>${P.map(p => `<tr><td>${p.nama_produk}</td>
  <td><input id="h${p.id_produk}" type="number" value="${p.harga}"></td><td><input id="s${p.id_produk}" type="number" value="${p.stok}"></td>
  <td><select id="t${p.id_produk}">${['Tersedia', 'Pre-order', 'Habis'].map(s => `<option ${s === p.status_produk ? 'selected' : ''}>${s}</option>`).join('')}</select></td><td><button onclick="simpan(${p.id_produk})">Simpan</button></td></tr>`).join('')}</table></div>
  <h3 style="margin:1rem 0 .5rem">Tambah produk</h3><div class="form"><input id="an" placeholder="Nama produk"><input id="ad" placeholder="Deskripsi"><input id="ah" type="number" placeholder="Harga"><input id="as" type="number" placeholder="Stok/kuota">
  <select id="ap"><option>Tersedia</option><option>Pre-order</option></select><select id="aj">${M.penjual.map(x => `<option value="${x.id_penjual}">${x.nama_penjual}</option>`).join('')}</select>
  <select id="ak">${M.kategori.map(k => `<option value="${k.id_kategori}">${k.nama_kategori}</option>`).join('')}</select><button onclick="tambah()">Tambah produk</button></div>
  <h2 style="margin-top:1.5rem">Status pesanan</h2><div class="wrap"><table class="tbl"><tr><th>#</th><th>Pembeli</th><th>Item</th><th>Total</th><th>Status</th></tr>${o.map(x => `<tr><td>${x.id}</td><td>${x.nama}</td><td>${x.item}</td><td>${rp(x.total)}</td>
  <td><select onchange="ubah(${x.id},this.value)">${STS.map(s => `<option ${s === x.status ? 'selected' : ''}>${s}</option>`).join('')}</select></td></tr>`).join('')}</table></div>`; });
const simpan = id => tryDo(async () => { await api('produk/' + id, { method: 'PUT', body: { harga: $('#h' + id).value, stok: $('#s' + id).value, status_produk: $('#t' + id).value } }); await load(); toast('Produk disimpan'); });
const tambah = () => tryDo(async () => { await api('produk', { method: 'POST', body: { nama_produk: $('#an').value, deskripsi_produk: $('#ad').value, harga: $('#ah').value, stok: $('#as').value, status_produk: $('#ap').value, id_penjual: $('#aj').value, id_kategori: $('#ak').value } }); await load(); toast('Produk ditambahkan'); kelola(); });
const ubah = (id, status) => tryDo(async () => { await api('pesanan/' + id, { method: 'PUT', body: { status } }); toast('Status pesanan #' + id + ' jadi ' + status); });

const load = async () => { [P, M] = await Promise.all([api('produk'), api('meta')]); };
tryDo(async () => { await load(); $('#belt').textContent = (P.map(p => p.nama_produk).join('  •  ') + '  •  ').repeat(2); go('katalog'); });
