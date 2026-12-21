// SPDX-License-Identifier: GPL-3.0-only
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { languages, readLanguage } from '../jeweller/language.js';
import { cabinet } from '../jeweller/cabinet.js';
import { shades, cuts, lights } from '../gem-mix.js';

test('a fresh visit and an unavailable storage area default to Chinese', () => {
  assert.equal(readLanguage(), 'zh');
  const original=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  try {
    for(const [saved,expected] of [['ja','ja'],['en','en'],['xx','zh'],['toString','zh']]){
      Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:()=>saved}});
      assert.equal(readLanguage(),expected);
    }
    Object.defineProperty(globalThis,'localStorage',{configurable:true,get(){throw Error('Blocked');}});
    assert.equal(readLanguage(),'zh');
  } finally {
    if(original)Object.defineProperty(globalThis,'localStorage',original);
    else delete globalThis.localStorage;
  }
});

test('each language covers the same controls, preset IDs and options', () => {
  const html=cabinet+['index.html','credits.html'].map(name=>readFileSync(new URL('../'+name,import.meta.url),'utf8')).join('');
  for(const words of Object.values(languages)){
    assert.deepEqual(Object.keys(words).sort(),Object.keys(languages.zh).sort());
    assert.deepEqual(Object.keys(words.presets).sort(),['candy','hoard','moon','white']);
    for(const [key,options] of [['shades',shades],['cuts',cuts],['sources',lights]]){
      assert.equal(words[key].length,options.length);
    }
    assert.equal(words.bowls.length,(cabinet.match(/data-bowl=/g)??[]).length);
    for(const [,path] of html.matchAll(/data-(?:text|label|tip|placeholder)="([^"]+)"/g)){
      const label=path.split('.').reduce((value,key)=>value[key],words);
      assert.ok(typeof label==='string'&&label.trim().length>0,path);
    }
  }
});
