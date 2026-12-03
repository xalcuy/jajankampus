const { Pool } = require('pg');

let pool;
const getPool = () => {
  if (!pool) {
    const connStr = process.env.DATABASE_URL || process.env.SUPABASE_DB_URL;
    pool = new Pool(
      connStr
        ? { connectionString: connStr, ssl: { rejectUnauthorized: false }, max: 3 }
        : {
            host: process.env.DB_HOST,
            port: +(process.env.DB_PORT || 5432),
            user: process.env.DB_USER,
            password: process.env.DB_PASS,
            database: process.env.DB_NAME || 'postgres',
            ssl: { rejectUnauthorized: false },
            max: 3
          }
    );
  }
  return pool;
};

const q = async (sql, params = []) => (await getPool().query(sql, params)).rows;

let hasGambarCol = null;
async function ensureGambarCol() {
  if (hasGambarCol !== null) return hasGambarCol;
  const rows = await q(
    `SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='produk' AND column_name='gambar'`
  );
  hasGambarCol = rows.length > 0;
  return hasGambarCol;
}

function parseRoute(req) {
  const qs = req.query || {};
  const candidates = [
    typeof qs.route === 'string' ? qs.route : Array.isArray(qs.route) ? qs.route.join('/') : '',
    req.headers && req.headers['x-matched-path'],
    req.headers && req.headers['x-now-route-matches'],
    req.url
  ];

  for (const raw of candidates) {
    if (!raw || typeof raw !== 'string') continue;
    const pathOnly = raw.split('?')[0];
    const clean = pathOnly
      .replace(/^\/api\/?/, '')
      .replace(/^api\/?/, '')
      .replace(/^\[?\.\.\.route\]?\/?/, '')
      .replace(/\/$/, '');
    const parts = clean.split('/').filter(Boolean);
    if (parts.length && ['meta', 'produk', 'pesanan', 'rekap'].includes(parts[0])) {
      return { p: parts[0], id: parts[1] || '' };
    }
  }

  const fallback = (req.url || '').split('?')[0].replace(/^\/api\/?/, '').replace(/\/$/, '');
  const fParts = fallback.split('/').filter(Boolean);
  return { p: fParts[0] || '', id: fParts[1] || '' };
}

module.exports = async (req, res) => {
  res.setHeader('Content-Type', 'application/json');
  const m = req.method;
  const { p, id } = parseRoute(req);
  const qs = req.query || {};
  let b = req.body || {};
  if (typeof b === 'string') {
    try { b = JSON.parse(b); } catch { return res.status(400).json({ error: 'Format JSON tidak valid' }); }
  }

  const admin = () => {
    const key = req.headers['x-admin-key'];
    if (key !== (process.env.ADMIN_KEY || 'admin123')) {
      throw new Error('Kunci admin salah');
    }
  };

  try {
    if (m === 'GET' && p === 'meta') {
      return res.status(200).json({
        kategori: await q('SELECT * FROM kategori ORDER BY id_kategori'),
        penjual: await q('SELECT id_penjual,nama_penjual,jenis_penjual,fakultas FROM penjual ORDER BY id_penjual')
      });
    }

    if (m === 'GET' && p === 'produk') {
      return res.status(200).json(await q(
        `SELECT p.*,k.nama_kategori,s.nama_penjual,s.jenis_penjual,s.fakultas,s.no_wa wa_penjual
         FROM produk p
         JOIN kategori k ON k.id_kategori=p.id_kategori
         JOIN penjual s ON s.id_penjual=p.id_penjual
         ORDER BY p.id_produk`
      ));
    }

    if (m === 'POST' && p === 'produk') {
      admin();
      const canImg = await ensureGambarCol();
      if (canImg) {
        await q(
          `INSERT INTO produk(nama_produk,deskripsi_produk,harga,stok,status_produk,gambar,id_penjual,id_kategori)
           VALUES($1,$2,$3,$4,$5,$6,$7,$8)`,
          [b.nama_produk, b.deskripsi_produk || '-', +b.harga, +b.stok, b.status_produk, b.gambar || null, +b.id_penjual, +b.id_kategori]
        );
      } else {
        await q(
          `INSERT INTO produk(nama_produk,deskripsi_produk,harga,stok,status_produk,id_penjual,id_kategori)
           VALUES($1,$2,$3,$4,$5,$6,$7)`,
          [b.nama_produk, b.deskripsi_produk || '-', +b.harga, +b.stok, b.status_produk, +b.id_penjual, +b.id_kategori]
        );
      }
      return res.status(201).json({ ok: 1 });
    }

    if (m === 'PUT' && p === 'produk') {
      admin();
      const pid = parseInt(id, 10);
      if (!pid) return res.status(400).json({ error: 'ID produk tidak valid' });
      await q(
        `UPDATE produk SET harga=$1,stok=$2,status_produk=$3 WHERE id_produk=$4`,
        [+b.harga, +b.stok, b.status_produk, pid]
      );
      return res.status(200).json({ ok: 1 });
    }

    if (m === 'GET' && p === 'pesanan') {
      if (!qs.wa) admin();
      const params = qs.wa ? [String(qs.wa)] : [];
      return res.status(200).json(await q(
        `SELECT ps.id_pesanan id,TO_CHAR(ps.tgl_pesanan,'YYYY-MM-DD') tgl,ps.status_pesanan status,
                ps.metode_bayar metode,ps.lokasi_ambil lokasi,pb.nama_pembeli nama,
                SUM(d.subtotal) total,
                STRING_AGG(d.jumlah || 'x ' || pr.nama_produk, ', ') item
         FROM pesanan ps
         JOIN pembeli pb ON pb.id_pembeli=ps.id_pembeli
         JOIN detail_pesanan d ON d.id_pesanan=ps.id_pesanan
         JOIN produk pr ON pr.id_produk=d.id_produk
         ${qs.wa ? 'WHERE pb.no_wa=$1' : ''}
         GROUP BY ps.id_pesanan,pb.nama_pembeli,ps.tgl_pesanan,ps.status_pesanan,ps.metode_bayar,ps.lokasi_ambil
         ORDER BY ps.id_pesanan DESC LIMIT 50`,
        params
      ));
    }

    if (m === 'PUT' && p === 'pesanan') {
      admin();
      const oid = parseInt(id, 10);
      if (!oid || !b.status) return res.status(400).json({ error: 'ID pesanan atau status tidak valid' });
      await q(`UPDATE pesanan SET status_pesanan=$1 WHERE id_pesanan=$2`, [String(b.status), oid]);
      return res.status(200).json({ ok: 1 });
    }

    if (m === 'POST' && p === 'pesanan') {
      if (!b.nama || !/^\d{9,15}$/.test(b.no_wa || '') || !b.items?.length) {
        throw new Error('Nama, nomor WhatsApp (angka), dan isi keranjang wajib diisi');
      }
      const client = await getPool().connect();
      try {
        await client.query('BEGIN');
        let r = await client.query('SELECT id_pembeli FROM pembeli WHERE no_wa=$1', [b.no_wa]);
        let idb = r.rows[0]?.id_pembeli;
        if (!idb) {
          r = await client.query(
            'INSERT INTO pembeli(nama_pembeli,fakultas,no_wa) VALUES($1,$2,$3) RETURNING id_pembeli',
            [b.nama, b.fakultas || '-', b.no_wa]
          );
          idb = r.rows[0].id_pembeli;
        }
        r = await client.query(
          `INSERT INTO pesanan(tgl_pesanan,metode_bayar,lokasi_ambil,status_pesanan,id_pembeli)
           VALUES(CURRENT_DATE,$1,$2,'Menunggu',$3) RETURNING id_pesanan`,
          [b.metode, b.lokasi, idb]
        );
        const po = r.rows[0].id_pesanan;
        for (const it of b.items) {
          const { rows: [x] } = await client.query(
            'SELECT harga,stok,nama_produk FROM produk WHERE id_produk=$1 FOR UPDATE',
            [+it.id]
          );
          const qty = +it.qty;
          if (!x || qty < 1 || +x.stok < qty) {
            throw new Error(`Stok ${x ? x.nama_produk : 'produk'} tidak cukup`);
          }
          await client.query(
            `INSERT INTO detail_pesanan(jumlah,harga_satuan,subtotal,id_produk,id_pesanan)
             VALUES($1,$2,$3,$4,$5)`,
            [qty, +x.harga, +x.harga * qty, +it.id, po]
          );
          await client.query(
            `UPDATE produk SET stok=stok-$1,
             status_produk=CASE WHEN stok-$1<=0 THEN 'Habis' ELSE status_produk END
             WHERE id_produk=$2`,
            [qty, +it.id]
          );
        }
        await client.query('COMMIT');
        return res.status(201).json({ id: po });
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      } finally {
        client.release();
      }
    }

    if (m === 'GET' && p === 'rekap') {
      admin();
      const J = `FROM detail_pesanan d
                 JOIN produk p ON p.id_produk=d.id_produk
                 JOIN penjual s ON s.id_penjual=p.id_penjual
                 JOIN pesanan ps ON ps.id_pesanan=d.id_pesanan
                 WHERE ps.status_pesanan<>'Batal'`;
      return res.status(200).json({
        penjual: await q(`SELECT s.nama_penjual n,s.jenis_penjual j,SUM(d.subtotal) v ${J} GROUP BY s.nama_penjual,s.jenis_penjual ORDER BY v DESC`),
        jenis: await q(`SELECT s.jenis_penjual n,SUM(d.subtotal) v ${J} GROUP BY s.jenis_penjual`),
        terlaris: await q(`SELECT p.nama_produk n,SUM(d.jumlah) v ${J} GROUP BY p.nama_produk ORDER BY v DESC LIMIT 5`),
        status: await q(`SELECT status_pesanan n,COUNT(*) v FROM pesanan GROUP BY status_pesanan`),
        menipis: await q(`SELECT nama_produk n,stok v FROM produk WHERE stok<30 ORDER BY stok`),
        belumLaku: await q(`SELECT nama_produk n FROM produk WHERE id_produk NOT IN(SELECT id_produk FROM detail_pesanan)`),
        langganan: (await q(`SELECT COUNT(*) v FROM(SELECT id_pembeli FROM pesanan GROUP BY id_pembeli HAVING COUNT(*)>1)t`))[0].v
      });
    }

    return res.status(404).json({ error: 'Rute tidak ditemukan' });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
};
