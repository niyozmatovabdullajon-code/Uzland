# Uzland · Qo‘qon

## Birinchi bosqich

Kirish ekranidan **Qo‘qonni kezish** erkin sayrni ochadi. **Asosiy sayohat** profil va Nursuxdan boshlanadigan avvalgi yo‘nalishni saqlaydi. Sinov uchun Admin menyusidagi **6. Xudoyorxon O‘rdasi** tugmasini ishlating. Sayrda ekrandagi doirani suring yoki WASD va yo‘nalish tugmalaridan foydalaning. Xarita orqali manzil tanlash avtomatik yurishni boshlaydi. Qo‘lda boshqarish uni bekor qiladi.

## Kod tahlili

Boshlang‘ich nusxa 7671546. React sahnalarini App.tsx boshqaradi. Pasport va o‘yinchi profili ikkita alohida mahalliy yozuvda saqlanadi. 20 hududning ma’lumotlari districtsData.ts da. Avvalgi sahnalar alohida render sikllari bilan ishlaydi. Oldin asosiy modul barcha sahnalarni birdan yuklagan. Endi 11 ta komponent kerak bo‘lganda yuklanadi. Three.js birinchi ekranga zarur bo‘lgani uchun asosiy JS hajmi hanuz katta.

Oltinchi bosqichning yo‘l va Bekobod qismlari QoqonStage6View ichida qoladi. qoqon_city xabari kelganda App eski sahnani yopadi va Journey ni ochadi. O‘rda oldida RoyalArcheryModal ochiladi. G‘alaba 300 tanga va 6-bosqich belgisini beradi. Erkin sayr belgi yoki tanga bermaydi. Eski yo‘l modulidagi shahar geometriyasi va triggerlar hali faylda mavjud. Yangi maydonda eski shahar oralig‘idagi reklama nuqtalari takrorlanmaydi.

## src/kokand

| Modul | Mas’uliyati |
| --- | --- |
| Journey.tsx, journey.css | O‘zbekcha va inglizcha interfeys, joystick, ovoz, retseptlar |
| world.ts | WebGL, kamera, yorug‘lik, dinamik piksel zichligi, fon rejimida pauza va resurslarni bo‘shatish |
| navigation.ts | Xarita, manzillar, rasta chegaralari va harakat |
| architecture.ts | O‘rda, peshtoq, mahalla, ariq, daraxtlar va osmon |
| people.ts | Tana qismlari, yurish, suhbat ishoralari, nafas va qo‘l silkitish |
| kitchen.ts | Uch taomning masalliqlari va bug‘ hamda uchqunlar |
| shapes.ts | Geometriyani qayta ishlatish va InstancedMesh guruhlari |

## Resurslar va cheklovlar

public/kokand ichidagi portal.webp va valley.webp ushbu loyiha uchun yaratilgan badiiy teksturalar. Saroy tarixiy o‘lchovlar asosida tiklanmagan. Odamlar va mahsulotlar protsedurali modellardan qurilgan. Retseptlar uch bosishli namoyish bo‘lib, somsa uchun alohida tandir sahnasi yo‘q. dawn.mp3 32 soniyali original aralash audio. Brauzer ovozga ruxsat berganidan keyin boshlanadi. Ayrim qurilmalarda yana bir marta ekranga tegish lozim.

## Sinov

Loyihadagi bun.lock bo‘yicha paketlarni o‘rnating. npm ishlatilganda Vite va esbuild peer versiyalari orasida ziddiyat bo‘lishi mumkin. Sinovda npm install --legacy-peer-deps ishlatildi.

- npm run lint
- npm run build
- node --test tests/kokand.test.mjs (Node 24)
- Brauzerda sayr, xarita, choyxona, profil va oltinchi bosqichdagi kamondan otish oynasini tekshiring.
- Haqiqiy Android Chrome hamda iOS Safari qurilmalarida sovuq yuklanish, batareya, kadr vaqti va sahnalar orasidagi xotira sarfi alohida o‘lchanishi lozim. Harakat testidagi turli vaqt qadamlari qurilmaning FPS natijasi emas.
