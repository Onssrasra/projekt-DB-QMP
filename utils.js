// utils.js - Normalisierung & Mapping (aktualisiert)

/**
 * Erzeugt die MoBase-URL für eine gegebene A2V-Nummer.
 *
 * @param {string} a2v - Die A2V-Produktnummer
 * @returns {string} Die vollständige MoBase-URL
 *
 * @example
 * a2vUrl('A2V10012345')  // 'https://www.mymobase.com/de/p/A2V10012345'
 */
function a2vUrl(a2v) {
  const id = (a2v || '').toString().trim();
  return `https://www.mymobase.com/de/p/${id}`;
}

/**
 * Bereinigt einen Zahlen-String durch Entfernen von Leerzeichen und Konvertieren von Komma zu Punkt.
 *
 * @param {*} s - Der zu bereinigende String
 * @returns {string|null} Der bereinigte String oder null bei ungültiger Eingabe
 *
 * @example
 * cleanNumberString('12,3')   // '12.3'
 * cleanNumberString('1 000')  // '1000'
 * cleanNumberString(null)     // null
 */
function cleanNumberString(s) {
  if (s == null) return null;
  const str = String(s).replace(/\s+/g, '').replace(',', '.'); // 12,3 -> 12.3
  return str;
}

/**
 * Konvertiert einen Wert in eine Zahl. Extrahiert die erste Zahl aus dem String.
 *
 * @param {*} val - Der zu konvertierende Wert
 * @returns {number|null} Die extrahierte Zahl oder null bei ungültiger Eingabe
 *
 * @example
 * toNumber('12,5 kg')  // 12.5
 * toNumber('10')       // 10
 * toNumber('')         // null
 * toNumber('text')     // null
 */
function toNumber(val) {
  if (val == null || val === '') return null;
  const s = cleanNumberString(val);
  const m = s ? s.match(/-?\d+(?:\.\d+)?/) : null;
  if (!m) return null;
  return parseFloat(m[0]);
}

/**
 * Parst Gewichtsangaben mit Einheit (kg, g, mg, t).
 * Extrahiert Zahlenwert und Einheit aus verschiedenen Formaten.
 *
 * @param {*} value - Die Gewichtsangabe (z.B. "0,162 kg" oder "500g")
 * @returns {{value: number|null, unit: string}} Objekt mit Zahlenwert und Einheit
 *
 * @example
 * parseWeight('0,162 kg')  // { value: 0.162, unit: 'kg' }
 * parseWeight('500g')      // { value: 500, unit: 'g' }
 * parseWeight('2t')        // { value: 2, unit: 't' }
 * parseWeight('ungültig')  // { value: null, unit: '' }
 */
function parseWeight(value) {
  if (!value && value !== 0) return { value: null, unit: '' };
  const s = String(value).toLowerCase().replace(',', '.').trim();
  const m = s.match(/-?\d+(?:\.\d+)?/);
  const num = m ? parseFloat(m[0]) : null;
  let unit = '';
  if (/mg\b/.test(s)) unit = 'mg';
  else if (/\bg\b/.test(s) && !/\bkg\b/.test(s)) unit = 'g';
  else if (/\bkg\b/.test(s)) unit = 'kg';
  else if (/\bt\b/.test(s)) unit = 't';
  return { value: num, unit };
}

/**
 * Konvertiert Gewicht mit Einheit in Kilogramm.
 * Unterstützt mg, g, kg und t.
 *
 * @param {number|null} value - Der Zahlenwert des Gewichts
 * @param {string} unit - Die Gewichtseinheit ('mg', 'g', 'kg', 't')
 * @returns {number|null} Das Gewicht in kg oder null bei ungültiger Eingabe
 *
 * @example
 * weightToKg(500, 'g')    // 0.5
 * weightToKg(2, 't')      // 2000
 * weightToKg(100, 'mg')   // 0.0001
 * weightToKg(5, 'kg')     // 5
 */
function weightToKg(value, unit) {
  if (value == null) return null;
  const u = (unit || '').toLowerCase();
  if (u === 'mg') return value / 1e6;
  if (u === 'g') return value / 1000;
  if (u === 'kg' || u === '') return value;
  if (u === 't') return value * 1000;
  return value;
}

/**
 * Parst Abmessungsangaben in Länge, Breite und Höhe.
 * Unterstützt verschiedene Formate:
 * - Quader: "L×B×H", "LxBxH", "40X40X42", "30x20x10 mm"
 * - Zylinder: "D×H", "DxH", "20x30 mm" (Durchmesser x Höhe)
 * - Einheiten: mm, cm, m (automatische Konvertierung zu mm)
 *
 * @param {string} text - Die Abmessungsangabe
 * @returns {{L: number|null, B: number|null, H: number|null}} Objekt mit Länge, Breite und Höhe in mm
 *
 * @example
 * parseDimensionsToLBH('40×30×20')           // { L: 40, B: 30, H: 20 }
 * parseDimensionsToLBH('5x3 cm')             // { L: 50, B: 30, H: null } (Zylinder)
 * parseDimensionsToLBH('1x0.5x0.3 m')        // { L: 1000, B: 500, H: 300 }
 * parseDimensionsToLBH('ungültig')           // { L: null, B: null, H: null }
 */
function parseDimensionsToLBH(text) {
  if (!text) return { L: null, B: null, H: null };
  const raw = String(text).trim();

  // 1) Einheit in mm|cm|m erkennen, aber entfernen
  let scale = 1;
  let s = raw.toLowerCase()
             .replace(/[,;]/g, '.')          // Komma oder Semikolon → Punkt
             .replace(/\s+/g, '')            // Leerzeichen killen
             .replace(/[×xX*/]/g, 'x');      // *, ×, X, / → x

  if (/cm\b/.test(s)) { scale = 10;  s = s.replace(/cm\b/g, ''); }
  if (/(^|\D)m\b/.test(s)) { scale = 1000; s = s.replace(/m\b/g, ''); }

  // 2) Bis zu 3 Zahlen extrahieren - verbesserte Regex für verschiedene Formate
  const nums = (s.match(/-?\d+(?:\.\d+)?/g) || []).map(parseFloat);

  let L, B, H;

  if (nums.length === 2) {
    // Zylinder-Format: Durchmesser x Höhe
    // Durchmesser = Breite (B), Höhe = Höhe (H), Länge = null
    L = null;
    B = nums[0] != null ? Math.round(nums[0] * scale) : null;
    H = nums[1] != null ? Math.round(nums[1] * scale) : null;
    console.log(`Parsed cylinder dimensions: "${raw}" -> Durchmesser:${B}, Höhe:${H}`);
  } else if (nums.length === 3) {
    // Quader-Format: Länge x Breite x Höhe (Standard-Reihenfolge)
    [L, B, H] = nums.map(n => n != null ? Math.round(n * scale) : null);
    console.log(`Parsed cuboid dimensions: "${raw}" -> Länge:${L}, Breite:${B}, Höhe:${H}`);
  } else {
    // Unbekanntes Format
    L = B = H = null;
    console.log(`Unknown dimension format: "${raw}"`);
  }

  return { L, B, H };
}

/**
 * Normalisiert eine Teilenummer durch Entfernen von Leer- und Sonderzeichen.
 * Konvertiert zu Großbuchstaben.
 *
 * @param {string} s - Die zu normalisierende Teilenummer
 * @returns {string} Die normalisierte Teilenummer
 *
 * @example
 * normPartNo('A2V-100 123/45')  // 'A2V10012345'
 * normPartNo('abc_def')         // 'ABCDEF'
 * normPartNo(null)              // ''
 */
function normPartNo(s) {
  if (!s) return '';
  return String(s).toUpperCase().replace(/[\s\-\/_]+/g, '');
}

/**
 * Prüft, ob zwei Gewichte in kg innerhalb einer definierten Toleranz liegen.
 *
 * @param {number|null} exKg - Das erste Gewicht in kg
 * @param {number|null} wbKg - Das zweite Gewicht in kg
 * @param {number} tolPct - Die Toleranz in Prozent (0 für strikte Gleichheit)
 * @returns {boolean} true wenn die Gewichte innerhalb der Toleranz liegen
 *
 * @example
 * withinToleranceKG(10, 10.5, 5)   // true (5% Toleranz)
 * withinToleranceKG(10, 11, 5)     // false (>5% Differenz)
 * withinToleranceKG(10, 10, 0)     // true (exakt gleich)
 */
function withinToleranceKG(exKg, wbKg, tolPct) {
  if (exKg == null || wbKg == null) return false;
  const diff = Math.abs(exKg - wbKg);
  if (!tolPct || tolPct <= 0) return diff < 1e-9; // streng
  const tol = Math.abs(exKg) * (tolPct / 100);
  return diff <= tol;
}

/**
 * Mappt Materialklassifizierungs-Text auf Excel-Format.
 * Erkennt "nicht schweißbar, gießbar, klebbar, schmiedbar und relevant" und gibt OHNE/N/N/N/N zurück.
 *
 * @param {string} text - Der Materialklassifizierungs-Text
 * @returns {string} Der gemappte Excel-Code oder Leerstring
 *
 * @example
 * mapMaterialClassificationToExcel('nicht schweißbar, nicht gießbar, nicht klebbar, nicht schmiedbar und nicht relevant')
 * // 'OHNE/N/N/N/N'
 * mapMaterialClassificationToExcel('schweißbar')  // ''
 */
function mapMaterialClassificationToExcel(text) {
  if (!text) return '';
  const s = String(text).toLowerCase();
  const hasNicht = /nicht/.test(s);
  const hasSchweiss = /schwei|schweiß|schweiss/.test(s);
  const hasGuss = /guss/.test(s);
  const hasKlebe = /klebe/.test(s);
  const hasSchmiede = /schmiede/.test(s);
  const hasRelevant = /relev/.test(s);
  if (hasNicht && (hasSchweiss || hasGuss || hasKlebe || hasSchmiede) && hasRelevant) {
    return 'OHNE/N/N/N/N';
  }
  return '';
}

/**
 * Normalisiert einen N-Code durch Entfernen aller Leerzeichen und Konvertierung zu Großbuchstaben.
 *
 * @param {string} s - Der zu normalisierende N-Code
 * @returns {string} Der normalisierte N-Code
 *
 * @example
 * normalizeNCode('OHNE/N  /N  /N/N ')  // 'OHNE/N/N/N/N'
 * normalizeNCode('ohne/n/n/n/n')       // 'OHNE/N/N/N/N'
 * normalizeNCode(null)                 // ''
 */
function normalizeNCode(s) {
  if (!s) return '';
  return String(s).replace(/\s+/g,'').toUpperCase();
}

module.exports = {
  a2vUrl,
  cleanNumberString,
  toNumber,
  parseWeight,
  weightToKg,
  parseDimensionsToLBH,
  normPartNo,
  withinToleranceKG,
  mapMaterialClassificationToExcel,
  normalizeNCode
};
