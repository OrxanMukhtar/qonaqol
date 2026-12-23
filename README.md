# QonaqOl

React və Vite ilə elan kataloqu. Vercel üçün `api/catalog.js` server funksiyası mövcuddur.

## Yerli işə salma

`npm install` və `npm run dev` əmrlərini işlədin. `npm run build` istehsal fayllarını yaradır.

## Məlumat

`DATABASE_URL` təyin edilmədikdə nümunə kataloq istifadə olunur. Postgres üçün `data/schema.sql` cədvəli yaradır. Kataloq sənədləri `catalog_listings.document` sütununda saxlanılır.

## Nümayiş rejimi

Profil yaratma və seçmə, ev sahibi kabineti, elan yerləşdirmə və redaktə, foto, xəritə, təqvim, qonaqlama təsdiqi və rəylər brauzerin IndexedDB yaddaşında işləyir. Bu profillər həqiqi giriş hesabları deyil və cihazlar arasında paylaşılmır. Real istifadəyə keçid üçün ortaq hesab, elan və foto xidmətləri hələ lazımdır.

## QA planı

`docs/QA-plan.md` qəbul meyarlarını və istifadəçi ssenarilərini təsvir edir.

`npm test` qiymət hesabı sınaqlarını işlədir. `/api/quote` seçilmiş tarixlərin günlük qiymətlərini və yekununu qaytarır. İş bölgüsü `docs/workflow.md` faylındadır.
