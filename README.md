# QonaqOl

React və Vite ilə elan kataloqu. Vercel üçün `api/catalog.js` server funksiyası mövcuddur.

## Yerli işə salma

`npm install` və `npm run dev` əmrlərini işlədin. `npm run build` istehsal fayllarını yaradır.

## Məlumat

`DATABASE_URL` təyin edilmədikdə nümunə kataloq istifadə olunur. Postgres üçün `data/schema.sql` cədvəli yaradır. Kataloq sənədləri `catalog_listings.document` sütununda saxlanılır.

## Hazırkı vəziyyət

Kataloq, xəritə, sevimlilər, qiymət təqvimi və brauzerdə saxlanan elan qaralamaları React-dədir. Hesablar, elan idarəsi, foto saxlama, qonaqlama təsdiqi və rəylər üçün tam server inteqrasiyası hələ tamamlanmayıb. Bu versiyanı tam sistem kimi yayımlamayın.

## QA planı

`docs/QA-plan.md` qəbul meyarlarını və istifadəçi ssenarilərini təsvir edir.

`npm test` qiymət hesabı sınaqlarını işlədir. `/api/quote` seçilmiş tarixlərin günlük qiymətlərini və yekununu qaytarır. İş bölgüsü `docs/workflow.md` faylındadır.
