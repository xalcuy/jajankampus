-- Jalankan script ini di SQL Editor Supabase
CREATE TABLE IF NOT EXISTS penjual (
  id_penjual SERIAL PRIMARY KEY,
  fakultas VARCHAR(100) NOT NULL,
  jenis_penjual VARCHAR(20) NOT NULL,
  nama_penjual VARCHAR(100) NOT NULL,
  no_wa VARCHAR(15) NOT NULL
);

CREATE TABLE IF NOT EXISTS kategori (
  id_kategori SERIAL PRIMARY KEY,
  nama_kategori VARCHAR(50) NOT NULL
);

CREATE TABLE IF NOT EXISTS pembeli (
  id_pembeli SERIAL PRIMARY KEY,
  nama_pembeli VARCHAR(100) NOT NULL,
  fakultas VARCHAR(100) NOT NULL,
  no_wa VARCHAR(15) NOT NULL
);

CREATE TABLE IF NOT EXISTS produk (
  id_produk SERIAL PRIMARY KEY,
  nama_produk VARCHAR(100) NOT NULL,
  deskripsi_produk VARCHAR(255) NOT NULL,
  stok INT NOT NULL,
  status_produk VARCHAR(20) NOT NULL,
  harga NUMERIC(10,2) NOT NULL,
  id_penjual INT NOT NULL REFERENCES penjual(id_penjual),
  id_kategori INT NOT NULL REFERENCES kategori(id_kategori)
);

CREATE TABLE IF NOT EXISTS pesanan (
  id_pesanan SERIAL PRIMARY KEY,
  status_pesanan VARCHAR(20) NOT NULL,
  tgl_pesanan DATE NOT NULL DEFAULT CURRENT_DATE,
  metode_bayar VARCHAR(20) NOT NULL,
  lokasi_ambil VARCHAR(100) NOT NULL,
  id_pembeli INT NOT NULL REFERENCES pembeli(id_pembeli)
);

CREATE TABLE IF NOT EXISTS detail_pesanan (
  id_detail SERIAL PRIMARY KEY,
  subtotal NUMERIC(12,2) NOT NULL,
  jumlah INT NOT NULL,
  harga_satuan NUMERIC(10,2) NOT NULL,
  id_produk INT NOT NULL REFERENCES produk(id_produk),
  id_pesanan INT NOT NULL REFERENCES pesanan(id_pesanan)
);

INSERT INTO penjual(nama_penjual,jenis_penjual,fakultas,no_wa) VALUES
('Nadia Putri','Perorangan','Fakultas Sains dan Teknologi','081200000001'),
('HMJ Ilmu Komputer','Organisasi','Fakultas Sains dan Teknologi','081200000002'),
('Raka Maulana','Perorangan','Fakultas Ushuluddin dan Humaniora','081200000003'),
('UKM Koperasi Mahasiswa','Organisasi','Tingkat Universitas','081200000004'),
('Salsa Aulia','Perorangan','Fakultas Ekonomi dan Bisnis Islam','081200000005');

INSERT INTO kategori(nama_kategori) VALUES
('Kopi dan Minuman'),('Gorengan'),('Makanan Ringan'),('Kue dan Roti'),('Makanan Berat');

INSERT INTO pembeli(nama_pembeli,fakultas,no_wa) VALUES
('Ahmad Fauzi','Fakultas Syariah dan Hukum','085200000001'),
('Nur Aisyah','Fakultas Tarbiyah dan Keguruan','085200000002'),
('Dimas Prasetyo','Fakultas Sains dan Teknologi','085200000003'),
('Putri Ramadhani','Fakultas Dakwah dan Komunikasi','085200000004'),
('Farhan Alfarizi','Fakultas Ekonomi dan Bisnis Islam','085200000005');

INSERT INTO produk(nama_produk,deskripsi_produk,harga,stok,status_produk,id_penjual,id_kategori) VALUES
('Kopi Susu Gula Aren','Kopi susu dingin, cup 16 oz',12000,40,'Tersedia',1,1),
('Es Teh Lemon','Teh dingin segar dengan lemon',5000,60,'Tersedia',1,1),
('Risol Mayo','Risol isi mayones, smoked beef, telur',4000,50,'Tersedia',2,2),
('Cireng Bumbu Rujak','Cireng goreng dengan bumbu rujak',5000,45,'Tersedia',3,2),
('Keripik Pisang','Keripik pisang manis renyah',8000,30,'Tersedia',3,3),
('Brownies Cup','Brownies coklat dalam cup',7000,25,'Tersedia',4,4),
('Donat Mini','Donat mini isi 6 pcs, sistem pre-order',6000,35,'Pre-order',4,4),
('Nasi Ayam Geprek','Nasi ayam geprek, sistem pre-order',15000,20,'Pre-order',2,5),
('Basreng','Bakso goreng pedas daun jeruk',8500,28,'Tersedia',5,3),
('Pisang Coklat','Pisang goreng isi coklat keju',5000,40,'Tersedia',5,2);

INSERT INTO pesanan(tgl_pesanan,metode_bayar,lokasi_ambil,status_pesanan,id_pembeli) VALUES
('2026-10-20','QRIS','Kantin FST','Diambil',1),
('2026-10-21','Tunai','Depan Perpustakaan','Diambil',2),
('2026-10-22','Transfer','Lobi Fakultas','Dibayar',3),
('2026-10-23','QRIS','Kantin FST','Diambil',1),
('2026-10-24','Tunai','Gerbang Kampus 3','Dibayar',4),
('2026-10-25','QRIS','Depan Perpustakaan','Batal',5),
('2026-10-26','Transfer','Kantin FST','Dibayar',2),
('2026-10-27','Tunai','Lobi Fakultas','Menunggu',3);

INSERT INTO detail_pesanan(jumlah,harga_satuan,subtotal,id_produk,id_pesanan) VALUES
(2,12000,24000,1,1),(3,4000,12000,3,1),(2,5000,10000,4,2),(1,5000,5000,2,2),
(1,15000,15000,8,3),(2,5000,10000,2,3),(2,7000,14000,6,4),(1,12000,12000,1,4),
(3,6000,18000,7,5),(2,4000,8000,3,5),(1,8000,8000,9,6),(1,7000,7000,6,6),
(2,8000,16000,5,7),(1,5000,5000,4,7),(2,15000,30000,8,8),(1,12000,12000,1,8);
