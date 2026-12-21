// Offensive-name check, the same list the database enforces (pb_name_ok), so a bad
// name is caught before it is sent. Spelled-around forms count: digits for letters,
// and spaces, dots, dashes or underscores between letters.
const BLOCK = [
  'fuck', 'fuk', 'fck', 'shit', 'bitch', 'btch', 'cunt', 'dick', 'cock', 'pussy', 'penis', 'vagina', 'boob', 'tits', 'titty',
  'slut', 'whore', 'fag', 'nigger', 'nigga', 'nigg', 'chink', 'kike', 'gook', 'wetback', 'tranny', 'retard',
  'rapist', 'nazi', 'hitler', 'kkk', 'porn', 'jizz', 'dildo', 'horny', 'milf', 'bastard',
  'asshole', 'twat', 'wank', 'prick', 'bollock', 'molest', 'pedophile', 'paedo', 'incest', 'killyourself', 'suicide',
  'terrorist', 'heil', 'dyke', 'negro', 'beaner', 'raghead', 'towelhead', 'skank', 'douche', 'sexy',
];
const MAP = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's' };

/** null if the name is fine, otherwise why not. */
export function nameProblem(n) {
  n = String(n || '').trim();
  if (n.length < 3 || n.length > 16) return 'Names are 3 to 16 characters.';
  if (!/^[A-Za-z0-9 _.-]+$/.test(n)) return 'Use letters, numbers, spaces, dots, dashes or underscores.';
  const flat = n.toLowerCase().replace(/[ _.-]/g, '').replace(/[013457@$]/g, (c) => MAP[c]);
  if (BLOCK.some((w) => flat.includes(w))) return 'That name isn\'t allowed. Pick another.';
  return null;
}
