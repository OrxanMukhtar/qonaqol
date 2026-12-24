# QonaqOl backend: quraşdırma və ilk elanların qəbulu

## Hazır olan axın

- Supabase Auth e-poçt/şifrə qeydiyyatını, e-poçt təsdiqini və sessiyanı idarə edir. Qonaqlar qeydiyyatsız elanlara baxa bilər; ev sahibi elanı üçün hesabla giriş lazımdır.
- Elan şəkilləri Supabase Storage-da hər ev sahibinin ayrıca qovluğuna yüklənir.
- Vercel-dəki `/api/listings` endpoint-i Supabase hesabını təsdiqləyir və elanı PostgreSQL-ə `pending` statusu ilə yazır.
- Sayt yalnız moderatorun təsdiqlədiyi elanları açıq kataloqda göstərir. Gözləyən elan ev sahibinin kabinetində və moderasiya cədvəlində görünür.
- Zəng və WhatsApp əlaqəsi birbaşa qalır. Bu mərhələ elan qəbulu və moderasiya üçündür; onlayn rezervasiya/ödəniş və serverdə saxlanan qonaq rəyləri növbəti mərhələlərdir.
- Elan moderasiyası yalnız `catalog_moderators` cədvəlində ayrıca səlahiyyət verilmiş hesabda saytdakı “Gözləyən elanlar” panelində açılır.
- Rəylər sifariş sistemi olmadan ev sahibinin verdiyi birdəfəlik qonaq kodu ilə işləyir. Qonaq təsdiqlənmiş hesabla həmin evin səhifəsində kodu daxil edir. Kod 30 günə bitir, bir dəfə işləyir və eyni hesab bir evə ikinci rəy yaza bilmir. Bu ev sahibinin qonaqlama bitdiyinə dair təsdiqidir; platformadan kənar qonaqlama ayrıca yoxlanmır.

## Lazım olan xidmətləri qoşmaq

1. QonaqOl üçün mövcud Supabase layihəsindən istifadə edin. Layihə London (West Europe) regionundadır. Project URL və anon/publishable key-i götürün; ayrıca DB parolu tələb olunmur.
2. Supabase SQL Editor-da `data/schema.sql` faylını işə salın. Bu, əvvəlki elan cədvəlini yeniləyir, status/sahib sahələrini, RLS qaydalarını, şəkil bucket-ini və Storage siyasətlərini yaradır.
2a. Rəyləri aktivləşdirmək üçün `data/reviews.sql` faylını ayrıca işə salın. Bu, yalnız ev sahibinin öz təsdiqlənmiş elanları üçün kod yaratmasına, qonaqların isə birdəfəlik kodla rəy göndərməsinə imkan verən cədvəlləri və RLS siyasətlərini yaradır.
3. Supabase Auth → URL Configuration bölməsində production Site URL-i `https://qonaqol-rosy.vercel.app` edin. Redirect URLs siyahısına `http://localhost:5173` və production ünvanını əlavə edin.
4. Real istifadəçiləri qeydiyyata almamışdan əvvəl Auth bölməsində təsdiqlənmiş göndərən domeni və SMTP xidmətini qurun. API təsdiqlənmiş e-poçt hesabı tələb edir.
5. Vercel layihəsində Production və Preview mühitlərinə bu environment dəyişənlərini əlavə edin:
   - `SUPABASE_URL` və `SUPABASE_ANON_KEY`: serverdə hesabı yoxlamaq üçün.
   - `VITE_SUPABASE_URL` və `VITE_SUPABASE_ANON_KEY`: brauzerdə giriş və şəkil yükləmə üçün eyni layihə URL-i və public key.
6. Layihə URL-i və public anon key-i müvafiq dörd Vercel dəyişəninə yazın (server və browser cütləri eyni dəyərlərdir). Eyni dəyərləri yerli, git-ə düşməyən `.env` faylında da yazın. `.env` və service-role key-i repoya göndərməyin. Vercel-də env dəyişənləri əlavə ediləndən sonra redeploy edin.

## Moderatora giriş vermək

`data/schema.sql`-i SQL Editor-da işlədikdən sonra istifadəçi saytda hesab yaradıb e-poçtunu təsdiqləsin. Sonra yalnız rəhbər kimi seçdiyiniz hesabı moderator cədvəlinə əlavə edin:

```sql
INSERT INTO public.catalog_moderators (user_id)
SELECT id FROM auth.users WHERE lower(email)=lower('MODERATOR_EMAIL')
ON CONFLICT (user_id) DO NOTHING;
```

`MODERATOR_EMAIL`-i təsdiqlənmiş QonaqOl hesabının e-poçtu ilə əvəz edin. Həmin hesab yenidən daxil olduqdan sonra baş menyuda “Gözləyən elanlar” görünür. Paneldə elan şəkli, təsviri, bölgəsi və qiyməti yoxlanır; “Təsdiqlə” kataloqa çıxarır, “Düzəliş üçün qaytar” səbəb qeydi ilə sahibin kabinetində göstərir. Moderator səlahiyyətini ləğv etmək üçün `DELETE FROM public.catalog_moderators WHERE user_id='USER_UUID';` işlədin.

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

`.env.example` faylını `.env` kimi köçürüb Supabase URL və public key-i doldurun, SQL sxemini tətbiq edin, sonra `npm install` və `npm run dev` işlədin.
