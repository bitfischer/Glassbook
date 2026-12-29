/**
 * Glassbook
 * Copyright 2026 bitfischer.de
 *
 * @author  bitfischer.de
 * @version 1.0.0
 * @license MIT
 */

/** What the back of a lens looks like: `throat` is the opening or thread diameter in millimetres. */
export type MountFace = {
  kind: 'bayonet' | 'breech lock' | 'screw';
  throat: number;
  lugs: number;
  contacts: number;
};

const bayonet = (throat: number, contacts = 0, lugs = 3): MountFace => ({
  kind: 'bayonet',
  throat,
  lugs,
  contacts
});
const breech = (throat: number): MountFace => ({
  kind: 'breech lock',
  throat,
  lugs: 3,
  contacts: 0
});
const screw = (throat: number): MountFace => ({ kind: 'screw', throat, lugs: 0, contacts: 0 });

// Mounts are free text, so each is known by the ways people write it, without spaces and dashes.
const known: [RegExp, MountFace][] = [
  [/^(canon)?fdn?$/, breech(48)],
  [/^(canon)?efs?$/, bayonet(54, 8)],
  [/^(canon)?rfs?$/, bayonet(54, 12)],
  [/^(minolta)?(sr|mc|md|mcmd)$/, bayonet(45)],
  [/^((minolta|sony)(a|af)|a)$/, bayonet(50, 8)],
  [/^(sony)?(e|fe)$/, bayonet(46, 10)],
  [/^(m42|m42x1)$/, screw(42)],
  [/^(t2|t)$/, screw(42)],
  [/^(m39|l39|ltm|leica(m39|l39|ltm|screw|thread))$/, screw(39)],
  [/^(leica)?m$/, bayonet(44, 0, 4)],
  [/^(leica|panasonic|sigma)?l$/, bayonet(52, 10, 4)],
  [/^(leica)?r$/, bayonet(49)],
  [/^(fuji(film)?)?xf?$/, bayonet(44, 10)],
  [/^(fujica|porst)x$/, bayonet(49)],
  [/^(pentaconsix|pentacon6|p6)$/, breech(60)],
  [/^(nikon)?(f|ai|ais)$/, bayonet(44)],
  [/^(nikon)?z$/, bayonet(55, 11, 4)],
  [/^(pentax)?(k|ka|pk)$/, bayonet(44)],
  [/^(olympus)?om$/, bayonet(46)],
  [/^(mft|m43|micro(fourthirds|43))$/, bayonet(38, 11)],
  [/^(contaxyashica|yashicacontax|cy)$/, bayonet(48)],
  [/^(konica)?ar$/, bayonet(47)],
  [/^exakta$/, bayonet(46)],
  [/^hasselblad(v)?$/, bayonet(69)]
];

export function mountFace(name: string): MountFace | null {
  const key = name
    .toLowerCase()
    .replace(/mount/g, '')
    .replace(/[^a-z0-9]/g, '');
  return known.find(([pattern]) => pattern.test(key))?.[1] ?? null;
}
