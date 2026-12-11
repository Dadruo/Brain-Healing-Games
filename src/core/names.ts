// Random nickname + password generators (crypto-strong randomness).

const ADJ = [
  'Rychlý', 'Bystrý', 'Tichý', 'Zlatý', 'Divoký', 'Chytrý', 'Hbitý', 'Noční', 'Ledový', 'Ohnivý',
  'Bleskový', 'Statečný', 'Mlžný', 'Hvězdný', 'Pozorný', 'Ostrý', 'Lesní', 'Měsíční', 'Šikovný', 'Neonový',
];
const NOUN = [
  'Sokol', 'Rys', 'Vlk', 'Orel', 'Bobr', 'Jezevec', 'Delfín', 'Lev', 'Tygr', 'Výr',
  'Gepard', 'Jestřáb', 'Medvěd', 'Krkavec', 'Panter', 'Lišák', 'Drak', 'Kocour', 'Netopýr', 'Mustang',
];

function randInt(max: number): number {
  const a = new Uint32Array(1);
  crypto.getRandomValues(a);
  return a[0] % max;
}

export function randomUsername(): string {
  return `${ADJ[randInt(ADJ.length)]}${NOUN[randInt(NOUN.length)]}${10 + randInt(90)}`;
}

const SETS = ['ABCDEFGHJKLMNPQRSTUVWXYZ', 'abcdefghijkmnopqrstuvwxyz', '23456789', '!@#$%&*?+-='];

/** 16 chars, at least one of each set, no look-alike characters (0/O, 1/l/I). */
export function randomPassword(length = 16): string {
  const all = SETS.join('');
  const chars = SETS.map((s) => s[randInt(s.length)]);
  while (chars.length < length) chars.push(all[randInt(all.length)]);
  for (let i = chars.length - 1; i > 0; i--) {
    const j = randInt(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}
