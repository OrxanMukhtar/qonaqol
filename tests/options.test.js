import test from 'node:test';
import assert from 'node:assert/strict';
import {districts,bakuDistricts,amenityGroups,amenities} from '../src/options.js';

test('bütün inzibati rayonlar və Bakı şəhər rayonları təkrarsızdır',()=>{
  assert.equal(districts.length,65);
  assert.equal(new Set(districts).size,65);
  assert.ok(districts.includes('Ağdərə'));
  assert.equal(bakuDistricts.length,12);
  assert.equal(new Set(bakuDistricts).size,12);
});

test('xüsusiyyətlər qruplaşdırılıb və təkrarlanmır',()=>{
  assert.ok(amenityGroups.length>=4);
  assert.ok(amenities.length>=20);
  assert.equal(new Set(amenities).size,amenities.length);
});
