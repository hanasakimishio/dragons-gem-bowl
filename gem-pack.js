// SPDX-License-Identifier: GPL-3.0-only
import {gemPile} from './gem-pile.js';

// Let the notebook and renderer keep responding while the two pours settle.
self.onmessage=({data:percent})=>{
  self.postMessage({percent,stones:gemPile(percent).stones});
};
