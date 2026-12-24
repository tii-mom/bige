import sharp from 'sharp'
import { writeFileSync, existsSync, statSync } from 'node:fs'
import { codes, roles } from '../src/model.ts'
const K = '#151513',
  W = '#fffdf4',
  B = '#244aff',
  R = '#f45138',
  Y = '#ffcb30',
  G = '#91bb66',
  V = '#a797e5',
  P = '#f590af',
  T = '#57b9aa'
const path = (d, f = K, s = 6) =>
    `<path d="${d}" fill="${f}" stroke-width="${s}"/>`,
  l = (d, s = 6) => path(d, 'none', s),
  o = (x, y, a, b = a, f = K, s = 5) =>
    `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" stroke-width="${s}"/>`,
  g = (t, a) => `<g transform="${t}">${a}</g>`,
  at = (x, y, a, r = 0, s = 1) =>
    g(`translate(${x} ${y}) rotate(${r}) scale(${s})`, a),
  flip = (a) => g('translate(500) scale(-1 1)', a)
const eye = (x, y, w, h = w, dx = 0, dy = 0) =>
    o(x, y, w, h, W) + o(x + dx, y + dy, w * 0.44, h * 0.55, K, 0),
  pair = (x, y, w, h = w, d = 0) =>
    eye(x - w, y, w, h, d) + eye(x + w, y, w, h, d)
const star = (x, y, s, f = Y, r = 0) =>
  at(
    x,
    y,
    path('M0 -40 Q4 -5 34 0 Q5 3 0 41 Q-4 5 -34 0 Q-5 -5 0 -40Z', f, 4),
    r,
    s,
  )
const foot = (x, y, r = 0, s = 1) =>
  at(
    x,
    y,
    path('M-8 -25 Q27 -33 35 8 Q23 23 -60 16 C-77 -8 -44 -20 -8 -25'),
    r,
    s,
  )
const legs = (x = 190, y = 345, w = 120) =>
  l(`M${x} ${y}l-9 ${419 - y}m${w + 9} ${y - 419}l10 ${419 - y}`, 17) +
  foot(x - 9, 421) +
  flip(foot(490 - x - w, 421))
const mouth = (x, y, s = 1) =>
  at(
    x,
    y,
    path('M-44 -11 Q-6 2 44 -15 C34 40 -30 50 -44 -11Z') +
      path('M-22 19 Q-5 -3 21 19 Q1 36 -22 19', R, 2),
    0,
    s,
  )
const box = (x, y, w, h, c, r = 8) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`
const glove =
  path(
    'M-21 22C-50 7 -55 -32 -37 -30Q-30 -32 -21 -18C-33 -77 -3 -81 1 -22C23 -74 52 -57 24 -7C55 -20 54 14 20 25Q6 39 -21 22',
    W,
  ) + l('M-18 -9Q-1 -18 10 7', 4)
const shoe =
  path(
    'M-39 -17Q-61 -62 -81 -29C-104 -1 -90 23 -77 25Q0 38 46 25Q58 4 47 -26L35 -43Q11 -50 -7 -35L-10 -20Z',
    W,
  ) + l('M-87 10Q-15 25 49 11M-39 -17l8 11m7 -14 7 11M-9 -23q21 12 47 -14', 5)
let seed = 141
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
function fur(cx, cy, rx, ry, n, c) {
  let d = ''
  const pt = (i, r) => {
    let a = (i * 2 * Math.PI) / n
    return [cx + rx * r * Math.cos(a), cy + ry * r * Math.sin(a)]
      .map(Math.round)
      .join(' ')
  }
  for (let i = 0; i < n; i++)
    d +=
      (i ? 'L' : 'M') +
      pt(i, 0.92 + 0.06 * rand()) +
      'Q' +
      pt(i + 0.38, 1.11) +
      ' ' +
      pt(i + 0.74, 1.01 + 0.1 * rand())
  return path(d + 'Z', c, 5)
}
const hero =
  l('M182 312Q193 376 120 393M305 302Q325 393 410 363', 23) +
  at(116, 394, shoe, -42, 0.89) +
  at(412, 362, shoe, -67, 0.77) +
  l('M134 226Q113 292 62 263M362 235Q419 238 422 160', 17) +
  at(62, 263, glove, -74, 0.71) +
  at(425, 151, glove, 21, 0.86) +
  l('M210 119Q193 53 132 57M266 126Q278 42 339 32', 7) +
  o(126, 57, 16) +
  o(341, 32, 18) +
  fur(246, 224, 145, 133, 34, B) +
  at(
    218,
    183,
    at(-42, 0, eye(0, 0, 43, 60, -13, 3), 5) +
      at(43, 0, eye(0, 0, 44, 63, -13, 4), 6),
    -9,
  ) +
  path('M167 268Q219 280 283 244Q279 306 225 310Q190 312 167 268Z') +
  path('M202 301Q220 277 249 300Q229 315 202 301', R, 2) +
  l(
    'M139 239l-7 12m18 -10 -7 12m166 -39 -7 13m19 -14 -7 11M164 273q1 -6 7 -9m106 -22q6 -2 11 5',
    4,
  ) +
  star(68, 143, 0.95, Y, -12) +
  star(416, 291, 0.64, Y, 12) +
  star(101, 105, 0.38, K) +
  l(
    'M51 337l57 -18M87 344l36 -14M370 49l15 -22M380 62l27 -11M207 397l57 1m-31 12h14',
    5,
  )
const lens =
  o(0, 0, 68, 68, K) +
  o(0, 0, 54, 54, W) +
  o(-5, 5, 25, 35) +
  l('M-46 53l-65 76', 23)
const a = [
  legs() +
    path('M89 310Q69 122 207 78C339 40 394 185 365 355Q222 410 95 371Z', R) +
    eye(164, 168, 47, 54, -7, 5) +
    l('M124 238q17 17 40 0') +
    at(270, 175, lens, -6) +
    path(
      'M190 292Q221 254 391 267Q451 280 408 319H390L396 403Q290 385 217 405Z',
      Y,
    ) +
    l('M244 313l108 -5m-100 23h58m-57 20h84M390 319q-21 -21 3 -34') +
    o(203, 282, 29, 24) +
    o(399, 353, 23, 19) +
    star(383, 108, 0.8),
  legs(180, 329, 142) +
    path(
      'M94 314L109 230Q110 183 157 201L175 117H233V204L286 185L319 94L372 104L352 225Q421 248 392 351Q238 416 99 355Z',
      G,
    ) +
    at(175, 133, o(0, 0, 82, 68, G) + eye(-14, 0, 66, 62, 18, 0), -9) +
    at(350, 114, o(0, 0, 71, 60, G) + eye(-17, 0, 57, 54, 15, -5), 15) +
    l('M221 252l38 -9m-98 73 31 11m177 -46 -39 41', 13) +
    at(
      247,
      332,
      path('M-47 -30h49v16q30 -18 20 12q-6 8 -20 3v29h-49Z', W) +
        path('M77 -30h53v59H77V8q28 5 21 -12q-2 -10 -21 -5Z', Y),
      -5,
    ) +
    o(196, 337, 23) +
    o(374, 318, 21),
  l('M199 322L98 411M274 316L371 386L404 336', 21) +
    foot(104, 411, -20) +
    foot(407, 332, 83) +
    box(62, 170, 126, 143, R, 30) +
    path(
      'M103 314L210 97Q236 52 271 82L397 192Q436 245 338 304Q245 382 103 314Z',
      Y,
    ) +
    at(302, 176, pair(0, 0, 42, 49, 18), -16) +
    mouth(344, 242, 0.61) +
    l('M240 263L330 308L406 259M144 263L67 300', 16) +
    at(
      412,
      233,
      path('M-14 -52H15V-8L44 44Q48 55 30 56H-40Q-50 55 -44 42L-14 -8Z', W) +
        path('M-27 13H27L43 52H-44Z', T),
      15,
    ) +
    o(408, 268, 18) +
    o(431, 156, 10, 10, T) +
    o(422, 124, 6) +
    l('M49 113h86m-62 23h43'),
  hero,
  path(
    'M65 327Q37 124 234 82Q413 62 438 337L421 414Q370 472 328 389Q297 471 246 389Q193 468 145 389Q68 465 65 327Z',
    V,
  ) +
    o(249, 199, 145, 136, K) +
    at(
      245,
      188,
      o(0, 0, 81, 81, R) +
        o(0, 0, 143, 21, 'none', 9) +
        path('M-144 0Q-135 47 143 0Q16 72 -144 0', Y, 2),
      -21,
    ) +
    star(157, 150, 0.55, W) +
    star(299, 101, 0.5, W) +
    o(324, 250, 16, 16, B) +
    o(202, 355, 8) +
    o(280, 355, 8) +
    l('M227 359q10 11 25 0'),
  legs(167, 333, 160) +
    at(161, 152, box(-85, -85, 170, 170, B, 45) + eye(8, 5, 49, 52, 15), -14) +
    at(335, 154, o(0, 0, 89, 89, P) + eye(-12, -4, 47, 47, -10, 9), 15) +
    at(161, 307, path('M-90 56L-4 -97Q13 -113 34 -72L98 69Z', G), -9) +
    at(321, 306, box(-90, -88, 180, 168, Y, 32) + mouth(-7, -3), 12) +
    l('M83 209Q-4 269 112 323M404 208Q475 225 395 302', 15) +
    star(245, 59, 0.53),
  at(
    241,
    218,
    box(45, -63, 138, 158, R, 49) +
      path(
        'M-159 -5Q-146 -101 -37 -108Q-18 -165 39 -148L27 -107Q128 -86 111 24Q110 97 58 119Q11 134 -1 88Q-16 174 -71 143L-85 86Q-184 123 -159 -5Z',
        P,
      ) +
      l(
        'M-107 -9q14 -19 32 -3m29 -6q20 -19 32 0m-64 24q26 18 42 -2M66 14q-3 55 51 50',
        7,
      ) +
      path('M85 -42L155 -107L110 -10Z', Y),
    -19,
  ) +
    star(106, 111, 0.6) +
    star(403, 302, 0.87, W) +
    l('M162 402q-25 31 -88 24m58 -38 -51 12'),
  legs(195, 322, 115) +
    l('M197 153L151 77M291 152L349 68', 9) +
    o(145, 73, 30, 30, Y) +
    o(351, 69, 29, 29, R) +
    path(
      'M249 389Q-33 208 110 135Q185 84 247 166Q369 51 427 185Q466 272 249 389Z',
      P,
    ) +
    box(49, 177, 82, 138, K, 41) +
    box(375, 176, 82, 138, K, 41) +
    o(194, 218, 16, 36) +
    o(298, 218, 16, 36) +
    mouth(245, 281, 0.72) +
    l('M82 133q-41 14 -41 50m368 -54q45 17 49 58'),
  legs(163, 349, 168) +
    box(103, 143, 290, 245, Y, 45) +
    path('M94 167Q104 56 215 59V42H283V59Q388 67 397 166H424V199H72V167Z', R) +
    l('M215 59v70m68 -70v70M144 223l66 12m63 0 75 -12', 10) +
    pair(245, 263, 39, 31, 12) +
    l('M218 322h64M102 303Q53 298 62 358m322 -74 36 62', 16) +
    box(47, 358, 84, 81, B) +
    box(377, 348, 93, 91, G) +
    box(391, 272, 75, 75, W) +
    o(389, 327, 19),
  legs() +
    path('M145 93Q246 29 351 93L321 196L389 344Q253 403 110 348L177 193Z', T) +
    at(
      241,
      147,
      box(-122, -71, 244, 142, W, 40) + l('M-95 0h58m56 0h58', 13),
      5,
    ) +
    l('M212 247h71M166 241L60 303M332 232L427 177', 19) +
    box(107, 289, 285, 55, K) +
    box(215, 285, 68, 64, Y) +
    at(414, 133, box(-44, -44, 88, 88, R), 18) +
    box(41, 305, 74, 74, V) +
    box(41, 379, 74, 60, B),
  at(
    245,
    238,
    l(
      'M-57 76l-66 44 -59 -25M58 88l54 32 51 -26M-122 17l-68 -71M120 2l66 -75',
      22,
    ) +
      foot(-177, 98, 62, 0.77) +
      foot(168, 98, -64, 0.77) +
      at(-185, -65, glove, -33, 0.7) +
      at(184, -78, glove, 27, 0.7) +
      box(-146, -86, 292, 220, K, 79) +
      box(-146, -119, 292, 218, R, 89) +
      pair(0, -33, 47, 62, 9) +
      mouth(0, 41, 0.66),
    -19,
  ) + path('M354 65L442 41L424 122L400 101L355 142L329 112L375 79Z', Y),
  legs() +
    l(
      'M158 251Q9 226 85 123M167 275Q26 330 48 241M348 289Q482 354 451 233M338 223Q464 201 406 123',
      19,
    ) +
    o(244, 278, 135, 116, B) +
    pair(246, 253, 44, 53, 0) +
    mouth(248, 330, 0.8) +
    at(89, 113, glove, -13, 0.65) +
    at(399, 111, glove, 21, 0.7) +
    at(53, 227, glove, -21, 0.6) +
    at(446, 219, glove, 21, 0.61) +
    box(143, 111, 205, 62, Y) +
    path('M178 111L246 38L317 111Z', R),
  o(240, 380, 165, 48, K) +
    path('M66 342L116 143L244 56L364 121L421 341L315 399L123 384Z', G) +
    path('M116 143L270 182L364 121L244 56Z', Y) +
    l('M270 182L283 246M130 212l61 29m191 -42 -57 31', 10) +
    o(183, 264, 12) +
    o(337, 257, 12) +
    path('M177 334L220 283H292L334 334L253 413Z', W) +
    l('M177 334H334L284 333L253 413L218 334L253 283L284 333', 4) +
    o(167, 342, 44, 31) +
    o(346, 334, 44, 31) +
    star(382, 83, 0.9),
  path(
    'M57 323Q41 148 189 101Q305 62 342 181Q396 242 381 360Q279 449 110 405Z',
    R,
  ) +
    foot(138, 417) +
    foot(318, 418) +
    l('M124 224q22 -35 45 0m56 -1q21 -35 43 -2M179 250q17 22 35 -1') +
    o(116, 257, 26, 12, P, 0) +
    o(271, 257, 26, 12, P, 0) +
    o(414, 316, 41, 35, 'none', 16) +
    path('M289 271H420Q422 393 355 381Q285 381 289 271Z', W) +
    l('M332 245q19 -23 2 -48t7 -48m34 84q21 -21 0 -43', 5) +
    o(287, 340, 43, 31) +
    o(399, 358, 31, 24),
  legs(166, 353, 167) +
    path(
      'M123 259Q17 135 118 125Q195 121 166 38Q249 32 229 164Q215 201 123 259Z',
      V,
    ) +
    at(281, 117, star(0, 0, 2, Y), 16) +
    at(371, 121, box(-48, -48, 96, 96, T), 25) +
    path(
      'M65 172L149 236L193 187L266 244L352 176L384 209L448 142Q434 408 247 391Q76 401 65 172Z',
      B,
    ) +
    pair(241, 292, 41, 43, -8) +
    mouth(242, 353, 0.6) +
    star(78, 83, 0.56),
  legs() +
    path(
      'M248 391Q-4 359 116 134L155 219Q153 114 265 35Q243 132 319 158L379 84Q358 176 418 243Q448 380 248 391Z',
      R,
    ) +
    path(
      'M248 390Q115 364 198 252L229 280L286 178Q288 257 341 279Q389 370 248 390Z',
      Y,
    ) +
    at(
      242,
      286,
      l('M-76 -20l38 22 -37 19m156 -41 -38 22 37 19', 12) + mouth(2, 49, 0.89),
      -9,
    ) +
    star(83, 99, 0.8) +
    star(413, 162, 0.57) +
    l('M99 301l-50 -67m360 68 44 -59', 20),
  legs() +
    o(171, 245, 126, 137, B) +
    o(329, 245, 126, 137, R) +
    path('M250 139Q345 245 250 351Q155 245 250 139', V) +
    eye(160, 207, 43, 51, 12) +
    eye(350, 208, 43, 51, -12) +
    mouth(253, 278, 0.65),
  legs() +
    o(244, 264, 152, 133, V) +
    pair(244, 250, 49, 58, -9) +
    o(238, 336, 13, 16) +
    l('M215 75C224 12 343 63 278 97L248 111', 18) +
    o(248, 137, 9) +
    star(101, 123, 0.7),
]
const vectors = {}
for (const [i, code] of Object.keys(roles).entries()) {
  if (codes.includes(code)) continue
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 500" width="1500" height="1500" stroke="${K}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round">${a[i]}</svg>`
  vectors[code] = svg
  const name = 'public/characters/' + code
  if (
    existsSync(name + '.svg') &&
    existsSync(name + '.png') &&
    existsSync('public/icons/' + code + '.png') &&
    statSync(name + '.png').mtimeMs > statSync(import.meta.filename).mtimeMs
  )
    continue
  writeFileSync(name + '.svg', svg)
  const data = await sharp(Buffer.from(svg)).ensureAlpha().raw().toBuffer()
  for (let j = 0; j < data.length; j += 4) {
    if (!data[j + 3]) continue
    let grain = (rand() - 0.5) * 49
    if (rand() < 0.024) grain += rand() < 0.5 ? -70 : 85
    for (let k = j; k < j + 3; k++)
      data[k] = Math.min(255, Math.max(0, data[k] + grain))
  }
  const img = sharp(data, { raw: { width: 1500, height: 1500, channels: 4 } })
  await img
    .png({ palette: true, colours: 160, dither: 0 })
    .toFile(name + '.png')
  await img
    .resize(192)
    .png()
    .toFile('public/icons/' + code + '.png')
}

writeFileSync('src/vectors.json', JSON.stringify(vectors))

// All personality types use the same result URL asset, including after refresh.
const tiles = []
const fallbackTiles = []
// One medium-resolution sheet for all sixteen characters; a tiny embedded
// sheet is available without any extra network request when the main one fails.
const side = 480
const fallbackSide = 128
for (const [i,code] of codes.entries()) {
  const name = 'public/characters/' + code
  const source = 'artwork/gen2/' + code + '.png'
  const background = {r:0,g:0,b:0,alpha:0}
  const frame = await sharp(source).ensureAlpha().resize(1360,1360,{fit:'contain',background})
    .extend({top:70,bottom:70,left:70,right:70,background}).png().toBuffer()
  const art = sharp(frame)
  await art.clone().png({palette:true, colours:256, dither:0.25}).toFile(name+'.png')
  await art.clone().resize(192).png().toFile('public/icons/'+code+'.png')
  const fallback = await art.clone().resize(420).png({palette:true}).toBuffer()
  writeFileSync(name+'.svg', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 420"><image width="420" height="420" href="data:image/png;base64,' + fallback.toString('base64') + '"/></svg>')
  tiles.push({input:await art.clone().resize(side).png().toBuffer(),left:i%4*side,top:Math.floor(i/4)*side})
  fallbackTiles.push({input:await art.clone().resize(fallbackSide).png().toBuffer(),left:i%4*fallbackSide,top:Math.floor(i/4)*fallbackSide})
}
await sharp({create:{width:4*side,height:4*side,channels:4,background:'transparent'}})
  .composite(tiles).webp({quality:72,alphaQuality:70,effort:5}).toFile('src/gen2.webp')
await sharp({create:{width:4*fallbackSide,height:4*fallbackSide,channels:4,background:'transparent'}})
  .composite(fallbackTiles).webp({quality:58,alphaQuality:65,effort:5}).toFile('src/gen2-fallback.webp')
