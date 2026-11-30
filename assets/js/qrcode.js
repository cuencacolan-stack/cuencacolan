/**
 * Minimal, zero-dependency ISO/IEC 18004 QR Code SVG Generator (Error Correction Level M).
 * Supports byte mode URLs up to ~120 chars (Versions 1-6) for live auditable QR certificates.
 */
(function (global) {
  'use strict';

  // Version capacities (total codewords, EC codewords per block, blocks, data codewords) for EC level M
  const VERSIONS = [
    null,
    { size: 21, total: 26, ecPerBlock: 10, blocks: 1, data: 16, align: [] },
    { size: 25, total: 44, ecPerBlock: 16, blocks: 1, data: 28, align: [6, 18] },
    { size: 29, total: 70, ecPerBlock: 26, blocks: 1, data: 44, align: [6, 22] },
    { size: 33, total: 100, ecPerBlock: 18, blocks: 2, data: 64, align: [6, 26] },
    { size: 37, total: 134, ecPerBlock: 24, blocks: 2, data: 86, align: [6, 30] },
    { size: 41, total: 172, ecPerBlock: 16, blocks: 4, data: 108, align: [6, 34] },
    { size: 45, total: 196, ecPerBlock: 18, blocks: 4, data: 124, align: [6, 22, 38] }
  ];

  // GF(256) tables with primitive polynomial 0x11D
  const EXP = new Uint8Array(512);
  const LOG = new Uint8Array(256);
  (function initGF() {
    let x = 1;
    for (let i = 0; i < 255; i++) {
      EXP[i] = x;
      LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
  })();

  function gfMul(a, b) {
    if (a === 0 || b === 0) return 0;
    return EXP[LOG[a] + LOG[b]];
  }

  function rsGenerator(degree) {
    let poly = [1];
    for (let i = 0; i < degree; i++) {
      const next = new Array(poly.length + 1).fill(0);
      const factor = EXP[i];
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], factor);
      }
      poly = next;
    }
    return poly;
  }

  function rsCompute(data, ecCount) {
    const gen = rsGenerator(ecCount);
    const res = new Uint8Array(ecCount);
    for (let i = 0; i < data.length; i++) {
      const factor = data[i] ^ res[0];
      res.copyWithin(0, 1);
      res[ecCount - 1] = 0;
      if (factor !== 0) {
        for (let j = 0; j < ecCount; j++) {
          res[j] ^= gfMul(gen[j + 1], factor);
        }
      }
    }
    return res;
  }

  function utf8Bytes(str) {
    if (typeof TextEncoder !== 'undefined') {
      return Array.from(new TextEncoder().encode(str));
    }
    const bytes = [];
    for (let i = 0; i < str.length; i++) {
      const c = str.charCodeAt(i);
      bytes.push(c & 0xff);
    }
    return bytes;
  }

  function encodeData(bytes, ver) {
    const bits = [];
    const pushBits = (val, len) => {
      for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
    };

    // Byte mode indicator (0100)
    pushBits(0b0100, 4);
    pushBits(bytes.length, 8);
    for (const b of bytes) pushBits(b, 8);

    const maxBits = ver.data * 8;
    const termLen = Math.min(4, maxBits - bits.length);
    pushBits(0, termLen);
    while (bits.length % 8 !== 0) bits.push(0);

    const codewords = [];
    for (let i = 0; i < bits.length; i += 8) {
      let byte = 0;
      for (let j = 0; j < 8; j++) byte = (byte << 1) | bits[i + j];
      codewords.push(byte);
    }

    const pads = [0xec, 0x11];
    let p = 0;
    while (codewords.length < ver.data) {
      codewords.push(pads[p++ % 2]);
    }

    // Split into blocks and compute RS
    const blockDataLen = Math.floor(ver.data / ver.blocks);
    const dataBlocks = [];
    const ecBlocks = [];
    let offset = 0;
    for (let b = 0; b < ver.blocks; b++) {
      const block = codewords.slice(offset, offset + blockDataLen);
      offset += blockDataLen;
      dataBlocks.push(block);
      ecBlocks.push(rsCompute(block, ver.ecPerBlock));
    }

    // Interleave data and EC codewords
    const finalBytes = [];
    for (let i = 0; i < blockDataLen; i++) {
      for (let b = 0; b < ver.blocks; b++) finalBytes.push(dataBlocks[b][i]);
    }
    for (let i = 0; i < ver.ecPerBlock; i++) {
      for (let b = 0; b < ver.blocks; b++) finalBytes.push(ecBlocks[b][i]);
    }
    return finalBytes;
  }

  function formatBits(mask) {
    // EC level M = 00
    const data = (0b00 << 3) | mask;
    let rem = data;
    for (let i = 0; i < 10; i++) {
      rem = (rem << 1) ^ ((rem >> 9) * 0x537);
    }
    return ((data << 10) | rem) ^ 0x5412;
  }

  function buildMatrix(text) {
    const bytes = utf8Bytes(text);
    let version = 1;
    while (version < VERSIONS.length && bytes.length + 2 > VERSIONS[version].data) {
      version++;
    }
    if (version >= VERSIONS.length) {
      // Truncate cleanly if URL is unusually long
      return buildMatrix(text.slice(0, 118));
    }

    const ver = VERSIONS[version];
    const size = ver.size;
    const modules = Array.from({ length: size }, () => new Int8Array(size));
    const isFunc = Array.from({ length: size }, () => new Uint8Array(size));

    const setFunc = (r, c, val) => {
      if (r >= 0 && r < size && c >= 0 && c < size) {
        modules[r][c] = val ? 1 : 0;
        isFunc[r][c] = 1;
      }
    };

    // Finder patterns + separators
    const drawFinder = (cr, cc) => {
      for (let dr = -4; dr <= 4; dr++) {
        for (let dc = -4; dc <= 4; dc++) {
          const dist = Math.max(Math.abs(dr), Math.abs(dc));
          const val = dist !== 2 && dist !== 4;
          setFunc(cr + dr, cc + dc, val);
        }
      }
    };
    drawFinder(3, 3);
    drawFinder(3, size - 4);
    drawFinder(size - 4, 3);

    // Alignment patterns
    for (const r of ver.align) {
      for (const c of ver.align) {
        if ((r === 6 && c === 6) || (r === 6 && c === size - 7) || (r === size - 7 && c === 6)) continue;
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            setFunc(r + dr, c + dc, Math.max(Math.abs(dr), Math.abs(dc)) !== 1);
          }
        }
      }
    }

    // Timing patterns
    for (let i = 0; i < size; i++) {
      if (!isFunc[6][i]) setFunc(6, i, i % 2 === 0);
      if (!isFunc[i][6]) setFunc(i, 6, i % 2 === 0);
    }

    // Reserve format info + dark module
    for (let i = 0; i < 9; i++) {
      if (!isFunc[8][i]) setFunc(8, i, 0);
      if (!isFunc[i][8]) setFunc(i, 8, 0);
    }
    for (let i = 0; i < 8; i++) {
      if (!isFunc[8][size - 1 - i]) setFunc(8, size - 1 - i, 0);
      if (!isFunc[size - 1 - i][8]) setFunc(size - 1 - i, 8, 0);
    }
    setFunc(size - 8, 8, 1);

    // Version 7+ version info block
    if (version >= 7) {
      let rem = version;
      for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >> 11) * 0x1f25);
      const bits = (version << 12) | rem;
      for (let i = 0; i < 18; i++) {
        const bit = (bits >> i) & 1;
        const a = size - 11 + (i % 3);
        const b = Math.floor(i / 3);
        setFunc(a, b, bit);
        setFunc(b, a, bit);
      }
    }

    // Place data bits
    const codewords = encodeData(bytes, ver);
    let bitIdx = 0;
    const totalBits = codewords.length * 8;
    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let vert = 0; vert < size; vert++) {
        for (let j = 0; j < 2; j++) {
          const x = right - j;
          const upward = ((right + 1) & 2) === 0;
          const y = upward ? size - 1 - vert : vert;
          if (!isFunc[y][x] && bitIdx < totalBits) {
            const bit = (codewords[bitIdx >> 3] >> (7 - (bitIdx & 7))) & 1;
            modules[y][x] = bit;
            bitIdx++;
          }
        }
      }
    }

    // Apply Mask 0 ((r + c) % 2 === 0) — clean, balanced & standard
    const mask = 0;
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (!isFunc[r][c] && (r + c) % 2 === 0) {
          modules[r][c] ^= 1;
        }
      }
    }

    // Write format bits for mask 0
    const fmt = formatBits(mask);
    for (let i = 0; i <= 5; i++) modules[8][i] = (fmt >> i) & 1;
    modules[8][7] = (fmt >> 6) & 1;
    modules[8][8] = (fmt >> 7) & 1;
    modules[7][8] = (fmt >> 8) & 1;
    for (let i = 9; i < 15; i++) modules[14 - i][8] = (fmt >> i) & 1;

    for (let i = 0; i < 8; i++) modules[size - 1 - i][8] = (fmt >> i) & 1;
    for (let i = 8; i < 15; i++) modules[8][size - 15 + i] = (fmt >> i) & 1;

    return modules;
  }

  function toSvg(text, options) {
    const opts = Object.assign({ fg: '#0d1412', bg: 'transparent', quietZone: 2 }, options);
    const matrix = buildMatrix(text);
    const size = matrix.length;
    const total = size + opts.quietZone * 2;
    let d = '';
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (matrix[r][c]) {
          d += `M${c + opts.quietZone},${r + opts.quietZone}h1v1h-1z`;
        }
      }
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" shape-rendering="crispEdges" role="img" aria-label="Código QR de verificación oficial">
      ${opts.bg !== 'transparent' ? `<rect width="${total}" height="${total}" fill="${opts.bg}"/>` : ''}
      <path d="${d}" fill="${opts.fg}"/>
    </svg>`;
  }

  global.ColanQR = { toSvg };
})(window);
