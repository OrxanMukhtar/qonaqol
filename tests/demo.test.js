import test from 'node:test';
import assert from 'node:assert/strict';
import {ratingFor} from '../src/demoStore.js';
test('ulduz ortalaması yalnız seçilən elana aiddir',()=>{assert.deepEqual(ratingFor([{homeId:'a',rating:5},{homeId:'a',rating:4},{homeId:'b',rating:1}],'a'),{count:2,average:4.5})});
test('rəy olmayan elan üçün boş nəticə',()=>assert.deepEqual(ratingFor([],'a'),{count:0,average:0}));
