import {wrapped} from './models.mjs';
import assert from 'node:assert/strict';
const w='aa bb cc dd\r\nee ff gg hh\r\nii jj kk ll';
for(const t of ['Seed phrase:\n'+w,w+'\r\nWiederherstellungswörter','🔐 Backup words\n'+w]){
 assert.deepEqual(wrapped(t),[{start:t.indexOf(w),end:t.indexOf(w)+w.length}]);
}
for(const label of ['Example seed phrase','Reading list','Recovery phrase\n']) assert.equal(wrapped(label+'\n'+w).length,0);
