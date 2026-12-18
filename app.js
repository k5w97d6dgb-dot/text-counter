/* 글자수·바이트 계산기 — 모든 계산은 브라우저 안에서만 수행됩니다.

   ※ 계산 로직을 calc.js 로 떼어 `node --test` 하는 방식에서는 제외했다.
      EUC-KR 바이트는 브라우저 `TextDecoder('euc-kr')` 로 만든 2바이트 역표에 의존해서,
      Node 의 TextDecoder('euc-kr') 와 결과가 같다고 보장할 수 없다. 이 도구의 검증 기준은
      브라우저 스모크 테스트(라이브 페이지 실측)이다. README '테스트' 항목 참고. */
'use strict';

/* ============================================================
   1. 순수 계산 함수 (DOM과 무관)
   ============================================================ */

const graphemeSegmenter =
  (typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function')
    ? new Intl.Segmenter('ko', { granularity: 'grapheme' })
    : null;

function isRegionalIndicator(cp) {
  return cp >= 0x1F1E6 && cp <= 0x1F1FF;
}

function isHangulLeading(cp) {
  return (cp >= 0x1100 && cp <= 0x115F) || (cp >= 0xA960 && cp <= 0xA97C);
}
function isHangulVowel(cp) {
  return (cp >= 0x1160 && cp <= 0x11A7) || (cp >= 0xD7B0 && cp <= 0xD7C6);
}
function isHangulTrailing(cp) {
  return (cp >= 0x11A8 && cp <= 0x11FF) || (cp >= 0xD7CB && cp <= 0xD7FB);
}

function isGraphemeExtend(cp) {
  return (cp >= 0x0300 && cp <= 0x036F) ||
    (cp >= 0x0483 && cp <= 0x0489) ||
    (cp >= 0x0591 && cp <= 0x05BD) || (cp === 0x05BF) || (cp >= 0x05C1 && cp <= 0x05C2) || (cp >= 0x05C4 && cp <= 0x05C5) || (cp === 0x05C7) ||
    (cp >= 0x0610 && cp <= 0x061A) || (cp >= 0x064B && cp <= 0x065F) || (cp === 0x0670) || (cp >= 0x06D6 && cp <= 0x06DC) || (cp >= 0x06DF && cp <= 0x06E4) || (cp >= 0x06E7 && cp <= 0x06E8) || (cp >= 0x06EA && cp <= 0x06ED) ||
    (cp >= 0x0711 && cp <= 0x0711) || (cp >= 0x0730 && cp <= 0x074A) ||
    (cp >= 0x07A6 && cp <= 0x07B0) || (cp >= 0x07EB && cp <= 0x07F3) ||
    (cp >= 0x0816 && cp <= 0x0819) || (cp >= 0x081B && cp <= 0x0823) || (cp >= 0x0825 && cp <= 0x0827) || (cp >= 0x0829 && cp <= 0x082D) ||
    (cp >= 0x0859 && cp <= 0x085B) ||
    (cp >= 0x08D3 && cp <= 0x08E1) || (cp >= 0x08E3 && cp <= 0x0902) ||
    (cp >= 0x093A && cp <= 0x093A) || (cp >= 0x093C && cp <= 0x093C) || (cp >= 0x0941 && cp <= 0x0948) || (cp >= 0x094D && cp <= 0x094D) || (cp >= 0x0951 && cp <= 0x0957) || (cp >= 0x0962 && cp <= 0x0963) ||
    (cp >= 0x0981 && cp <= 0x0981) || (cp === 0x09BC) || (cp >= 0x09C1 && cp <= 0x09C4) || (cp === 0x09CD) || (cp >= 0x09E2 && cp <= 0x09E3) ||
    (cp >= 0x0A01 && cp <= 0x0A02) || (cp === 0x0A3C) || (cp >= 0x0A41 && cp <= 0x0A42) || (cp >= 0x0A47 && cp <= 0x0A48) || (cp >= 0x0A4B && cp <= 0x0A4D) || (cp === 0x0A51) || (cp >= 0x0A70 && cp <= 0x0A71) || (cp === 0x0A75) ||
    (cp >= 0x0A81 && cp <= 0x0A82) || (cp === 0x0ABC) || (cp >= 0x0AC1 && cp <= 0x0AC5) || (cp >= 0x0AC7 && cp <= 0x0AC8) || (cp === 0x0ACD) || (cp >= 0x0AE2 && cp <= 0x0AE3) ||
    (cp >= 0x0B01 && cp <= 0x0B01) || (cp === 0x0B3C) || (cp >= 0x0B3F && cp <= 0x0B3F) || (cp >= 0x0B41 && cp <= 0x0B44) || (cp === 0x0B4D) || (cp >= 0x0B56 && cp <= 0x0B56) || (cp >= 0x0B62 && cp <= 0x0B63) ||
    (cp >= 0x0B82 && cp <= 0x0B82) || (cp === 0x0BC0) || (cp === 0x0BCD) ||
    (cp >= 0x0C00 && cp <= 0x0C00) || (cp >= 0x0C3E && cp <= 0x0C40) || (cp >= 0x0C46 && cp <= 0x0C48) || (cp >= 0x0C4A && cp <= 0x0C4D) || (cp >= 0x0C55 && cp <= 0x0C56) || (cp >= 0x0C62 && cp <= 0x0C63) ||
    (cp >= 0x0C81 && cp <= 0x0C81) || (cp === 0x0CBC) || (cp >= 0x0CBF && cp <= 0x0CBF) || (cp === 0x0CC6) || (cp >= 0x0CCC && cp <= 0x0CCD) || (cp >= 0x0CE2 && cp <= 0x0CE3) ||
    (cp >= 0x0D00 && cp <= 0x0D01) || (cp >= 0x0D3B && cp <= 0x0D3C) || (cp >= 0x0D41 && cp <= 0x0D44) || (cp === 0x0D4D) || (cp >= 0x0D62 && cp <= 0x0D63) ||
    (cp >= 0x0D81 && cp <= 0x0D81) || (cp === 0x0DCA) || (cp >= 0x0DD2 && cp <= 0x0DD4) || (cp === 0x0DD6) ||
    (cp >= 0x0E31 && cp <= 0x0E31) || (cp >= 0x0E34 && cp <= 0x0E3A) || (cp >= 0x0E47 && cp <= 0x0E4E) ||
    (cp >= 0x0EB1 && cp <= 0x0EB1) || (cp >= 0x0EB4 && cp <= 0x0EBC) || (cp >= 0x0EC8 && cp <= 0x0ECD) ||
    (cp >= 0x0F18 && cp <= 0x0F19) || (cp === 0x0F35) || (cp === 0x0F37) || (cp === 0x0F39) || (cp >= 0x0F71 && cp <= 0x0F7E) || (cp >= 0x0F80 && cp <= 0x0F84) || (cp >= 0x0F86 && cp <= 0x0F87) || (cp >= 0x0F8D && cp <= 0x0F97) || (cp >= 0x0F99 && cp <= 0x0FBC) || (cp === 0x0FC6) ||
    (cp >= 0x102D && cp <= 0x1030) || (cp >= 0x1032 && cp <= 0x1037) || (cp >= 0x1039 && cp <= 0x103A) || (cp >= 0x103D && cp <= 0x103E) || (cp >= 0x1058 && cp <= 0x1059) || (cp >= 0x105E && cp <= 0x1060) || (cp >= 0x1071 && cp <= 0x1074) || (cp === 0x1082) || (cp >= 0x1085 && cp <= 0x1086) || (cp === 0x108D) || (cp === 0x109D) ||
    (cp >= 0x135D && cp <= 0x135F) ||
    (cp >= 0x1712 && cp <= 0x1714) || (cp >= 0x1732 && cp <= 0x1734) || (cp >= 0x1752 && cp <= 0x1753) || (cp >= 0x1772 && cp <= 0x1773) ||
    (cp >= 0x17B4 && cp <= 0x17B5) || (cp >= 0x17B7 && cp <= 0x17BD) || (cp === 0x17C6) || (cp >= 0x17C9 && cp <= 0x17D3) || (cp === 0x17DD) ||
    (cp >= 0x180B && cp <= 0x180D) || (cp === 0x18A9) ||
    (cp >= 0x1920 && cp <= 0x1922) || (cp >= 0x1927 && cp <= 0x1928) || (cp === 0x1932) || (cp >= 0x1939 && cp <= 0x193B) ||
    (cp >= 0x1A17 && cp <= 0x1A18) || (cp === 0x1A1B) || (cp === 0x1A56) || (cp >= 0x1A58 && cp <= 0x1A5E) || (cp === 0x1A60) || (cp === 0x1A62) || (cp >= 0x1A65 && cp <= 0x1A6C) || (cp >= 0x1A73 && cp <= 0x1A7C) || (cp === 0x1A7F) ||
    (cp >= 0x1AB0 && cp <= 0x1AFF) ||
    (cp >= 0x1B00 && cp <= 0x1B03) || (cp === 0x1B34) || (cp >= 0x1B36 && cp <= 0x1B3A) || (cp === 0x1B3C) || (cp === 0x1B42) || (cp >= 0x1B6B && cp <= 0x1B73) ||
    (cp >= 0x1B80 && cp <= 0x1B81) || (cp >= 0x1BA2 && cp <= 0x1BA5) || (cp >= 0x1BA8 && cp <= 0x1BA9) || (cp >= 0x1BAB && cp <= 0x1BAD) || (cp === 0x1BE6) || (cp >= 0x1BE8 && cp <= 0x1BE9) || (cp === 0x1BED) || (cp >= 0x1BEF && cp <= 0x1BF1) ||
    (cp >= 0x1C2C && cp <= 0x1C33) || (cp >= 0x1C36 && cp <= 0x1C37) ||
    (cp >= 0x1CD0 && cp <= 0x1CD2) || (cp >= 0x1CD4 && cp <= 0x1CE0) || (cp >= 0x1CE2 && cp <= 0x1CE8) || (cp === 0x1CED) || (cp === 0x1CF4) || (cp >= 0x1CF8 && cp <= 0x1CF9) ||
    (cp >= 0x1DC0 && cp <= 0x1DFF) ||
    (cp >= 0x200C && cp <= 0x200C) ||
    (cp >= 0x20D0 && cp <= 0x20F0) ||
    (cp >= 0x2CEF && cp <= 0x2CF1) || (cp === 0x2D7F) ||
    (cp >= 0x2DE0 && cp <= 0x2DFF) ||
    (cp >= 0x302A && cp <= 0x302F) || (cp >= 0x3099 && cp <= 0x309A) ||
    (cp >= 0xA66F && cp <= 0xA672) || (cp >= 0xA674 && cp <= 0xA67D) || (cp >= 0xA69E && cp <= 0xA69F) ||
    (cp >= 0xA6F0 && cp <= 0xA6F1) || (cp === 0xA802) || (cp === 0xA806) || (cp === 0xA80B) || (cp >= 0xA825 && cp <= 0xA826) || (cp === 0xA8C4) || (cp >= 0xA8E0 && cp <= 0xA8F1) ||
    (cp >= 0xA926 && cp <= 0xA92D) || (cp >= 0xA947 && cp <= 0xA951) || (cp >= 0xA980 && cp <= 0xA982) || (cp === 0xA9B3) || (cp >= 0xA9B6 && cp <= 0xA9B9) || (cp >= 0xA9BC && cp <= 0xA9BD) || (cp === 0xA9E5) || (cp >= 0xAA29 && cp <= 0xAA2E) || (cp >= 0xAA31 && cp <= 0xAA32) || (cp >= 0xAA35 && cp <= 0xAA36) || (cp === 0xAA43) || (cp === 0xAA4C) || (cp === 0xAA7C) || (cp === 0xAAB0) || (cp >= 0xAAB2 && cp <= 0xAAB4) || (cp >= 0xAAB7 && cp <= 0xAAB8) || (cp >= 0xAABE && cp <= 0xAABF) || (cp === 0xAAC1) ||
    (cp >= 0xAAEC && cp <= 0xAAED) || (cp === 0xAAF6) || (cp === 0xABE5) || (cp === 0xABE8) || (cp === 0xABED) ||
    (cp >= 0xFB1E && cp <= 0xFB1E) ||
    (cp >= 0xFE00 && cp <= 0xFE0F) || (cp >= 0xFE20 && cp <= 0xFE2F) ||
    (cp >= 0x101FD && cp <= 0x101FD) || (cp >= 0x102E0 && cp <= 0x102E0) ||
    (cp >= 0x10376 && cp <= 0x1037A) ||
    (cp >= 0x10A01 && cp <= 0x10A03) || (cp >= 0x10A05 && cp <= 0x10A06) || (cp >= 0x10A0C && cp <= 0x10A0F) || (cp >= 0x10A38 && cp <= 0x10A3A) || (cp === 0x10A3F) ||
    (cp >= 0x10AE5 && cp <= 0x10AE6) ||
    (cp >= 0x11001 && cp <= 0x11001) || (cp >= 0x11038 && cp <= 0x11046) ||
    (cp >= 0x1D165 && cp <= 0x1D169) || (cp >= 0x1D16D && cp <= 0x1D172) || (cp >= 0x1D17B && cp <= 0x1D182) || (cp >= 0x1D185 && cp <= 0x1D18B) || (cp >= 0x1D1AA && cp <= 0x1D1AD) ||
    (cp >= 0x1D242 && cp <= 0x1D244) ||
    (cp >= 0x1DA00 && cp <= 0x1DA36) || (cp >= 0x1DA3B && cp <= 0x1DA6C) || (cp === 0x1DA75) || (cp === 0x1DA84) || (cp >= 0x1DA9B && cp <= 0x1DA9F) || (cp >= 0x1DAA1 && cp <= 0x1DAAF) ||
    (cp >= 0x1E000 && cp <= 0x1E006) || (cp >= 0x1E008 && cp <= 0x1E018) || (cp >= 0x1E01B && cp <= 0x1E021) || (cp >= 0x1E023 && cp <= 0x1E024) || (cp >= 0x1E026 && cp <= 0x1E02A) ||
    (cp >= 0x1E130 && cp <= 0x1E136) ||
    (cp >= 0x1E2EC && cp <= 0x1E2EF) ||
    (cp >= 0x1E8D0 && cp <= 0x1E8D6) ||
    (cp >= 0x1E944 && cp <= 0x1E94A) ||
    (cp >= 0xE0020 && cp <= 0xE007F) ||   // 태그 문자
    (cp >= 0xE0100 && cp <= 0xE01EF) ||   // 보충 변형 선택자
    (cp >= 0x1F3FB && cp <= 0x1F3FF);     // 이모지 피부색
}

/**
 * Intl.Segmenter가 없는 환경을 위한 자소 근사 분리기.
 * CRLF·국기·한글 자모·ZWJ 이모지·결합 문자를 한 글자로 묶는다.
 */
function fallbackGraphemes(text) {
  const cps = Array.from(text);
  const out = [];
  let i = 0;

  while (i < cps.length) {
    if (cps[i] === '\r' && cps[i + 1] === '\n') {
      out.push('\r\n');
      i += 2;
      continue;
    }

    let cp = cps[i].codePointAt(0);

    if (isRegionalIndicator(cp) && i + 1 < cps.length && isRegionalIndicator(cps[i + 1].codePointAt(0))) {
      out.push(cps[i] + cps[i + 1]);
      i += 2;
      continue;
    }

    let cluster = cps[i];
    let j = i + 1;

    if (isHangulLeading(cp)) {
      while (j < cps.length && isHangulLeading(cps[j].codePointAt(0))) { cluster += cps[j]; j++; }
      if (j < cps.length && isHangulVowel(cps[j].codePointAt(0))) { cluster += cps[j]; j++; }
      while (j < cps.length && isHangulVowel(cps[j].codePointAt(0))) { cluster += cps[j]; j++; }
      if (j < cps.length && isHangulTrailing(cps[j].codePointAt(0))) { cluster += cps[j]; j++; }
      while (j < cps.length && isHangulTrailing(cps[j].codePointAt(0))) { cluster += cps[j]; j++; }
      out.push(cluster);
      i = j;
      continue;
    }

    if (isHangulVowel(cp)) {
      while (j < cps.length && isHangulVowel(cps[j].codePointAt(0))) { cluster += cps[j]; j++; }
      if (j < cps.length && isHangulTrailing(cps[j].codePointAt(0))) { cluster += cps[j]; j++; }
      while (j < cps.length && isHangulTrailing(cps[j].codePointAt(0))) { cluster += cps[j]; j++; }
      out.push(cluster);
      i = j;
      continue;
    }

    while (j < cps.length) {
      const next = cps[j].codePointAt(0);
      if (isGraphemeExtend(next) || next === 0x200D) {
        cluster += cps[j];
        j++;
        continue;
      }
      if (cps[j - 1].codePointAt(0) === 0x200D) {
        cluster += cps[j];
        j++;
        continue;
      }
      break;
    }

    out.push(cluster);
    i = j;
  }

  return out;
}

function graphemes(text) {
  if (graphemeSegmenter) {
    const out = [];
    for (const part of graphemeSegmenter.segment(text)) out.push(part.segment);
    return out;
  }
  return fallbackGraphemes(text);
}

function countGraphemes(text) {
  return graphemes(text).length;
}

function countNoSpace(text) {
  let n = 0;
  for (const g of graphemes(text)) {
    if (!/\s/u.test(g)) n++;
  }
  return n;
}

function countWords(text) {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  const tokens = trimmed.split(/\s+/u);
  let n = 0;
  for (const token of tokens) {
    if (/[\p{L}\p{N}\p{Extended_Pictographic}]/u.test(token)) n++;
  }
  return n;
}

function countLines(text) {
  if (!text) return 0;
  return text.split(/\r\n|\r|\n/).length;
}

function countBreaks(text) {
  const m = text.match(/\r\n|\r|\n/g);
  return m ? m.length : 0;
}

function utf8LengthOfCodePoint(cp) {
  if (cp < 0x80) return 1;
  if (cp < 0x800) return 2;
  if (cp < 0x10000) return 3;
  return 4;
}

function utf8Bytes(text) {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(text).length;
  }
  let total = 0;
  for (const ch of text) total += utf8LengthOfCodePoint(ch.codePointAt(0));
  return total;
}

function isHangulCodePoint(cp) {
  return (cp >= 0xAC00 && cp <= 0xD7A3) || // 완성형 음절
    (cp >= 0x1100 && cp <= 0x11FF) ||       // 한글 자모
    (cp >= 0x3130 && cp <= 0x318F) ||       // 호환 자모
    (cp >= 0xA960 && cp <= 0xA97F) ||
    (cp >= 0xD7B0 && cp <= 0xD7FF);
}

/**
 * NEIS(나이스) 바이트.
 * 한글·한자 등 비ASCII는 UTF-8 바이트(대부분 3B), ASCII는 1B,
 * 줄바꿈은 lineBreakBytes(기본 2B).
 */
function neisBytes(text, lineBreakBytes) {
  const lb = lineBreakBytes === 1 ? 1 : 2;
  let total = 0, hangul = 0, ascii = 0, spaces = 0, breaks = 0, other = 0;
  const chars = Array.from(text);

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const cp = ch.codePointAt(0);

    if (ch === '\r') {
      if (chars[i + 1] === '\n') i++;
      total += lb; breaks++;
      continue;
    }
    if (ch === '\n' || ch === '\u2028' || ch === '\u2029') {
      total += lb; breaks++;
      continue;
    }
    if (cp <= 0x7F) {
      total += 1;
      if (ch === ' ' || ch === '\t') spaces++;
      else ascii++;
      continue;
    }
    total += utf8LengthOfCodePoint(cp);
    if (isHangulCodePoint(cp)) hangul++;
    else other++;
  }

  return { total, hangul, ascii, spaces, breaks, other };
}

/* ------------------------------------------------------------
   EUC-KR(완성형) 2바이트 역표
   범위를 어림잡지 않고, 브라우저의 TextDecoder('euc-kr')로 실제 2바이트 조합
   (선행 0x81~0xFE, 후행 0x41~0xFE)을 하나씩 디코드해 '글자 -> 2바이트' 역표를 만든다.
   표에 없는 문자는 실제 변환에서 '?'(1B)로 바뀌므로 1B로 센다.
   예) ① ⅰ 처럼 완성형에 있는 기호는 2B, ☀ £ — 처럼 없는 문자는 1B.
   ------------------------------------------------------------ */
let eucKrTable = null;
let eucKrTableBuilt = false;

function getEucKrTable() {
  if (eucKrTableBuilt) return eucKrTable;
  eucKrTableBuilt = true;
  try {
    if (typeof TextDecoder === 'undefined') return null;
    const decoder = new TextDecoder('euc-kr', { fatal: true });
    const pair = new Uint8Array(2);
    const table = new Set();
    for (let lead = 0x81; lead <= 0xFE; lead++) {
      pair[0] = lead;
      for (let trail = 0x41; trail <= 0xFE; trail++) {
        pair[1] = trail;
        let decoded;
        try {
          decoded = decoder.decode(pair);
        } catch (err) {
          continue; // 이 조합은 완성형에 없음
        }
        if (decoded && decoded.length === 1 && decoded.charCodeAt(0) !== 0xFFFD) {
          table.add(decoded);
        }
      }
    }
    if (table.size > 1000) eucKrTable = table;
  } catch (err) {
    eucKrTable = null;
  }
  return eucKrTable;
}

/**
 * TextDecoder를 쓸 수 없는 아주 오래된 환경을 위한 근사 판정.
 * 한글 음절·한자·전각 기호만 2B로 보고 나머지는 1B로 본다(정확도 낮음).
 */
function approximateEucKrDoubleByte(cp) {
  return (cp >= 0xAC00 && cp <= 0xD7A3) || // 한글 음절
    (cp >= 0x3130 && cp <= 0x318F) ||       // 호환 자모
    (cp >= 0x4E00 && cp <= 0x9FFF) ||       // 한자
    (cp >= 0xF900 && cp <= 0xFAFF) ||       // 호환 한자
    (cp >= 0x3040 && cp <= 0x30FF) ||       // 히라가나·가타카나
    (cp >= 0xFF01 && cp <= 0xFF60) ||       // 전각 영숫자·기호
    (cp >= 0xFFE0 && cp <= 0xFFE6);
}

function euckrCostOfChar(ch) {
  const cp = ch.codePointAt(0);
  if (cp <= 0x7F) return 1;
  if (ch.length !== 1) return 1; // 서로게이트 쌍(완성형 밖) = ? 1B
  const table = getEucKrTable();
  if (table) return table.has(ch) ? 2 : 1;
  return approximateEucKrDoubleByte(cp) ? 2 : 1;
}

/** 완성형에 없는 문자(실제 변환 시 ? 1B)인지 */
function isEucKrMissing(ch) {
  const cp = ch.codePointAt(0);
  if (cp <= 0x7F) return false;
  if (ch.length !== 1) return true;
  const table = getEucKrTable();
  if (table) return !table.has(ch);
  return !approximateEucKrDoubleByte(cp);
}

function euckrBytes(text) {
  let total = 0, unrepresentable = 0, breaks = 0;
  const chars = Array.from(text);

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const cp = ch.codePointAt(0);

    if (ch === '\r') {
      if (chars[i + 1] === '\n') i++;
      total += 2; breaks++;
      continue;
    }
    if (ch === '\n' || ch === '\u2028' || ch === '\u2029') {
      total += 1; breaks++;
      continue;
    }
    if (isEucKrMissing(ch)) unrepresentable++;
    total += euckrCostOfChar(ch);
  }

  return { total, unrepresentable, breaks };
}

/** 완성형 90B 같은 제한에 맞춰 글을 여러 건으로 나눈다. */
function splitByEuckr(text, limit) {
  const chars = Array.from(text);
  const chunks = [];
  let current = '';
  let bytes = 0;

  for (let i = 0; i < chars.length; i++) {
    let ch = chars[i];
    if (ch === '\r' && chars[i + 1] === '\n') { ch = '\r\n'; i++; }
    const cost = ch === '\r\n' ? 2 : euckrCostOfChar(ch);

    if (bytes + cost > limit && current) {
      chunks.push(current);
      current = '';
      bytes = 0;
    }
    current += ch;
    bytes += cost;
  }
  if (current || chunks.length === 0) chunks.push(current);
  return chunks;
}

/** 공백을 모두 제거하고 앞뒤를 정리한 복사용 텍스트 */
function stripAllWhitespace(text) {
  return text.replace(/\s+/gu, '');
}

/** 줄마다 앞뒤 공백을 정리하고, 중복 공백·빈 줄을 줄인 복사용 텍스트 */
function cleanWhitespace(text) {
  return text
    .split(/\r\n|\r|\n/)
    .map((line) => line.replace(/[ \t\u00A0]+/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function analyze(text, lineBreakBytes) {
  return {
    chars: countGraphemes(text),
    charsNoSpace: countNoSpace(text),
    words: countWords(text),
    lines: countLines(text),
    breaks: countBreaks(text),
    neis: neisBytes(text, lineBreakBytes),
    utf8: utf8Bytes(text),
    euckr: euckrBytes(text)
  };
}

/* ============================================================
   2. 화면 (DOM이 있을 때만 실행)
   ============================================================ */

const PRESETS = {
  none: {
    label: '제한 없음', metric: 'chars', limit: null, preview: 'doc', kind: '기본',
    note: '제한을 두지 않고 글자수와 바이트만 확인합니다.'
  },
  resume1000: {
    label: '자기소개서 1,000자', metric: 'chars', limit: 1000, preview: 'doc', kind: '자기소개서',
    note: '기관·문항마다 기준이 다릅니다. 지원하는 곳의 입력 화면 값을 우선 확인하세요.'
  },
  resume1500: {
    label: '자기소개서 1,500자', metric: 'chars', limit: 1500, preview: 'doc', kind: '자기소개서',
    note: '기관·문항마다 기준이 다릅니다. 지원하는 곳의 입력 화면 값을 우선 확인하세요.'
  },
  resume2000: {
    label: '자기소개서 2,000자', metric: 'chars', limit: 2000, preview: 'doc', kind: '자기소개서',
    note: '기관·문항마다 기준이 다릅니다. 지원하는 곳의 입력 화면 값을 우선 확인하세요.'
  },
  neis1500: {
    label: 'NEIS 세특 1,500B', metric: 'neis', limit: 1500, preview: 'doc', kind: 'NEIS 학생부',
    note: 'NEIS 한도는 학교급·학년도·항목에 따라 다릅니다. 학교 안내와 입력 화면의 바이트 표시를 확인하세요.'
  },
  neis900: {
    label: 'NEIS 행동특성 900B', metric: 'neis', limit: 900, preview: 'doc', kind: 'NEIS 학생부',
    note: 'NEIS 한도는 학교급·학년도·항목에 따라 다릅니다. 학교 안내와 입력 화면의 바이트 표시를 확인하세요.'
  },
  blog2000: {
    label: '블로그 글 2,000자', metric: 'chars', limit: 2000, preview: 'blog', kind: '블로그',
    note: '블로그에는 강제 글자수 한도가 없습니다. 2,000자는 읽기 좋은 권장 분량입니다.'
  },
  insta2200: {
    label: '인스타그램 캡션 2,200자', metric: 'chars', limit: 2200, preview: 'insta', kind: '인스타그램',
    note: '인스타그램 캡션 한도는 2,200자이며, 125자부터 "더 보기"로 접힙니다.'
  },
  yt100: {
    label: '유튜브 제목 100자', metric: 'chars', limit: 100, preview: 'youtube', kind: '유튜브',
    note: '유튜브 제목은 100자까지 입력됩니다. 모바일에서는 앞부분만 보이는 경우가 많습니다.'
  },
  sms90: {
    label: '문자(SMS) 90B', metric: 'euckr', limit: 90, preview: 'sms', kind: '문자(SMS)',
    note: '국내 SMS는 보통 완성형 90B(한글 약 45자)입니다. 넘으면 LMS·MMS로 바뀌거나 나뉘어 발송될 수 있습니다.'
  },
  custom: {
    label: '직접 목표', metric: 'chars', limit: null, preview: 'doc', kind: '직접 목표',
    note: '직접 입력한 목표입니다. 실제 입력 화면의 기준을 우선 확인하세요.'
  }
};

const STORAGE_KEY = 'text-counter.v1';
const THEME_KEY = 'text-counter.theme';
const MAX_PREVIEW = 900;

if (typeof document !== 'undefined') {
  document.addEventListener('DOMContentLoaded', init);
}

function init() {
  const $ = (id) => document.getElementById(id);
  const el = {
    input: $('textInput'),
    statChars: $('statChars'),
    statCharsNoSpace: $('statCharsNoSpace'),
    statWords: $('statWords'),
    statLines: $('statLines'),
    statNeis: $('statNeis'),
    statUtf8: $('statUtf8'),
    statEuckr: $('statEuckr'),
    neisBreakdown: $('neisBreakdown'),
    euckrNote: $('euckrNote'),
    lbHint: $('lbHint'),
    presetSelect: $('presetSelect'),
    customRow: $('customRow'),
    customMetric: $('customMetric'),
    customLimit: $('customLimit'),
    limitCurrent: $('limitCurrent'),
    limitRemain: $('limitRemain'),
    limitFill: $('limitFill'),
    limitProgress: $('limitProgress'),
    limitNote: $('limitNote'),
    previewKind: $('previewKind'),
    previewBody: $('previewBody'),
    saveState: $('saveState'),
    resetSave: $('resetSave'),
    clearAll: $('clearAll'),
    copyAll: $('copyAll'),
    copyNoSpace: $('copyNoSpace'),
    copyClean: $('copyClean'),
    downloadTxt: $('downloadTxt'),
    themeToggle: $('themeToggle'),
    toast: $('toast'),
    year: $('year')
  };

  const state = {
    presetId: 'none',
    customMetric: 'chars',
    customLimit: '',
    lineBreakBytes: 2,
    text: ''
  };

  if (el.year) el.year.textContent = String(new Date().getFullYear());

  /* ---------- 테마 ---------- */
  function applyTheme(theme) {
    if (theme === 'dark' || theme === 'light') {
      document.documentElement.setAttribute('data-theme', theme);
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
  }
  let storedTheme = null;
  try { storedTheme = localStorage.getItem(THEME_KEY); } catch (e) {}
  applyTheme(storedTheme);

  el.themeToggle.addEventListener('click', () => {
    const current = document.documentElement.getAttribute('data-theme');
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const next = current ? (current === 'dark' ? 'light' : 'dark') : (prefersDark ? 'light' : 'dark');
    applyTheme(next);
    try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
  });

  /* ---------- 임시저장 ---------- */
  let saveTimer = 0;
  let toastTimer = 0;
  function saveNow() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        text: state.text,
        presetId: state.presetId,
        customMetric: state.customMetric,
        customLimit: state.customLimit,
        lineBreakBytes: state.lineBreakBytes,
        savedAt: Date.now()
      }));
      const t = new Date();
      const hh = String(t.getHours()).padStart(2, '0');
      const mm = String(t.getMinutes()).padStart(2, '0');
      el.saveState.textContent = '이 브라우저에 임시저장됨 · ' + hh + ':' + mm;
    } catch (e) {
      el.saveState.textContent = '임시저장을 사용할 수 없습니다';
    }
  }
  function scheduleSave() {
    clearTimeout(saveTimer);
    saveTimer = window.setTimeout(saveNow, 700);
  }

  function loadSaved() {
    let saved = null;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) saved = JSON.parse(raw);
    } catch (e) { saved = null; }
    if (!saved || typeof saved !== 'object') return false;

    state.text = typeof saved.text === 'string' ? saved.text : '';
    state.presetId = PRESETS[saved.presetId] ? saved.presetId : 'none';
    state.customMetric = ['chars', 'neis', 'euckr'].includes(saved.customMetric) ? saved.customMetric : 'chars';
    state.customLimit = typeof saved.customLimit === 'string' ? saved.customLimit : '';
    state.lineBreakBytes = saved.lineBreakBytes === 1 ? 1 : 2;
    return true;
  }

  function applyStateToControls() {
    el.input.value = state.text;
    el.presetSelect.value = state.presetId;
    el.customMetric.value = state.customMetric;
    el.customLimit.value = state.customLimit;
    el.customRow.hidden = state.presetId !== 'custom';
    const radio = document.querySelector('input[name="lb"][value="' + state.lineBreakBytes + '"]');
    if (radio) radio.checked = true;
  }

  const restored = loadSaved();
  applyStateToControls();
  if (restored) {
    el.saveState.textContent = '이전에 쓰던 글을 복원했어요';
    if (state.text) showToast('이 브라우저에 저장된 글을 복원했습니다.');
  } else {
    el.saveState.textContent = '자동 임시저장 켜짐';
  }

  /* ---------- 계산·렌더 ---------- */
  let frame = 0;
  function scheduleRender() {
    if (frame) return;
    frame = window.requestAnimationFrame(() => {
      frame = 0;
      render();
    });
  }

  function fmt(n) {
    return Number(n).toLocaleString('ko-KR');
  }

  function metricValue(stats, metric) {
    if (metric === 'neis') return stats.neis.total;
    if (metric === 'euckr') return stats.euckr.total;
    return stats.chars;
  }

  function metricUnit(metric) {
    return metric === 'chars' ? '자' : 'B';
  }

  function currentPreset() {
    return PRESETS[state.presetId] || PRESETS.none;
  }

  function currentLimit() {
    if (state.presetId === 'custom') {
      const n = parseInt(state.customLimit, 10);
      return Number.isFinite(n) && n > 0 ? n : null;
    }
    return currentPreset().limit;
  }

  function currentMetric() {
    return state.presetId === 'custom' ? state.customMetric : currentPreset().metric;
  }

  function render() {
    const stats = analyze(state.text, state.lineBreakBytes);

    el.statChars.textContent = fmt(stats.chars);
    el.statCharsNoSpace.textContent = fmt(stats.charsNoSpace);
    el.statWords.textContent = fmt(stats.words);
    el.statLines.textContent = fmt(stats.lines);

    el.statNeis.textContent = fmt(stats.neis.total);
    el.statUtf8.textContent = fmt(stats.utf8);
    el.statEuckr.textContent = fmt(stats.euckr.total);
    el.lbHint.textContent = state.lineBreakBytes + 'B';

    let breakdown = '한글 ' + fmt(stats.neis.hangul) + '자 · 영문·숫자·기호 ' + fmt(stats.neis.ascii) +
      '자 · 공백 ' + fmt(stats.neis.spaces) + '개 · 줄바꿈 ' + fmt(stats.neis.breaks) + '회';
    if (stats.neis.other) breakdown += ' · 기타 ' + fmt(stats.neis.other) + '자';
    el.neisBreakdown.textContent = breakdown;

    el.euckrNote.textContent = stats.euckr.unrepresentable
      ? '완성형에 없는 문자 ' + fmt(stats.euckr.unrepresentable) + '개는 ?로 계산 (1B)'
      : '완성형 기준 · 문자(SMS) 90B 확인용';

    renderLimit(stats);
    renderPreview(stats);
  }

  function renderLimit(stats) {
    const metric = currentMetric();
    const unit = metricUnit(metric);
    const value = metricValue(stats, metric);
    const limit = currentLimit();
    const preset = currentPreset();

    el.limitNote.textContent = preset.note;

    if (!limit) {
      el.limitCurrent.textContent = fmt(value) + unit;
      el.limitRemain.textContent = '제한 없음 · 자유롭게 확인';
      el.limitRemain.className = 'limit-remain';
      el.limitFill.style.width = '0%';
      el.limitFill.className = 'progress-bar';
      el.limitProgress.setAttribute('aria-valuenow', '0');
      return;
    }

    const ratio = value / limit;
    const remain = limit - value;
    el.limitCurrent.textContent = fmt(value) + ' / ' + fmt(limit) + unit;

    if (remain >= 0) {
      el.limitRemain.textContent = fmt(remain) + unit + ' 남음';
      el.limitRemain.className = 'limit-remain ' + (ratio >= 0.8 ? 'warn' : 'ok');
    } else {
      el.limitRemain.textContent = fmt(-remain) + unit + ' 초과';
      el.limitRemain.className = 'limit-remain over';
    }

    const pct = Math.min(100, Math.max(0, ratio * 100));
    el.limitFill.style.width = pct.toFixed(1) + '%';
    el.limitFill.className = 'progress-bar' + (ratio >= 1 ? ' over' : ratio >= 0.8 ? ' warn' : '');
    el.limitProgress.setAttribute('aria-valuenow', String(Math.round(pct)));
  }

  /* ---------- 미리보기 ---------- */
  function sliceGraphemes(text, max) {
    const g = graphemes(text);
    if (g.length <= max) return { text, cut: false };
    return { text: g.slice(0, max).join(''), cut: true };
  }

  function setText(node, value) {
    if (node) node.textContent = value;
  }

  function limitLine(stats) {
    const metric = currentMetric();
    const limit = currentLimit();
    const value = metricValue(stats, metric);
    const unit = metricUnit(metric);
    if (!limit) return fmt(value) + unit;
    const remain = limit - value;
    return fmt(value) + ' / ' + fmt(limit) + unit + (remain >= 0 ? ' · ' + fmt(remain) + unit + ' 남음' : ' · ' + fmt(-remain) + unit + ' 초과');
  }

  function isOver(stats) {
    const limit = currentLimit();
    if (!limit) return false;
    return metricValue(stats, currentMetric()) > limit;
  }

  function renderPreview(stats) {
    const preset = currentPreset();
    const text = state.text;
    const kind = state.presetId === 'custom' ? '직접 목표' : preset.kind;
    el.previewKind.textContent = kind;

    if (text.length > 20000) {
      el.previewBody.innerHTML = '<p class="preview-empty">글이 너무 길어 미리보기를 생략했습니다. 위의 계산 결과는 전체 글 기준입니다.</p>';
      return;
    }

    switch (preset.preview) {
      case 'insta': renderInsta(text, stats); break;
      case 'youtube': renderYoutube(text, stats); break;
      case 'sms': renderSms(text, stats); break;
      case 'blog': renderBlog(text, stats); break;
      default: renderDoc(text, stats, kind); break;
    }
  }

  function renderDoc(text, stats, kind) {
    const over = isOver(stats);
    el.previewBody.innerHTML =
      '<div class="pv-doc">' +
        '<div class="pv-doc-head"><span id="pvDocTitle"></span><span>입력란 미리보기</span></div>' +
        '<div class="pv-doc-body" id="pvDocBody"></div>' +
        '<div class="pv-doc-foot" id="pvDocFoot"></div>' +
      '</div>';
    setText(document.getElementById('pvDocTitle'), kind === 'NEIS 학생부' ? 'NEIS 학생부 입력란' : (kind === '기본' ? '글 입력란' : kind + ' 입력란'));
    const body = document.getElementById('pvDocBody');
    body.textContent = text ? sliceGraphemes(text, MAX_PREVIEW).text : '입력하면 여기에 그대로 표시됩니다.';
    if (!text) body.classList.add('is-empty');
    const foot = document.getElementById('pvDocFoot');
    foot.textContent = limitLine(stats);
    if (over) foot.classList.add('over');
  }

  function renderInsta(text, stats) {
    const cut = sliceGraphemes(text, 125);
    el.previewBody.innerHTML =
      '<div class="pv-insta">' +
        '<div class="pv-insta-head"><span class="pv-avatar" aria-hidden="true"></span><span class="pv-user">digital_tips_lab</span></div>' +
        '<div class="pv-insta-img">이미지 영역</div>' +
        '<div class="pv-insta-body"><span id="pvInstaText"></span><span class="pv-more" id="pvInstaMore"></span></div>' +
        '<div class="pv-meta" id="pvInstaMeta"></div>' +
      '</div>';
    setText(document.getElementById('pvInstaText'), cut.text || '캡션을 입력해 보세요.');
    if (cut.cut) {
      setText(document.getElementById('pvInstaMore'), ' … 더 보기');
    }
    const over = isOver(stats);
    const meta = document.getElementById('pvInstaMeta');
    meta.textContent = limitLine(stats);
    if (over) meta.style.color = 'var(--err)';
  }

  function renderYoutube(text, stats) {
    const firstLine = text.split(/\r\n|\r|\n/)[0] || '';
    const cut = sliceGraphemes(firstLine, 100);
    const over = isOver(stats);
    el.previewBody.innerHTML =
      '<div class="pv-yt">' +
        '<div class="pv-yt-thumb"><span class="pv-yt-play" aria-hidden="true">▶</span></div>' +
        '<div class="pv-yt-row"><span class="pv-yt-avatar" aria-hidden="true"></span><div>' +
          '<div class="pv-yt-title" id="pvYtTitle"></div>' +
          '<div class="pv-yt-channel">디지털 꿀팁 연구소</div>' +
          '<div class="pv-yt-count" id="pvYtCount"></div>' +
        '</div></div>' +
      '</div>';
    setText(document.getElementById('pvYtTitle'), cut.text ? cut.text + (cut.cut ? '…' : '') : '영상 제목을 입력해 보세요.');
    const count = document.getElementById('pvYtCount');
    count.textContent = limitLine(stats);
    if (over) count.classList.add('over');
  }

  function renderSms(text, stats) {
    const limit = currentLimit() || 90;
    const chunks = splitByEuckr(text, limit);
    const first = chunks[0] || '';
    const second = chunks[1] || '';
    const over = isOver(stats);
    el.previewBody.innerHTML =
      '<div class="pv-sms">' +
        '<div class="pv-sms-bar"><span>문자 미리보기</span><span class="pv-sms-count" id="pvSmsCount"></span></div>' +
        '<div class="pv-bubble" id="pvSmsFirst"></div>' +
        '<div class="pv-bubble is-next" id="pvSmsSecond" hidden></div>' +
        '<div class="pv-sms-note" id="pvSmsNote"></div>' +
      '</div>';
    setText(document.getElementById('pvSmsFirst'), first ? sliceGraphemes(first, 200).text + (graphemes(first).length > 200 ? '…' : '') : '보낼 문자를 입력해 보세요.');
    const count = document.getElementById('pvSmsCount');
    count.textContent = fmt(stats.euckr.total) + 'B / ' + fmt(limit) + 'B · ' + fmt(chunks.length) + '건';
    if (over) count.classList.add('over');

    if (second) {
      const box = document.getElementById('pvSmsSecond');
      box.hidden = false;
      box.textContent = sliceGraphemes(second, 120).text + (graphemes(second).length > 120 ? '…' : '');
    }
    setText(document.getElementById('pvSmsNote'), chunks.length > 1
      ? '90B를 넘어 ' + fmt(chunks.length) + '건으로 나뉩니다. LMS·MMS로 바뀌거나 건당 요금이 붙을 수 있습니다.'
      : '한 건으로 보낼 수 있는 분량입니다.');
  }

  function renderBlog(text, stats) {
    const lines = text.split(/\r\n|\r|\n/);
    const firstLine = lines[0] || '';
    const rest = lines.slice(1).join('\n').replace(/^\n+/, '');
    const title = sliceGraphemes(firstLine, 60);
    const over = isOver(stats);
    el.previewBody.innerHTML =
      '<div class="pv-blog">' +
        '<div class="pv-blog-head">스마트폰 꿀팁 · 블로그 글</div>' +
        '<div class="pv-blog-title" id="pvBlogTitle"></div>' +
        '<div class="pv-blog-body" id="pvBlogBody"></div>' +
        '<div class="pv-blog-foot" id="pvBlogFoot"></div>' +
      '</div>';
    setText(document.getElementById('pvBlogTitle'), title.text ? title.text + (title.cut ? '…' : '') : '첫 줄이 글 제목으로 표시됩니다.');
    setText(document.getElementById('pvBlogBody'), rest ? sliceGraphemes(rest, 220).text : '둘째 줄부터 본문으로 표시됩니다.');
    const foot = document.getElementById('pvBlogFoot');
    foot.textContent = limitLine(stats);
    if (over) foot.style.color = 'var(--err)';
  }

  /* ---------- 토스트 ---------- */
  function showToast(message, isError) {
    el.toast.textContent = message;
    el.toast.hidden = false;
    el.toast.className = 'toast' + (isError ? ' err' : '');
    clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => { el.toast.hidden = true; }, 2800);
  }

  /* ---------- 복사·저장 ---------- */
  async function copyText(value, successMessage) {
    if (!value) {
      showToast('복사할 내용이 없습니다.', true);
      return;
    }
    let ok = false;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(value);
        ok = true;
      }
    } catch (e) { ok = false; }

    if (!ok) {
      const area = document.createElement('textarea');
      area.value = value;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.left = '-9999px';
      document.body.appendChild(area);
      area.select();
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      document.body.removeChild(area);
    }
    showToast(ok ? successMessage : '복사하지 못했습니다. 직접 선택해 복사해 주세요.', !ok);
  }

  /* ---------- 이벤트 ---------- */
  el.input.addEventListener('input', () => {
    state.text = el.input.value;
    scheduleRender();
    scheduleSave();
  });

  el.presetSelect.addEventListener('change', () => {
    state.presetId = PRESETS[el.presetSelect.value] ? el.presetSelect.value : 'none';
    el.customRow.hidden = state.presetId !== 'custom';
    if (state.presetId === 'custom' && !state.customLimit) {
      el.customLimit.focus();
    }
    render();
    scheduleSave();
  });

  el.customMetric.addEventListener('change', () => {
    state.customMetric = el.customMetric.value;
    render();
    scheduleSave();
  });

  el.customLimit.addEventListener('input', () => {
    state.customLimit = el.customLimit.value;
    render();
    scheduleSave();
  });

  document.querySelectorAll('input[name="lb"]').forEach((radio) => {
    radio.addEventListener('change', () => {
      if (!radio.checked) return;
      state.lineBreakBytes = radio.value === '1' ? 1 : 2;
      render();
      scheduleSave();
    });
  });

  el.copyAll.addEventListener('click', () => copyText(state.text, '전체 글을 복사했습니다.'));
  el.copyNoSpace.addEventListener('click', () => copyText(stripAllWhitespace(state.text), '공백을 모두 제거해 복사했습니다.'));
  el.copyClean.addEventListener('click', () => copyText(cleanWhitespace(state.text), '줄바꿈·공백을 정리해 복사했습니다.'));

  el.downloadTxt.addEventListener('click', () => {
    if (!state.text) {
      showToast('저장할 내용이 없습니다.', true);
      return;
    }
    const now = new Date();
    const stamp = now.getFullYear() + String(now.getMonth() + 1).padStart(2, '0') + String(now.getDate()).padStart(2, '0');
    const blob = new Blob([state.text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'text-' + stamp + '.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('TXT 파일로 저장했습니다.');
  });

  el.clearAll.addEventListener('click', () => {
    if (!state.text && !el.input.value) {
      el.input.focus();
      return;
    }
    if (!window.confirm('입력한 글을 모두 지울까요? 브라우저에 임시저장된 글도 함께 지워집니다.')) return;
    state.text = '';
    el.input.value = '';
    try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
    el.saveState.textContent = '자동 임시저장 켜짐';
    render();
    el.input.focus();
    showToast('입력한 글과 임시저장을 지웠습니다.');
  });

  el.resetSave.addEventListener('click', () => {
    const hasSaved = (() => {
      try { return Boolean(localStorage.getItem(STORAGE_KEY)); } catch (e) { return false; }
    })();
    if (!hasSaved) {
      showToast('지울 임시저장이 없습니다.');
      return;
    }
    if (!window.confirm('이 브라우저에 저장된 글을 지울까요? 입력창의 글은 그대로 둡니다.')) return;
    try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
    el.saveState.textContent = '임시저장을 지웠습니다';
    showToast('임시저장을 지웠습니다. 입력창의 글은 그대로입니다.');
  });

  document.addEventListener('keydown', (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault();
      copyText(state.text, '전체 글을 복사했습니다.');
    }
  });

  render();
}

/* Node 등 DOM 없는 환경에서 계산 함수를 시험할 수 있게 내보냅니다. */
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    graphemes,
    countGraphemes,
    countNoSpace,
    countWords,
    countLines,
    countBreaks,
    utf8Bytes,
    neisBytes,
    euckrBytes,
    splitByEuckr,
    stripAllWhitespace,
    cleanWhitespace,
    analyze,
    PRESETS
  };
}
