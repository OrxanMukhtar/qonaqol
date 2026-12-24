# QonaqOl

React/Vite elan kataloqu və Vercel API. Supabase Auth, Storage və PostgreSQL ilə host elan qəbulu üçün konfiqurasiya: [docs/backend-setup.md](docs/backend-setup.md).

## Yerli işə salma

`npm install` və `npm run dev` əmrlərini işlədin. `npm run build` istehsal fayllarını yaradır.

## Məlumat

`DATABASE_URL` təyin edilmədikdə nümunə kataloq istifadə olunur. Postgres üçün `data/schema.sql` cədvəli yaradır. Kataloq sənədləri `catalog_listings.document` sütununda saxlanılır.

## Backend rejimi

`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `SUPABASE_URL`, `SUPABASE_ANON_KEY` və `DATABASE_URL` qurulduqda e-poçt təsdiqli hesab və pending elan qəbulu açılır. SQL sxemi `data/schema.sql` içindədir. Elanlar moderator təsdiqləyənədək kataloqda görünmür. Quraşdırma və yoxlama addımları [backend quraşdırma təlimatı](docs/backend-setup.md)-dədir.

## Nümayiş rejimi

Profil yaratma və seçmə, ev sahibi kabineti, elan yerləşdirmə və redaktə, foto, xəritə, təqvim, qonaqlama təsdiqi və rəylər brauzerin IndexedDB yaddaşında işləyir. Bu profillər həqiqi giriş hesabları deyil və cihazlar arasında paylaşılmır. Backend env dəyişənləri qurulmadıqda bu nümayiş rejimidir.

## QA planı

`docs/QA-plan.md` qəbul meyarlarını və istifadəçi ssenarilərini təsvir edir.

`npm test` qiymət və konfiqurasiya sınaqlarını başladır. `/api/quote` seçilmiş tarixlərin günlük qiymətlərini və yekununu qaytarır. İş bölgüsü `docs/workflow.md` faylındadır.
