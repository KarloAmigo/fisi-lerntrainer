// Aufgaben-Generatoren für den Rechentrainer.
// Jeder Generator erzeugt bei jedem Aufruf eine neue Zufallsaufgabe
// inklusive Musterlösung (Rechenweg).

export type Field =
  | { kind: 'number'; label: string; answer: number; tolerance: number; unit?: string }
  | { kind: 'ip'; label: string; answer: string }
  | { kind: 'base'; label: string; answer: number; base: 2 | 10 | 16 }
  | { kind: 'text'; label: string; answer: string }
  | { kind: 'ipv6'; label: string; blocks: number[]; mode: 'short' | 'full' };

export interface Task {
  prompt: string;
  hint?: string;
  fields: Field[];
  solution: string[];
}

export interface Generator {
  id: string;
  name: string;
  topic: string;
  description: string;
  generate: () => Task;
}

// ---------- Hilfsfunktionen ----------

const rnd = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;
const pick = <T,>(arr: readonly T[]): T => arr[rnd(0, arr.length - 1)];
export const fmt = (n: number, digits = 2) =>
  n.toLocaleString('de-DE', { maximumFractionDigits: digits });
const round = (n: number, digits = 2) => Math.round(n * 10 ** digits) / 10 ** digits;

const ipToInt = (ip: string) =>
  ip.split('.').reduce((acc, o) => ((acc << 8) + Number(o)) >>> 0, 0);
const intToIp = (n: number) => [24, 16, 8, 0].map((s) => (n >>> s) & 255).join('.');
const maskFromPrefix = (p: number) => (p === 0 ? 0 : (0xffffffff << (32 - p)) >>> 0);

function randomPrivateIp(): string {
  const t = rnd(0, 2);
  if (t === 0) return `10.${rnd(0, 255)}.${rnd(0, 255)}.${rnd(1, 254)}`;
  if (t === 1) return `172.${rnd(16, 31)}.${rnd(0, 255)}.${rnd(1, 254)}`;
  return `192.168.${rnd(0, 255)}.${rnd(1, 254)}`;
}

const toBin = (n: number, width = 8) => n.toString(2).padStart(width, '0');
const groupBin = (s: string) => s.replace(/(.{4})(?=.)/g, '$1 ');

// ---------- Antworten prüfen ----------

export function parseNumber(input: string): number | null {
  let s = input.trim().replace(/\s/g, '');
  if (!s) return null;
  // Deutsche Schreibweise erlauben: "1.234,5" oder "12,5"
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

export function checkField(f: Field, input: string): boolean {
  switch (f.kind) {
    case 'number': {
      const n = parseNumber(input);
      return n !== null && Math.abs(n - f.answer) <= f.tolerance + 1e-9;
    }
    case 'ip':
      return input.replace(/\s/g, '') === f.answer;
    case 'base': {
      let s = input.trim().replace(/\s/g, '').toLowerCase();
      if (f.base === 16) s = s.replace(/^0x/, '');
      if (f.base === 2) s = s.replace(/^0b/, '');
      const valid = f.base === 2 ? /^[01]+$/ : f.base === 16 ? /^[0-9a-f]+$/ : /^\d+$/;
      return valid.test(s) && parseInt(s, f.base) === f.answer;
    }
    case 'text':
      return input.replace(/\s/g, '').toLowerCase() === f.answer.toLowerCase();
    case 'ipv6': {
      const s = input.replace(/\s/g, '').toLowerCase();
      if (f.mode === 'full') return s === fullIPv6(f.blocks);
      const parsed = expandIPv6(s);
      // Gleiche Adresse UND maximal gekürzt (gleiche Länge wie die kürzeste Schreibweise)
      return !!parsed && parsed.every((b, i) => b === f.blocks[i]) && s.length === compressIPv6(f.blocks).length;
    }
  }
}

// ---------- IPv6-Hilfsfunktionen ----------

export function expandIPv6(input: string): number[] | null {
  const s = input.trim().toLowerCase();
  if (!/^[0-9a-f:]+$/.test(s)) return null;
  const parts = s.split('::');
  if (parts.length > 2) return null;
  const split = (p: string) => (p === '' ? [] : p.split(':'));
  const head = split(parts[0]);
  const tail = parts.length === 2 ? split(parts[1]) : [];
  if ([...head, ...tail].some((b) => !/^[0-9a-f]{1,4}$/.test(b))) return null;
  if (parts.length === 1) return head.length === 8 ? head.map((b) => parseInt(b, 16)) : null;
  const missing = 8 - head.length - tail.length;
  if (missing < 1) return null;
  return [...head, ...Array<string>(missing).fill('0'), ...tail].map((b) => parseInt(b, 16));
}

function longestZeroRun(blocks: number[]): { start: number; len: number } {
  let start = -1;
  let len = 0;
  for (let i = 0; i < blocks.length; ) {
    if (blocks[i] !== 0) {
      i++;
      continue;
    }
    let j = i;
    while (j < blocks.length && blocks[j] === 0) j++;
    if (j - i > len) {
      start = i;
      len = j - i;
    }
    i = j;
  }
  return { start, len };
}

export function compressIPv6(blocks: number[]): string {
  const hex = blocks.map((b) => b.toString(16));
  const { start, len } = longestZeroRun(blocks);
  if (len < 2) return hex.join(':');
  return `${hex.slice(0, start).join(':')}::${hex.slice(start + len).join(':')}`;
}

export const fullIPv6 = (blocks: number[]) => blocks.map((b) => b.toString(16).padStart(4, '0')).join(':');

export function formatAnswer(f: Field): string {
  if (f.kind === 'number') return fmt(f.answer, 4) + (f.unit ? ` ${f.unit}` : '');
  if (f.kind === 'ip' || f.kind === 'text') return f.answer;
  if (f.kind === 'ipv6') return f.mode === 'full' ? fullIPv6(f.blocks) : compressIPv6(f.blocks);
  if (f.base === 2) return groupBin(toBin(f.answer));
  if (f.base === 16) return f.answer.toString(16).toUpperCase();
  return String(f.answer);
}

// ---------- Generatoren ----------

const subnetting: Generator = {
  id: 'subnetting',
  name: 'Subnetting',
  topic: 'Netzwerk',
  description: 'Netzadresse, Broadcast, Hostbereich und Anzahl Hosts aus IP/Präfix bestimmen.',
  generate() {
    const p = rnd(16, 30);
    const mask = maskFromPrefix(p);
    let ip: string, ipInt: number, net: number, bc: number;
    // Nur echte Hostadressen nehmen (nicht Netz- oder Broadcastadresse)
    do {
      ip = randomPrivateIp();
      ipInt = ipToInt(ip);
      net = (ipInt & mask) >>> 0;
      bc = (net | (~mask >>> 0)) >>> 0;
    } while (ipInt === net || ipInt === bc);
    const hosts = 2 ** (32 - p) - 2;
    const maskStr = intToIp(mask);
    const maskOct = maskStr.split('.').map(Number);
    const idx = maskOct.findIndex((o) => o !== 255);
    const block = 256 - maskOct[idx];
    const ipOct = ip.split('.').map(Number);
    const netOct = intToIp(net).split('.').map(Number);

    return {
      prompt: `Gegeben ist der Host ${ip}/${p}.`,
      fields: [
        { kind: 'ip', label: 'Subnetzmaske', answer: maskStr },
        { kind: 'ip', label: 'Netzadresse', answer: intToIp(net) },
        { kind: 'ip', label: 'Broadcastadresse', answer: intToIp(bc) },
        { kind: 'ip', label: 'Erste nutzbare Hostadresse', answer: intToIp(net + 1) },
        { kind: 'ip', label: 'Letzte nutzbare Hostadresse', answer: intToIp(bc - 1) },
        { kind: 'number', label: 'Anzahl nutzbarer Hosts', answer: hosts, tolerance: 0 },
      ],
      solution: [
        `/${p} heißt: ${p} Einsen in der Maske → ${maskStr}`,
        `„Interessantes" Oktett ist das ${idx + 1}. (Maskenwert ${maskOct[idx]}). Blockgröße = 256 − ${maskOct[idx]} = ${block}`,
        `Der Wert ${ipOct[idx]} im ${idx + 1}. Oktett liegt im Block, der bei ${netOct[idx]} beginnt (größtes Vielfaches von ${block}, das ≤ ${ipOct[idx]} ist).`,
        `Netzadresse (alle Hostbits 0): ${intToIp(net)}`,
        `Broadcast (alle Hostbits 1): ${intToIp(bc)}`,
        `Erster Host = Netzadresse + 1 = ${intToIp(net + 1)}, letzter Host = Broadcast − 1 = ${intToIp(bc - 1)}`,
        `Hostbits: 32 − ${p} = ${32 - p} → 2^${32 - p} − 2 = ${hosts} nutzbare Hosts`,
      ],
    };
  },
};

const subnetSplit: Generator = {
  id: 'subnetz-aufteilen',
  name: 'Netz aufteilen',
  topic: 'Netzwerk',
  description: 'Ein Netz in mehrere gleich große Subnetze aufteilen.',
  generate() {
    const p = pick([16, 20, 22, 24] as const);
    const net = (ipToInt(randomPrivateIp()) & maskFromPrefix(p)) >>> 0;
    const maxBits = Math.min(5, 28 - p);
    const needed = rnd(2, 2 ** maxBits);
    const bits = Math.ceil(Math.log2(needed));
    const newP = p + bits;
    const count = 2 ** bits;
    const size = 2 ** (32 - newP);
    const hostsPer = size - 2;
    const k = rnd(2, count);
    const subK = net + (k - 1) * size;

    return {
      prompt: `Das Netz ${intToIp(net)}/${p} soll in mindestens ${needed} gleich große Subnetze aufgeteilt werden.`,
      fields: [
        { kind: 'number', label: 'Neue Präfixlänge (nur die Zahl)', answer: newP, tolerance: 0 },
        { kind: 'number', label: 'Anzahl entstehender Subnetze', answer: count, tolerance: 0 },
        { kind: 'number', label: 'Nutzbare Hosts pro Subnetz', answer: hostsPer, tolerance: 0 },
        { kind: 'ip', label: `Netzadresse des ${k}. Subnetzes`, answer: intToIp(subK) },
      ],
      solution: [
        `Benötigte Subnetzbits: 2^n ≥ ${needed} → n = ${bits} (2^${bits} = ${count})`,
        `Neues Präfix: /${p} + ${bits} = /${newP}`,
        `Adressen pro Subnetz: 2^(32 − ${newP}) = ${size} → nutzbare Hosts: ${size} − 2 = ${hostsPer}`,
        `Das ${k}. Subnetz beginnt bei Startadresse + (${k} − 1) × ${size} = ${intToIp(subK)}`,
      ],
    };
  },
};

const numberSystems: Generator = {
  id: 'zahlensysteme',
  name: 'Zahlensysteme',
  topic: 'Grundlagen',
  description: 'Umrechnen zwischen Dezimal, Binär und Hexadezimal.',
  generate() {
    const variant = rnd(0, 4);
    const n = variant === 2 || variant === 3 ? rnd(16, 4095) : rnd(1, 255);
    const bin = toBin(n);
    const weights = [128, 64, 32, 16, 8, 4, 2, 1];
    const binSteps = [
      `Stellenwerte: ${weights.join(' | ')}`,
      `Bits:        ${bin.split('').join(' | ')}`,
      `Summe der Stellenwerte mit 1: ${weights.filter((_, i) => bin[i] === '1').join(' + ')} = ${n}`,
    ];
    const hexSteps: string[] = [];
    let q = n;
    while (q > 0) {
      hexSteps.push(`${q} ÷ 16 = ${Math.floor(q / 16)} Rest ${q % 16} (${(q % 16).toString(16).toUpperCase()})`);
      q = Math.floor(q / 16);
    }
    hexSteps.push('Reste von unten nach oben lesen.');
    const hex = n.toString(16).toUpperCase();

    switch (variant) {
      case 0:
        return {
          prompt: `Wandle die Dezimalzahl ${n} in eine Binärzahl um.`,
          fields: [{ kind: 'base', label: 'Binär', answer: n, base: 2 }],
          solution: binSteps,
        };
      case 1:
        return {
          prompt: `Wandle die Binärzahl ${groupBin(bin)} in eine Dezimalzahl um.`,
          fields: [{ kind: 'base', label: 'Dezimal', answer: n, base: 10 }],
          solution: binSteps,
        };
      case 2:
        return {
          prompt: `Wandle die Dezimalzahl ${n} in eine Hexadezimalzahl um.`,
          fields: [{ kind: 'base', label: 'Hexadezimal', answer: n, base: 16 }],
          solution: hexSteps,
        };
      case 3:
        return {
          prompt: `Wandle die Hexadezimalzahl ${hex} in eine Dezimalzahl um.`,
          fields: [{ kind: 'base', label: 'Dezimal', answer: n, base: 10 }],
          solution: [
            ...hex.split('').map((d, i) => {
              const pow = hex.length - 1 - i;
              return `${d} × 16^${pow} = ${parseInt(d, 16) * 16 ** pow}`;
            }),
            `Summe = ${n}`,
          ],
        };
      default:
        return {
          prompt: `Wandle die Binärzahl ${groupBin(bin)} in eine Hexadezimalzahl um.`,
          fields: [{ kind: 'base', label: 'Hexadezimal', answer: n, base: 16 }],
          solution: [
            'Jeweils 4 Bit (ein Nibble) ergeben eine Hex-Ziffer.',
            `${bin.slice(0, 4)} = ${parseInt(bin.slice(0, 4), 2).toString(16).toUpperCase()}, ${bin.slice(4)} = ${parseInt(bin.slice(4), 2).toString(16).toUpperCase()}`,
            `Ergebnis: ${n.toString(16).toUpperCase().padStart(2, '0')}`,
          ],
        };
    }
  },
};

const transfer: Generator = {
  id: 'uebertragungszeit',
  name: 'Übertragungszeit',
  topic: 'Netzwerk',
  description: 'Wie lange dauert die Übertragung einer Datei?',
  generate() {
    const sizeGB = pick([0.5, 1, 2, 4.7, 8, 12, 25, 50] as const);
    const speed = pick([16, 50, 100, 250, 500, 1000] as const);
    const mbit = sizeGB * 1000 * 8;
    const sec = mbit / speed;
    return {
      prompt: `Eine Datei mit ${fmt(sizeGB)} GB soll über eine Leitung mit ${speed} Mbit/s übertragen werden.`,
      hint: 'Annahmen: 1 GB = 1000 MB, 1 Byte = 8 Bit, kein Protokoll-Overhead. Runde auf 2 Nachkommastellen.',
      fields: [
        { kind: 'number', label: 'Datenmenge', answer: round(mbit), tolerance: 0.01, unit: 'Mbit' },
        { kind: 'number', label: 'Übertragungszeit', answer: round(sec), tolerance: 0.01, unit: 's' },
        { kind: 'number', label: 'Übertragungszeit', answer: round(sec / 60), tolerance: 0.01, unit: 'min' },
      ],
      solution: [
        `${fmt(sizeGB)} GB × 1000 = ${fmt(sizeGB * 1000)} MB`,
        `${fmt(sizeGB * 1000)} MB × 8 = ${fmt(mbit)} Mbit`,
        `${fmt(mbit)} Mbit ÷ ${speed} Mbit/s = ${fmt(sec)} s`,
        `${fmt(sec)} s ÷ 60 = ${fmt(sec / 60)} min`,
      ],
    };
  },
};

const raid: Generator = {
  id: 'raid',
  name: 'RAID-Kapazität',
  topic: 'Speicher',
  description: 'Nutzbare Kapazität und Ausfallsicherheit eines RAID-Verbunds.',
  generate() {
    const level = pick([0, 1, 5, 6, 10] as const);
    const disks =
      level === 1 ? 2 : level === 5 ? rnd(3, 8) : level === 6 ? rnd(4, 8) : level === 10 ? pick([4, 6, 8]) : rnd(2, 6);
    const size = pick([1, 2, 4, 8, 12, 16] as const);
    const info = {
      0: { cap: disks * size, fail: 0, rule: `RAID 0 (Striping): Kapazität = n × Größe = ${disks} × ${size} TB. Keine Redundanz → 0 Ausfälle.` },
      1: { cap: size, fail: 1, rule: `RAID 1 (Spiegelung): Kapazität = Größe einer Platte = ${size} TB. 1 Platte darf ausfallen.` },
      5: { cap: (disks - 1) * size, fail: 1, rule: `RAID 5 (verteilte Parität): Kapazität = (n − 1) × Größe = ${disks - 1} × ${size} TB. 1 Platte darf ausfallen.` },
      6: { cap: (disks - 2) * size, fail: 2, rule: `RAID 6 (doppelte Parität): Kapazität = (n − 2) × Größe = ${disks - 2} × ${size} TB. 2 Platten dürfen ausfallen.` },
      10: { cap: (disks / 2) * size, fail: 1, rule: `RAID 10 (Spiegel + Striping): Kapazität = n ÷ 2 × Größe = ${disks / 2} × ${size} TB. Sicher verkraftet wird 1 Ausfall (bis zu ${disks / 2}, wenn jeweils nur eine Platte pro Spiegel ausfällt).` },
    }[level];
    return {
      prompt: `Ein RAID ${level} wird aus ${disks} Festplatten mit je ${size} TB aufgebaut.`,
      fields: [
        { kind: 'number', label: 'Nutzbare Kapazität', answer: info.cap, tolerance: 0, unit: 'TB' },
        { kind: 'number', label: 'Wie viele Platten dürfen garantiert ausfallen?', answer: info.fail, tolerance: 0 },
      ],
      solution: [info.rule, `Ergebnis: ${info.cap} TB nutzbar, ${info.fail} Ausfall/Ausfälle garantiert verkraftbar.`],
    };
  },
};

const power: Generator = {
  id: 'stromkosten',
  name: 'Stromkosten',
  topic: 'Wirtschaftlichkeit',
  description: 'Energieverbrauch und Kosten von IT-Geräten pro Jahr.',
  generate() {
    const count = pick([1, 5, 10, 12, 20, 25] as const);
    const watt = pick([35, 60, 90, 120, 250, 400] as const);
    const hours = pick([8, 10, 24] as const);
    const days = pick([220, 250, 365] as const);
    const ct = pick([28, 30, 32, 35] as const);
    const kwh = (count * watt * hours * days) / 1000;
    const euro = (kwh * ct) / 100;
    return {
      prompt: `Im Betrieb laufen ${count} Gerät(e) mit je ${watt} W Leistungsaufnahme ${hours} Stunden pro Tag an ${days} Tagen im Jahr. Die Kilowattstunde kostet ${ct} Cent.`,
      hint: 'Runde auf 2 Nachkommastellen.',
      fields: [
        { kind: 'number', label: 'Energieverbrauch pro Jahr', answer: round(kwh), tolerance: 0.01, unit: 'kWh' },
        { kind: 'number', label: 'Stromkosten pro Jahr', answer: round(euro), tolerance: 0.01, unit: '€' },
      ],
      solution: [
        `Gesamtleistung: ${count} × ${watt} W = ${fmt(count * watt)} W`,
        `Arbeit: ${fmt(count * watt)} W × ${hours} h × ${days} Tage = ${fmt(count * watt * hours * days)} Wh`,
        `÷ 1000 = ${fmt(kwh)} kWh`,
        `${fmt(kwh)} kWh × ${fmt(ct / 100)} €/kWh = ${fmt(euro)} €`,
      ],
    };
  },
};

const ups: Generator = {
  id: 'usv',
  name: 'USV-Dimensionierung',
  topic: 'Hardware',
  description: 'Scheinleistung einer USV aus Wirkleistung und Leistungsfaktor berechnen.',
  generate() {
    const count = rnd(2, 8);
    const watt = pick([150, 200, 250, 300, 450] as const);
    const cosPhi = pick([0.6, 0.7, 0.8, 0.9] as const);
    const reserve = pick([0, 20, 25] as const);
    const total = count * watt;
    const va = total / cosPhi;
    const vaRes = va * (1 + reserve / 100);
    const fields: Field[] = [
      { kind: 'number', label: 'Gesamte Wirkleistung', answer: total, tolerance: 0, unit: 'W' },
      { kind: 'number', label: 'Benötigte Scheinleistung (ohne Reserve)', answer: round(va, 0), tolerance: 1, unit: 'VA' },
    ];
    if (reserve > 0)
      fields.push({ kind: 'number', label: `Scheinleistung mit ${reserve} % Reserve`, answer: round(vaRes, 0), tolerance: 1, unit: 'VA' });
    return {
      prompt: `An eine USV sollen ${count} Server mit je ${watt} W angeschlossen werden. Der Leistungsfaktor (cos φ) beträgt ${fmt(cosPhi)}.${reserve ? ` Es soll eine Reserve von ${reserve} % eingeplant werden.` : ''}`,
      hint: 'Runde auf ganze VA.',
      fields,
      solution: [
        `Wirkleistung P = ${count} × ${watt} W = ${total} W`,
        `Scheinleistung S = P ÷ cos φ = ${total} W ÷ ${fmt(cosPhi)} = ${fmt(va)} VA`,
        ...(reserve ? [`Mit Reserve: ${fmt(va)} VA × ${fmt(1 + reserve / 100)} = ${fmt(vaRes)} VA`] : []),
      ],
    };
  },
};

const image: Generator = {
  id: 'bildgroesse',
  name: 'Speicherbedarf Bild',
  topic: 'Grundlagen',
  description: 'Unkomprimierte Bildgröße aus Auflösung und Farbtiefe.',
  generate() {
    const [w, h] = pick([[1920, 1080], [1280, 720], [3840, 2160], [1024, 768], [2560, 1440]] as const);
    const depth = pick([8, 16, 24, 32] as const);
    const bytes = (w * h * depth) / 8;
    const mib = bytes / 1024 / 1024;
    return {
      prompt: `Ein unkomprimiertes Bild hat eine Auflösung von ${w} × ${h} Pixeln und eine Farbtiefe von ${depth} Bit.`,
      hint: '1 Byte = 8 Bit, 1 MiB = 1024 × 1024 Byte. Runde MiB auf 2 Nachkommastellen.',
      fields: [
        { kind: 'number', label: 'Speicherbedarf', answer: bytes, tolerance: 0, unit: 'Byte' },
        { kind: 'number', label: 'Speicherbedarf', answer: round(mib), tolerance: 0.01, unit: 'MiB' },
      ],
      solution: [
        `Pixel: ${w} × ${h} = ${fmt(w * h)}`,
        `Bit: ${fmt(w * h)} × ${depth} = ${fmt(w * h * depth)} Bit`,
        `Byte: ÷ 8 = ${fmt(bytes)} Byte`,
        `MiB: ÷ 1024 ÷ 1024 = ${fmt(mib)} MiB`,
      ],
    };
  },
};

const ipv6: Generator = {
  id: 'ipv6',
  name: 'IPv6 kürzen & erweitern',
  topic: 'Netzwerk',
  description: 'IPv6-Adressen korrekt verkürzen oder wieder vollständig ausschreiben.',
  generate() {
    const randomBlock = () =>
      pick([() => rnd(1, 0xf), () => rnd(0x10, 0xff), () => rnd(0x100, 0xfff), () => rnd(0x1000, 0xffff)])();
    const blocks = [pick([0x2001, 0xfd00, 0xfe80, 0x2a02] as const), ...Array.from({ length: 7 }, randomBlock)];
    const len = rnd(2, 4);
    const start = rnd(1, 8 - len);
    for (let i = start; i < start + len; i++) blocks[i] = 0;
    // manchmal zusätzlich ein einzelner Null-Block (darf nicht mit :: gekürzt werden)
    const single = rnd(1, 7);
    if (Math.random() < 0.5 && (single < start - 1 || single > start + len)) blocks[single] = 0;

    const full = fullIPv6(blocks);
    const short = compressIPv6(blocks);
    const steps = [
      'Regel 1: Führende Nullen in jedem Block weglassen (z. B. 00a5 → a5, 0000 → 0).',
      'Regel 2: Die längste Folge von mindestens zwei Null-Blöcken einmalig durch :: ersetzen.',
      'Ein einzelner Null-Block wird nur zu 0, nicht zu ::. Und :: darf nur einmal vorkommen.',
      `Vollständig: ${full}`,
      `Gekürzt: ${short}`,
    ];
    if (Math.random() < 0.6)
      return {
        prompt: `Kürze die IPv6-Adresse so weit wie möglich: ${full}`,
        fields: [{ kind: 'ipv6', label: 'Gekürzte Schreibweise', blocks, mode: 'short' }],
        solution: steps,
      };
    return {
      prompt: `Schreibe die IPv6-Adresse vollständig aus (8 Blöcke à 4 Hex-Ziffern): ${short}`,
      fields: [{ kind: 'ipv6', label: 'Vollständige Schreibweise', blocks, mode: 'full' }],
      solution: [
        `Die Adresse hat ${short.split('::').join(':').split(':').filter(Boolean).length} sichtbare Blöcke, es fehlen ${len} Null-Blöcke an der Stelle von ::.`,
        'Jeden Block mit führenden Nullen auf 4 Stellen auffüllen.',
        `Ergebnis: ${full}`,
      ],
    };
  },
};

const chmod: Generator = {
  id: 'chmod',
  name: 'Linux-Rechte (chmod)',
  topic: 'Betriebssysteme',
  description: 'Dateirechte zwischen Oktal- und rwx-Schreibweise umrechnen.',
  generate() {
    const digits = [pick([4, 5, 6, 7] as const), rnd(0, 7), rnd(0, 7)];
    const sym = (d: number) => `${d & 4 ? 'r' : '-'}${d & 2 ? 'w' : '-'}${d & 1 ? 'x' : '-'}`;
    const octal = digits.join('');
    const symbolic = digits.map(sym).join('');
    const who = ['Besitzer (u)', 'Gruppe (g)', 'Andere (o)'];
    const solution = [
      'r = 4, w = 2, x = 1. Pro Gruppe die Werte addieren.',
      ...digits.map((d, i) => `${who[i]}: ${sym(d)} = ${[d & 4, d & 2, d & 1].filter(Boolean).join(' + ') || '0'} = ${d}`),
    ];
    return Math.random() < 0.5
      ? {
          prompt: `Eine Datei hat die Rechte ${octal} (chmod ${octal} datei). Wie lautet die rwx-Schreibweise?`,
          hint: '9 Zeichen ohne Leerzeichen, z. B. rwxr-x---',
          fields: [{ kind: 'text', label: 'rwx-Schreibweise', answer: symbolic }],
          solution,
        }
      : {
          prompt: `ls -l zeigt die Rechte ${symbolic}. Welcher Oktalwert gehört dazu?`,
          hint: 'Dreistellig, z. B. 750',
          fields: [{ kind: 'text', label: 'Oktalwert', answer: octal }],
          solution,
        };
  },
};

const sla: Generator = {
  id: 'verfuegbarkeit',
  name: 'Verfügbarkeit (SLA)',
  topic: 'IT-Service',
  description: 'Maximal erlaubte Ausfallzeit aus einer zugesicherten Verfügbarkeit berechnen.',
  generate() {
    const pct = pick([99, 99.5, 99.8, 99.9, 99.95, 99.99] as const);
    const yearly = Math.random() < 0.5;
    const hours = yearly ? 365 * 24 : 30 * 24;
    const down = (hours * (100 - pct)) / 100;
    return {
      prompt: `Ein Dienstleister sichert eine Verfügbarkeit von ${fmt(pct)} % ${yearly ? 'pro Jahr (365 Tage)' : 'pro Monat (30 Tage)'} zu. Wie lange darf der Dienst in diesem Zeitraum höchstens ausfallen?`,
      hint: 'Runde auf 2 Nachkommastellen.',
      fields: [
        { kind: 'number', label: 'Gesamtzeit', answer: hours, tolerance: 0, unit: 'h' },
        { kind: 'number', label: 'Maximale Ausfallzeit', answer: round(down), tolerance: 0.01, unit: 'h' },
        { kind: 'number', label: 'Maximale Ausfallzeit', answer: round(down * 60), tolerance: 0.01, unit: 'min' },
      ],
      solution: [
        `Gesamtzeit: ${yearly ? '365' : '30'} Tage × 24 h = ${hours} h`,
        `Erlaubte Ausfallquote: 100 % − ${fmt(pct)} % = ${fmt(100 - pct)} %`,
        `${hours} h × ${fmt(100 - pct)} % = ${fmt(down, 4)} h`,
        `In Minuten: ${fmt(down, 4)} h × 60 = ${fmt(down * 60)} min`,
      ],
    };
  },
};

const backupSize: Generator = {
  id: 'backup-speicher',
  name: 'Backup-Speicherbedarf',
  topic: 'Speicher',
  description: 'Speicherbedarf einer Woche mit inkrementeller bzw. differenzieller Sicherung.',
  generate() {
    const data = pick([200, 500, 800, 1200, 2000] as const);
    const rate = pick([2, 3, 5, 8, 10] as const);
    const daily = (data * rate) / 100;
    const inc = data + 6 * daily;
    const diff = data + (1 + 2 + 3 + 4 + 5 + 6) * daily;
    return {
      prompt: `Ein Server hat ${data} GB Daten. Sonntags läuft eine Vollsicherung, Montag bis Samstag eine Teilsicherung. Täglich ändern sich ${rate} % des Datenbestands (jeden Tag andere Dateien).`,
      hint: 'Komprimierung vernachlässigen. Gefragt ist der Speicherbedarf für eine komplette Woche (1 Voll + 6 Teilsicherungen).',
      fields: [
        { kind: 'number', label: 'Datenmenge pro Tag geändert', answer: round(daily), tolerance: 0.01, unit: 'GB' },
        { kind: 'number', label: 'Speicherbedarf bei inkrementeller Sicherung', answer: round(inc), tolerance: 0.01, unit: 'GB' },
        { kind: 'number', label: 'Speicherbedarf bei differenzieller Sicherung', answer: round(diff), tolerance: 0.01, unit: 'GB' },
      ],
      solution: [
        `Tägliche Änderung: ${data} GB × ${rate} % = ${fmt(daily)} GB`,
        `Inkrementell: Jede Sicherung enthält nur die Änderungen seit dem Vortag → ${data} + 6 × ${fmt(daily)} = ${fmt(inc)} GB`,
        `Differenziell: Jede Sicherung enthält alle Änderungen seit Sonntag → Mo 1×, Di 2×, … Sa 6× = 21 × ${fmt(daily)} GB`,
        `${data} + 21 × ${fmt(daily)} = ${fmt(diff)} GB`,
      ],
    };
  },
};

const purchase: Generator = {
  id: 'bezugskalkulation',
  name: 'Bezugskalkulation',
  topic: 'Wirtschaftlichkeit',
  description: 'Vom Listenpreis über Rabatt und Skonto zum Bezugspreis.',
  generate() {
    const item = pick(['Notebooks', 'Monitore', 'Switches', 'Dockingstationen', 'Thin Clients'] as const);
    const qty = pick([5, 10, 12, 20, 25] as const);
    const unit = pick([149, 189, 249, 399, 649, 899, 1199] as const);
    const discount = pick([5, 8, 10, 12, 15] as const);
    const cashDisc = pick([2, 3] as const);
    const shipping = pick([0, 25, 49.9, 79] as const);
    const list = qty * unit;
    const target = list * (1 - discount / 100);
    const cash = target * (1 - cashDisc / 100);
    const total = cash + shipping;
    return {
      prompt: `Du bestellst ${qty} ${item} zum Listenpreis von je ${fmt(unit)} €. Der Lieferant gewährt ${discount} % Rabatt und ${cashDisc} % Skonto bei Zahlung innerhalb von 10 Tagen. Die Versandkosten betragen ${fmt(shipping)} €.`,
      hint: 'Alle Preise netto. Runde auf Cent.',
      fields: [
        { kind: 'number', label: 'Listeneinkaufspreis gesamt', answer: round(list), tolerance: 0.01, unit: '€' },
        { kind: 'number', label: 'Zieleinkaufspreis (nach Rabatt)', answer: round(target), tolerance: 0.01, unit: '€' },
        { kind: 'number', label: 'Bareinkaufspreis (nach Skonto)', answer: round(cash), tolerance: 0.01, unit: '€' },
        { kind: 'number', label: 'Bezugspreis (Einstandspreis)', answer: round(total), tolerance: 0.01, unit: '€' },
      ],
      solution: [
        `Listeneinkaufspreis: ${qty} × ${fmt(unit)} € = ${fmt(list)} €`,
        `− ${discount} % Rabatt (${fmt(list * discount / 100)} €) = Zieleinkaufspreis ${fmt(target)} €`,
        `− ${cashDisc} % Skonto vom Zieleinkaufspreis (${fmt(target * cashDisc / 100)} €) = Bareinkaufspreis ${fmt(cash)} €`,
        `+ Bezugskosten ${fmt(shipping)} € = Bezugspreis ${fmt(total)} €`,
        'Merke: Erst Rabatt, dann Skonto (vom bereits rabattierten Preis), dann Bezugskosten.',
      ],
    };
  },
};

const depreciation: Generator = {
  id: 'abschreibung',
  name: 'Lineare Abschreibung',
  topic: 'Wirtschaftlichkeit',
  description: 'Jährliche Abschreibung und Restbuchwert eines Wirtschaftsguts.',
  generate() {
    const cost = pick([3600, 4800, 7500, 12000, 18000, 24000] as const);
    const years = pick([3, 4, 5, 6] as const);
    const after = rnd(1, years - 1);
    const yearly = cost / years;
    return {
      prompt: `Ein Server wird zu Jahresbeginn für ${fmt(cost)} € (netto) angeschafft und über ${years} Jahre linear abgeschrieben.`,
      hint: 'Runde auf Cent.',
      fields: [
        { kind: 'number', label: 'Jährlicher Abschreibungsbetrag', answer: round(yearly), tolerance: 0.01, unit: '€' },
        { kind: 'number', label: `Restbuchwert nach ${after} Jahr(en)`, answer: round(cost - after * yearly), tolerance: 0.01, unit: '€' },
      ],
      solution: [
        `Abschreibung pro Jahr = Anschaffungskosten ÷ Nutzungsdauer = ${fmt(cost)} € ÷ ${years} = ${fmt(yearly)} €`,
        `Restbuchwert = ${fmt(cost)} € − ${after} × ${fmt(yearly)} € = ${fmt(cost - after * yearly)} €`,
      ],
    };
  },
};

export const GENERATORS: Generator[] = [
  subnetting,
  subnetSplit,
  ipv6,
  numberSystems,
  transfer,
  raid,
  backupSize,
  power,
  ups,
  image,
  chmod,
  sla,
  purchase,
  depreciation,
];
