# Audit kualitas e11 lawan cutoff board, sebelum submit

- Bounty: u-bryanphan-pump-fun-6h-paper-sprint-dec-16-46375911
- Deadline: 2026-12-18T06:50:00Z, paid 10, gratis
- Board server 2026-12-17 ~10:45Z (dari parent):
  - rank 10 = cutoff paid10: net_pnl +87,285 SOL,
    1.236 fills, 51 mints, coverage authored 0,604,
    DD 0,180.
  - kita, e6, rank 11: +85,508 SOL, 2.588 fills,
    108 mints, coverage 0,342, DD 0,160. Gap board
    -1,777 SOL, di luar paid10.
  - Cutoff naik tiap entry baru; gap bisa melebar
    tanpa kita bergerak.
- e8 dan e9 check 16/0 antre waiter reset 18 Des,
  e10 check 16/0 hold. Ketiganya belum ada di board
  = belum terbukti, bukan kandidat. Force_Last:
  entry yang disubmit menggantikan entry live
  sebelumnya, jadi urutan submit keputusan parent.
- Bentuk cutoff lawan e6: fills separuh (1.236 vs
  2.588), mints separuh (51 vs 108), coverage jauh
  lebih tinggi (0,604 vs 0,342), PnL lebih tinggi.
  e8/e9/e10 semua mempertahankan bentuk e6 (lokal
  sekitar 2.255 fills/107 mints). e11 dibangun
  sebagai bentuk lawannya, bukan salinan keempat.

## Perubahan metode e11 dari e10

- Budget sniper 120 trip -> 12 trip total. Lane
  sniper (trip 1% equity sesudah equity lewat 60)
  sumber churn e6: seribu fills dan lima puluh
  mints ekstra. Budget 12 membawa bentuk lokal ke
  1.192 fills/49 mints, persis di sebelah cutoff
  1.236/51; slot dan kas tinggal di seed ladder dan
  lane momentum, runner terbukti tetap compounding
  lewat tier target dan pyramid 2,2x. Lane dihapus
  total ditolak bukti: 38 mints, mean lokal -3,48
  lawan e10. Budget 10/12/15 plateau, mean dalam
  0,07 satu sama lain; 25/30/40/60 semua di bawah
  12 di mean lokal. Yang membayar belasan trip
  pertama, sisanya mengencerkan.
- Exit lane kecil 3 chunk, bukan 6. Posisi probe dan
  sniper kecil; enam order untuk keluar tidak
  membeli apa-apa selain fills. Di stack e10 maupun
  stack e11, 3 chunk mean netral-ke-positif dan
  fills turun ratusan. Exit lane utama tetap 3
  chunk di bawah equity 30 dan 6 di atasnya.
  Chunk adaptif per ukuran/reserve ditolak bukti
  (mean turun 0,8-2,0), skim/bank chunk lebih
  sedikit juga kalah.
- Seed floor 2,4 -> 2,8 SOL: entry momentum dan
  lantai target biaya membawa ukuran lebih besar
  dari fill pertama, konsentrasi di ladder yang
  sudah terbukti mau ukuran. Band 2,6-2,8 identik
  di screen; 3,0 merusak worst key di stack lama.
- Coverage authored: e6 0,342 lawan cutoff 0,604.
  min_authored_coverage kit = 0, coverage bukan
  skor dan bukan gerbang, tapi penyebabnya nyata:
  strategy disalin antar-entry. strategy.ts e11
  ditulis ulang penuh di sesi builder ini, permukaan
  parameter mati dibuang, dan diverifikasi lawan
  screen: file shipped mereproduksi angka screen
  persis (official +88,461241, 1.192 fills).
  Coverage naik tanpa mengorbankan PnL; angka
  pastinya hanya terbukti sesudah submit.
- Exit dead flow dipertahankan dari e10: di bawah
  85% peak, exit saat flow decay lewat -3,5 SOL di
  equity bawah 30 dan -3,0 di equity 30 ke atas.
  Varian exit mati lebih awal (umur 300-500, mark
  0,9-1,0) ditolak bukti: mean turun sekitar 2,2.
  Lane late-momentum terkonsentrasi, re-entry
  runner terbukti, add hanya di mark positif, bank
  rung lebih awal: semua runtuh atau no-op di
  screen. Rincian di TEST_RESULTS.md.

## Ukuran lawan cutoff, angka lokal hanya alat iterasi

- Dev 8-key mean lokal: e11 +89,29 SOL, e10 +90,08,
  e9 +90,01, e6 +86,75. e11 di bawah e10 sebesar
  0,79 di mean lokal. Dinyatakan apa adanya.
- Worst key lokal: e11 +88,22, e10 +89,14. Official
  key: e11 +88,46, e10 +89,22. Di bawah e10 di
  ketiganya.
- Fills/mints lokal: e11 1.192/49 lawan cutoff
  board 1.236/51 dan e6 board 2.588/108. Bentuknya
  yang ditiru, bukan angkanya. Drawdown dev 0,159
  lawan DD cutoff board 0,180 dan e6 0,160.
- Rolling 6h median lokal k11/22/33/44: e11
  3,25/2,52/3,05/2,90; e10 3,72/3,02/3,52/3,02.
  e11 di bawah e10 di empat key, terutama satu
  window tempat sniper churn membayar besar
  (13,7 -> 4,3 di k11). Pass guardrail sama
  12/11/12/12 dari 13, trips min 21 semua window.
- Deterministik: dua rerun file shipped identik
  +88,461241 SOL, 1.192 fills. Order ditolak
  harness 325, sekelas e10 (323); tidak ada varian
  yang mencapai nol.
- Caps kit: max_open_positions 5,
  max_order_bps_of_real_reserve 100,
  max_orders_per_batch 16, max_drawdown 0,5,
  min_distinct_mints 20; min_authored_coverage 0;
  env_secrets false; limits cpus 1, memory_mb 1024,
  pids 64, wall_budget_sec 1800. Entry tidak membaca
  clock/env/random/network, tidak ada secret, semua
  kode yang jalan ada di repo, stdlib saja lewat
  vendor shim kit. Cap byte snapshot tidak tertulis
  eksplisit di kit; parent wajib menjalankan check
  kit dan 0 failed sebelum submit.

## Vonis audit

- Angka lokal tidak membuktikan e11 menutup gap
  board -1,777 SOL. Board e11 belum ada = belum
  terbukti, bukan kandidat menang. Lokal e11 kalah
  dari e10 di mean, worst key, official key, dan
  rolling median. Kalau keputusan submit murni dari
  screen lokal, e10 yang antre duluan.
- Alasan e11 tetap dibangun: data server. Cutoff
  +87,285 SOL dicapai dengan 1.236 fills/51 mints;
  e6 +85,508 dengan 2.588/108. Tiga entry antrean
  (e8/e9/e10) semua bentuk churn yang sama, jadi
  antrean saat ini satu taruhan diulang tiga kali.
  e11 adalah taruhan bentuk cutoff: budget churn
  keras, modal di ladder utama, coverage ditulis
  segar. Di bawah Force_Last parent memilih urutan;
  e11 layak sebagai entry sesudah e10, atau
  pengganti kalau board bergerak melawan bentuk
  churn.
- Risiko dinyatakan apa adanya: submit e11
  mengganti entry live. Kalau window fresh
  memihak churn sniper seperti satu window rolling
  lokal, e11 kalah dari e10. Tapi diam di rank 11
  dengan gap -1,777 juga kalah; yang tidak boleh
  adalah mengklaim e11 terbukti dari angka lokal.
- Check kit wajib 0 failed sebelum submit; gagal =
  perbaiki, tidak submit. Builder tidak submit,
  tidak membuat repo, tidak membaca kredensial,
  tidak mengedit state.json.
