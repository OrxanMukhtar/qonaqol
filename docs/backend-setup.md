# QonaqOl backend: quraşdırma və ilk elanların qəbulu

## Hazır olan axın

- Supabase Auth e-poçt/şifrə qeydiyyatını, e-poçt təsdiqini və sessiyanı idarə edir. Qonaqlar qeydiyyatsız elanlara baxa bilər; ev sahibi elanı üçün hesabla giriş lazımdır.
- Elan şəkilləri Supabase Storage-da hər ev sahibinin ayrıca qovluğuna yüklənir.
- Vercel-dəki `/api/listings` endpoint-i Supabase hesabını təsdiqləyir və elanı PostgreSQL-ə `pending` statusu ilə yazır.
- Sayt yalnız moderatorun təsdiqlədiyi elanları açıq kataloqda göstərir. Gözləyən elan ev sahibinin kabinetində və moderasiya cədvəlində görünür.
- Zəng və WhatsApp əlaqəsi birbaşa qalır. Bu mərhələ elan qəbulu və moderasiya üçündür; onlayn rezervasiya/ödəniş və serverdə saxlanan qonaq rəyləri növbəti mərhələlərdir.

## Lazım olan xidmətləri qoşmaq

1. Supabase layihəsi yaradın. Azərbaycan üçün Frankfurt regionu münasib başlanğıc seçimidir. Layihə URL-i, anon/publishable key və pooled PostgreSQL connection string-i götürün.
2. Supabase SQL Editor-da `data/schema.sql` faylını işə salın. Bu, əvvəlki elan cədvəlini yeniləyir, status və sahib sahələrini, şəkil bucket-ini və Storage qaydalarını yaradır.
3. Supabase Auth → URL Configuration bölməsində production Site URL-i `https://qonaqol-rosy.vercel.app` edin. Redirect URLs siyahısına `http://localhost:5173` və production ünvanını əlavə edin.
4. Real istifadəçiləri qeydiyyata almamışdan əvvəl Auth bölməsində təsdiqlənmiş göndərən domeni və SMTP xidmətini qurun. API təsdiqlənmiş e-poçt hesabı tələb edir.
5. Vercel layihəsində Production və Preview mühitlərinə bu environment dəyişənlərini əlavə edin:
   - `DATABASE_URL`: Supabase Connect panelindəki pooled Postgres URI; SSL parametrlərini saxlayın.
   - `SUPABASE_URL` və `SUPABASE_ANON_KEY`: serverdə hesabı yoxlamaq üçün.
   - `VITE_SUPABASE_URL` və `VITE_SUPABASE_ANON_KEY`: brauzerdə giriş və şəkil yükləmə üçün eyni layihə URL-i və public key.
6. Eyni beş dəyəri yerli, git-ə düşməyən `.env` faylında da yazın. `.env` və service-role key-i repoya göndərməyin. Vercel-də env dəyişənləri əlavə ediləndən sonra redeploy edin.

## Moderasiya və elan yayımı

Elan uğurla gələndə `catalog_listings` cədvəlinə `status='pending'` kimi yazılır. `document` JSON sahəsindən ev sahibinin telefonu, koordinat, şəkillər, qiymət və təsvirə baxın. Ev sahibi və əmlak məlumatını telefonla yoxlayın. Sonra Supabase SQL Editor-da:

```sql
UPDATE catalog_listings SET status='approved', review_note=NULL WHERE id='LISTING_ID';
UPDATE catalog_listings SET status='rejected', review_note='Dəyişdirilməli hissələri qısa yazın' WHERE id='LISTING_ID';
```

Təsdiqlənən elan `/api/catalog` cavabına və ümumi xəritəyə çıxır. Ev sahibi kabinetində pending/approved/rejected statusu görünür. Rədd edəndə düzəltməli hissəni konkret qeyd edin.

## İlk qəbul üçün qısa yoxlama planı

- Qonaq, sonra ev sahibi hesabı yaradıb hər iki e-poçtu təsdiqləyin.
- Ev sahibi 1–12 şəkil və xəritə nöqtəsi ilə elan göndərsin. Elan kabinetdə və DB-də pending görünsün, açıq axtarışda çıxmasın.
- Elanı təsdiqləyin; kataloqda və xəritədə göründüyünü yoxlayın.
- Qonaq hesabı, təsdiqlənməmiş e-poçt, yanlış koordinat, şəkilsiz elan və başqa sahib qovluğuna aid şəkil ünvanı ilə cəhd edin. Sorğular rədd edilməlidir.
- Çıxış, giriş, refresh və başqa cihazdan elan/status məlumatlarının saxlanmasını yoxlayın.
- Moderasiya növbəsi təyin edin. Başlanğıcda gündə ən azı səhər və günortadan sonra baxıb, eyni gün cavab hədəfi qoyun.

## Yerli işə salma

`.env.example` faylını `.env` kimi köçürüb beş dəyəri doldurun, SQL sxemini tətbiq edin, sonra `npm install` və `npm run dev` işlədin.
