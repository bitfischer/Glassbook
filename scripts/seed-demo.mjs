/**
 * Glassbook
 * Copyright 2026 bitfischer.de
 *
 * @author  bitfischer.de
 * @version 1.0.0
 * @license MIT
 */

/**
 * Fills an EMPTY Glassbook instance with a fictional demo collection, through the same forms a
 * person would use. Photos are drawn here; serial numbers, prices and receipts are made up.
 *
 *   DATA_DIR=./data/demo ORIGIN=http://localhost:7012 PORT=7012 node build
 *   node scripts/seed-demo.mjs http://localhost:7012
 */

import sharp from 'sharp';

const base = (process.argv[2] ?? 'http://localhost:7012').replace(/\/$/, '');

async function post(path, fields, files = []) {
  const body = new FormData();
  for (const [key, value] of Object.entries(fields)) body.set(key, String(value));
  for (const { field, name, type, bytes } of files) {
    body.append(field, new File([bytes], name, { type }));
  }
  const response = await fetch(base + path, {
    method: 'POST',
    body,
    headers: { origin: base, accept: 'application/json', 'x-sveltekit-action': 'true' }
  });
  const result = await response.json();
  if (result.type === 'failure' || result.type === 'error') {
    throw new Error(`${path}: ${JSON.stringify(result)}`);
  }
  return result;
}

const escape = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;');

function knurl(cx, cy, r, count, length, color) {
  return Array.from({ length: count }, (_, i) => {
    const a = (i / count) * Math.PI * 2;
    const x = (radius) => (cx + Math.cos(a) * radius).toFixed(1);
    const y = (radius) => (cy + Math.sin(a) * radius).toFixed(1);
    return `<path d="M${x(r)} ${y(r)}L${x(r - length)} ${y(r - length)}" stroke="${color}" stroke-width="5"/>`;
  }).join('');
}

// Seen from the front: barrel, engraved ring, coated elements, iris.
function frontView({ engraving, coating, chrome, size }) {
  const R = 430 * size;
  const c = [800, 600];
  const ring = R * 0.8;
  const glass = R * 0.66;
  const circle = (r, fill, extra = '') =>
    `<circle cx="${c[0]}" cy="${c[1]}" r="${r}" fill="${fill}" ${extra}/>`;
  const hexagon = Array.from({ length: 6 }, (_, i) => {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    return `${c[0] + Math.cos(a) * glass * 0.3},${c[1] + Math.sin(a) * glass * 0.3}`;
  }).join(' ');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1200">
  <defs>
    <radialGradient id="bg" cx="50%" cy="42%" r="70%"><stop offset="0" stop-color="#3a3d44"/><stop offset="1" stop-color="#0b0c0f"/></radialGradient>
    <linearGradient id="barrel" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${chrome ? '#e8e8e4' : '#4a4d54'}"/><stop offset=".45" stop-color="${chrome ? '#8d8f93' : '#121316'}"/>
      <stop offset=".75" stop-color="${chrome ? '#d5d6d3' : '#2c2e33'}"/><stop offset="1" stop-color="${chrome ? '#66686c' : '#08090a'}"/></linearGradient>
    <radialGradient id="glass" cx="38%" cy="34%" r="75%"><stop offset="0" stop-color="${coating}" stop-opacity=".75"/><stop offset=".35" stop-color="#141a2a"/><stop offset=".75" stop-color="#05060a"/><stop offset="1" stop-color="${coating}" stop-opacity=".45"/></radialGradient>
    <path id="text" d="M ${c[0] - ring + 30} ${c[1]} a ${ring - 30} ${ring - 30} 0 1 1 ${2 * (ring - 30)} 0 a ${ring - 30} ${ring - 30} 0 1 1 ${-2 * (ring - 30)} 0"/>
  </defs>
  <rect width="1600" height="1200" fill="url(#bg)"/>
  <ellipse cx="800" cy="${600 + R + 45}" rx="${R * 0.9}" ry="34" fill="#000" opacity=".55"/>
  ${circle(R, 'url(#barrel)')}
  ${knurl(c[0], c[1], R - 4, 150, R * 0.07, chrome ? '#55585d' : '#000')}
  ${circle(R * 0.9, 'url(#barrel)', 'stroke="#000" stroke-width="3"')}
  ${circle(ring + 14, '#0c0d0f')}
  <text font-family="DejaVu Sans, sans-serif" font-size="${R * 0.074}" letter-spacing="3" fill="#e9e7e0"><textPath href="#text" startOffset="4%">${escape(engraving)}</textPath></text>
  ${circle(glass + 22, '#1b1d21')}
  ${circle(glass, 'url(#glass)', 'stroke="#000" stroke-width="6"')}
  ${circle(glass * 0.72, 'none', `stroke="${coating}" stroke-opacity=".35" stroke-width="3"`)}
  ${circle(glass * 0.5, 'none', 'stroke="#fff" stroke-opacity=".1" stroke-width="2"')}
  <polygon points="${hexagon}" fill="#020203" stroke="#2a2d33" stroke-width="3"/>
  <ellipse cx="${c[0] - glass * 0.34}" cy="${c[1] - glass * 0.42}" rx="${glass * 0.26}" ry="${glass * 0.11}" fill="#fff" opacity=".22" transform="rotate(-38 ${c[0] - glass * 0.34} ${c[1] - glass * 0.42})"/>
  <circle cx="${c[0] + glass * 0.3}" cy="${c[1] + glass * 0.36}" r="${glass * 0.05}" fill="${coating}" opacity=".8"/>
</svg>`;
}

// Seen from the side: focus ring, distance and aperture scales, mount.
function sideView({ engraving, chrome, size, focal }) {
  const h = 560 * size;
  const top = 600 - h / 2;
  const metal = chrome ? ['#f0efea', '#96989c', '#55575b'] : ['#5a5d65', '#1d1f23', '#08090a'];
  const block = (x, width, inset) =>
    `<rect x="${x}" y="${top + inset}" width="${width}" height="${h - inset * 2}" rx="14" fill="url(#m)" stroke="#000" stroke-width="3"/>`;
  const ribs = (x, width, inset) =>
    Array.from(
      { length: Math.floor(width / 17) },
      (_, i) =>
        `<rect x="${x + 6 + i * 17}" y="${top + inset + 4}" width="7" height="${h - inset * 2 - 8}" fill="#000" opacity=".5"/>`
    ).join('');
  const marks = (values, y, color) =>
    values
      .map(
        (v, i) =>
          `<text x="${640 + i * 92}" y="${y}" font-family="DejaVu Sans Mono, monospace" font-size="30" fill="${color}" text-anchor="middle">${v}</text>`
      )
      .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1200">
  <defs>
    <radialGradient id="bg" cx="50%" cy="42%" r="70%"><stop offset="0" stop-color="#3a3d44"/><stop offset="1" stop-color="#0b0c0f"/></radialGradient>
    <linearGradient id="m" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${metal[2]}"/><stop offset=".22" stop-color="${metal[0]}"/><stop offset=".55" stop-color="${metal[1]}"/><stop offset="1" stop-color="${metal[2]}"/></linearGradient>
  </defs>
  <rect width="1600" height="1200" fill="url(#bg)"/>
  <ellipse cx="800" cy="${top + h + 50}" rx="560" ry="30" fill="#000" opacity=".55"/>
  ${block(330, 150, 0)}${block(470, 400, 26)}${ribs(490, 360, 26)}${block(860, 260, 50)}${block(1110, 120, 22)}${ribs(1118, 104, 22)}${block(1220, 70, 95)}
  <rect x="600" y="${600 - 62}" width="520" height="124" fill="#0c0d0f" opacity=".94"/>
  ${marks(['0.5', '0.7', '1', '2', '5', '∞'], 600 - 16, '#e9e7e0')}
  ${marks(['16', '8', '4', '4', '8', '16'], 600 + 40, '#e98a6c')}
  <circle cx="872" cy="${600 + 82}" r="11" fill="#dc5839"/>
  <text x="810" y="${top + h - 96}" font-family="DejaVu Sans, sans-serif" font-size="34" fill="${chrome ? '#17181b' : '#e9e7e0'}" text-anchor="middle">${escape(engraving.split(' · ')[0])}</text>
  <text x="405" y="${600 + 14}" font-family="DejaVu Sans, sans-serif" font-size="44" fill="${chrome ? '#17181b' : '#e9e7e0'}" text-anchor="middle">${focal}</text>
</svg>`;
}

const jpeg = (svg) => sharp(Buffer.from(svg)).jpeg({ quality: 88 }).toBuffer();

// [manufacturer, mount, model, min, max, f, fmin, year, weight, len, dia, filter, el, gr,
//  status, condition, paid, value, bought, shelf, tags, coating, chrome, photos]
const lenses = [
  [
    'Zeiss',
    'M42',
    'Flektogon 20mm f/4',
    20,
    20,
    '4',
    '22',
    1968,
    320,
    68,
    75,
    77,
    10,
    9,
    'owned',
    'good',
    165,
    210,
    '2023-03-11',
    'Dry cabinet, shelf 1',
    'landscape, adapted',
    '#7a5cc7',
    0,
    2
  ],
  [
    'Fujifilm',
    'Fujifilm X',
    'XF 23mm f/2 R WR',
    23,
    23,
    '2',
    '16',
    2016,
    180,
    52,
    60,
    43,
    10,
    6,
    'owned',
    'excellent',
    299,
    280,
    '2022-09-02',
    'Camera bag',
    'everyday, weather sealed',
    '#3f9c7a',
    0,
    1
  ],
  [
    'Canon',
    'Canon FD',
    'FD 28mm f/2.8',
    28,
    28,
    '2.8',
    '22',
    1979,
    170,
    40,
    63,
    52,
    7,
    7,
    'owned',
    'good',
    45,
    70,
    '2021-05-20',
    'Dry cabinet, shelf 2',
    'street, adapted',
    '#b5763a',
    0,
    2
  ],
  [
    'Meike',
    'Fujifilm X',
    '35mm f/1.7',
    35,
    35,
    '1.7',
    '22',
    2016,
    176,
    42,
    60,
    49,
    6,
    5,
    'owned',
    'good',
    65,
    45,
    '2020-01-14',
    'Drawer',
    'everyday',
    '#4f7fc4',
    0,
    1
  ],
  [
    'Zenit',
    'M42',
    'Helios 44-2 58mm f/2',
    58,
    58,
    '2',
    '16',
    1974,
    230,
    49,
    57,
    49,
    6,
    4,
    'owned',
    'fair',
    35,
    80,
    '2019-08-30',
    'Dry cabinet, shelf 2',
    'portrait, swirl, adapted',
    '#c2a23c',
    1,
    2
  ],
  [
    'Canon',
    'Canon FD',
    'FD 50mm f/1.4 S.S.C.',
    50,
    50,
    '1.4',
    '16',
    1973,
    305,
    49,
    66,
    55,
    7,
    6,
    'owned',
    'excellent',
    90,
    140,
    '2021-05-20',
    'Dry cabinet, shelf 2',
    'low light, adapted',
    '#a44f9e',
    0,
    3
  ],
  [
    'Pentax',
    'M42',
    'Super-Takumar 55mm f/1.8',
    55,
    55,
    '1.8',
    '16',
    1966,
    215,
    38,
    57,
    49,
    6,
    5,
    'owned',
    'mint',
    55,
    95,
    '2024-02-03',
    'Dry cabinet, shelf 1',
    'portrait, adapted',
    '#c98a35',
    0,
    1
  ],
  [
    'Minolta',
    'Minolta MD',
    'MD Rokkor 85mm f/2',
    85,
    85,
    '2',
    '22',
    1981,
    285,
    53,
    64,
    49,
    6,
    5,
    'borrowed',
    'good',
    null,
    null,
    '',
    'Camera bag',
    'portrait',
    '#3f8fb0',
    0,
    1
  ],
  [
    'Tokina',
    'Canon FD',
    'AT-X 90mm f/2.5 Macro',
    90,
    90,
    '2.5',
    '32',
    1982,
    555,
    87,
    70,
    55,
    8,
    7,
    'owned',
    'good',
    110,
    160,
    '2022-11-19',
    'Macro box',
    'macro, adapted',
    '#5ca05c',
    0,
    2
  ],
  [
    'Fujifilm',
    'Fujifilm X',
    'XC 50-230mm f/4.5-6.7 OIS II',
    50,
    230,
    '4.5-6.7',
    '22',
    2015,
    375,
    111,
    70,
    58,
    13,
    10,
    'owned',
    'good',
    140,
    120,
    '2022-09-02',
    'Drawer',
    'travel, wildlife',
    '#4a6fc0',
    0,
    1
  ],
  [
    'Jupiter',
    'M39',
    'Jupiter-11 135mm f/4',
    135,
    135,
    '4',
    '22',
    1971,
    320,
    92,
    52,
    40,
    4,
    3,
    'owned',
    'excellent',
    30,
    55,
    '2023-07-08',
    'Dry cabinet, shelf 1',
    'adapted',
    '#b06070',
    1,
    1
  ],
  [
    'Sigma',
    'Fujifilm X',
    '18-50mm f/2.8 DC DN',
    18,
    50,
    '2.8',
    '22',
    2023,
    285,
    77,
    65,
    55,
    13,
    10,
    'owned',
    'mint',
    449,
    420,
    '2024-06-21',
    'Camera bag',
    'everyday',
    '#7080c0',
    0,
    1
  ],
  [
    'Vivitar',
    'Canon FD',
    'Series 1 70-210mm f/3.5',
    70,
    210,
    '3.5',
    '22',
    1976,
    865,
    140,
    76,
    67,
    15,
    10,
    'sold',
    'fair',
    40,
    null,
    '2020-10-10',
    '',
    'zoom, vintage',
    '#c07040',
    0,
    1
  ],
  [
    'Voigtländer',
    'Fujifilm X',
    'Nokton 35mm f/1.2',
    35,
    35,
    '1.2',
    '16',
    2021,
    196,
    40,
    61,
    46,
    8,
    6,
    'wishlist',
    'mint',
    null,
    null,
    '',
    '',
    'low light',
    '#9a5cc0',
    0,
    0
  ]
];

const journal = {
  'FD 50mm f/1.4 S.S.C.': [
    [
      'memory',
      '2024-10-12',
      'First frost on the allotments. Wide open at dawn, the backlight bloomed just enough to keep.'
    ],
    [
      'note',
      '',
      'Needs the FD to X adapter from the second drawer. Set it to the dot before mounting.'
    ]
  ],
  'Helios 44-2 58mm f/2': [
    [
      'memory',
      '2025-05-04',
      'Birch wood behind a portrait, about two metres away: this is the distance where the swirl shows.'
    ]
  ],
  'AT-X 90mm f/2.5 Macro': [
    [
      'memory',
      '2025-07-19',
      'Dew on a spider web before the sun cleared the hedge. f/8, braced on the fence post.'
    ],
    ['note', '', 'Aperture ring is a little stiff below f/22. Have it looked at next service.']
  ],
  'XF 23mm f/2 R WR': [
    [
      'memory',
      '2025-11-02',
      'A whole weekend in steady rain at the harbour and it never came off the camera.'
    ]
  ]
};

const existing = await (await fetch(`${base}/api/lenses`)).json();
if (existing.summary?.total) {
  throw new Error('This catalogue already holds lenses. The demo only fills an empty one.');
}

for (const [index, row] of lenses.entries()) {
  const [
    manufacturer,
    mount,
    model,
    min,
    max,
    apertureMin,
    apertureMax,
    releaseYear,
    weightGrams,
    lengthMm,
    diameterMm,
    filterThreadMm,
    elements,
    groups,
    ownership,
    condition,
    purchasePrice,
    estimatedValue,
    purchaseDate,
    storageLocation,
    tags,
    coating,
    chrome,
    photos
  ] = row;
  const focal = min === max ? `${min}mm` : `${min}-${max}`;
  const art = {
    engraving: `${model.toUpperCase()} · Ø${filterThreadMm}`,
    coating,
    chrome: Boolean(chrome),
    size: 0.82 + (diameterMm - 52) / 140,
    focal
  };
  const views = [
    frontView(art),
    sideView(art),
    frontView({ ...art, size: art.size * 1.18, coating: '#3f9c9a' })
  ];
  const files = [];
  for (let i = 0; i < photos; i++) {
    files.push({
      field: 'photo',
      name: `demo-${index}-${i}.jpg`,
      type: 'image/jpeg',
      bytes: await jpeg(views[i])
    });
  }
  const result = await post(
    '/lenses/new',
    {
      manufacturer,
      mount,
      model,
      focalType: min === max ? 'prime' : 'zoom',
      focalMinMm: min,
      focalMaxMm: max,
      apertureMin,
      apertureMax,
      releaseYear,
      weightGrams,
      lengthMm,
      diameterMm,
      filterThreadMm,
      elements,
      groups,
      ownership,
      condition,
      purchasePrice: purchasePrice ?? '',
      estimatedValue: estimatedValue ?? '',
      purchaseDate,
      storageLocation,
      tags,
      currency: 'EUR',
      serialNumber:
        ownership === 'wishlist' || index === 3 ? '' : `DEMO-${String(104200 + index * 731)}`
    },
    files
  );
  const path = result.location.split('?')[0];
  for (const [type, eventDate, body] of journal[model] ?? []) {
    await post(`${path}?/createEntry`, { type, eventDate, body });
  }
  if (model === 'FD 50mm f/1.4 S.S.C.') {
    await post(`${path}?/addDocument`, { kind: 'receipt' }, [
      {
        field: 'document',
        name: 'demo-receipt-flea-market.txt',
        type: 'text/plain',
        bytes:
          'DEMO DOCUMENT, NOT A REAL RECEIPT\nCanon FD 50mm f/1.4, bought at a flea market.\n90.00 EUR, 2021-05-20\n'
      }
    ]);
  }
  console.log(`added ${manufacturer} ${model}`);
}
