// Soubory v paměti. GPX se v testu jen skládá (zápis a sdílení testuje až
// telefon), ale paměť banneru se čte zpátky, takže obsah musí zůstat —
// náhrada, která zápis zahodí, by předstírala, že si appka nic nepamatuje.
const obsah = new Map();

export const Paths = { cache: '/tmp', document: '/doc' };

export class File {
  constructor(dir, name) { this.uri = name === undefined ? String(dir) : `${dir}/${name}`; }
  get exists() { return obsah.has(this.uri); }
  create() { if (!obsah.has(this.uri)) obsah.set(this.uri, ''); }
  write(t) { obsah.set(this.uri, String(t)); }
  textSync() { return obsah.get(this.uri) ?? ''; }
  delete() { obsah.delete(this.uri); }
  copySync(cil) { obsah.set(cil.uri, obsah.get(this.uri) ?? ''); }
}

// Nahrávání: test si řekne, co „server" odpoví (`nastavNahrani`). Bez
// toho se tváří jako bez signálu — nativní úloha pak spadne bez stavu.
export const UploadType = { BINARY_CONTENT: 0, MULTIPART: 1 };
let nahrani = null;
export function nastavNahrani(f) { nahrani = f; }
export class UploadTask {
  constructor(file, url, volby) { this.file = file; this.url = url; this.volby = volby; }
  async uploadAsync() {
    if (!nahrani) throw new Error('bez signálu');
    return nahrani(this);
  }
}

/** Pro testy: vyprázdní vše, co se „zapsalo". */
export function zapomenVse() { obsah.clear(); }
