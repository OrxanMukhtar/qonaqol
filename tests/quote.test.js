import test from 'node:test';
import assert from 'node:assert/strict';
import {quoteStay} from '../lib/catalog.js';
const home={basePrice:100,weekendPrice:140,customPrices:{'2026-12-26':175},bookedDates:['2026-12-27']};
test('günlük qiymətləri və xüsusi qiyməti hesablayır',()=>{
 const q=quoteStay(home,'2026-12-24','2026-12-27');
 assert.deepEqual(q.days.map(d=>d.price),[100,140,175]);assert.equal(q.total,415);assert.equal(q.available,true);
});
test('dolu gecəni göstərir',()=>assert.equal(quoteStay(home,'2026-12-26','2026-12-28').available,false));
test('yanlış və uzun müddəti qəbul etmir',()=>{assert.throws(()=>quoteStay(home,'2026-02-30','2026-03-02'),RangeError);assert.throws(()=>quoteStay(home,'2026-12-24','2026-12-24'),RangeError);assert.throws(()=>quoteStay(home,'2026-01-01','2027-01-01'),RangeError)});
