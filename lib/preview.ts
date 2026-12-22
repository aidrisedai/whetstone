/**
 * Runs before the student's app. The preview iframe has an opaque origin, where
 * merely touching localStorage throws and stops the app's script. Stand in a
 * store that lasts as long as the preview; the saved file uses the real one.
 */
const STORAGE_SHIM = `<script>(function(){
["localStorage","sessionStorage"].forEach(function(name){
var api={
getItem:function(k){return Object.prototype.hasOwnProperty.call(this,k)?this[k]:null},
setItem:function(k,v){this[k]=String(v)},
removeItem:function(k){delete this[k]},
clear:function(){Object.keys(this).forEach(function(k){delete this[k]},this)},
key:function(i){var k=Object.keys(this)[i];return k===undefined?null:k}};
Object.defineProperty(api,"length",{get:function(){return Object.keys(this).length}});
Object.defineProperty(window,name,{value:Object.create(api),configurable:true});
});
document.currentScript.remove();
})()</script>`;

/** The student's code as the preview should run it. Never save or show this version. */
export function previewDoc(code: string): string {
  // Stay behind the doctype, or the page renders in quirks mode.
  const doctype = /^\s*<!doctype[^>]*>/i.exec(code)?.[0] ?? "";
  return doctype + STORAGE_SHIM + code.slice(doctype.length);
}
