# JajanKampus (Supabase + GitHub + Vercel)

## Cara Pasang
1. **Supabase**: Buat proyek baru -> buka **SQL Editor** -> jalankan isi file `supabase.sql`.
2. **Database URL**: Buka **Connect** (atau **Project Settings -> Database**) di Supabase, salin **Connection string** (Transaction/Session pooler).
3. **Foto Produk**: Pastikan 10 file foto `.jpg` produk ada di folder `public/images/` (`kopi-susu-gula-aren.jpg`, `es-teh-lemon.jpg`, `risol-mayo.jpg`, `cireng-bumbu-rujak.jpg`, `keripik-pisang.jpg`, `brownies-cup.jpg`, `donat-mini.jpg`, `nasi-ayam-geprek.jpg`, `basreng.jpg`, `pisang-coklat.jpg`).
4. **GitHub & Vercel**: Ekstrak ZIP ini, push ke repository GitHub, lalu import ke **Vercel**.
5. **Environment Variables di Vercel**:
   - `DATABASE_URL` = connection string PostgreSQL dari Supabase
   - `ADMIN_KEY` = kunci login admin (default: `admin123`)
6. Klik **Deploy** di Vercel.
