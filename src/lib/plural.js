// Числівникові форми. Три форми — українська й російська: 1 гравець, 2 гравці, 5 гравців, 21 гравець, 11 гравців.
// Дві форми — англійська, іспанська, болгарська: 1 player, 2 players (і 0 players).
export function plural(n, forms) {
  if (forms.length === 2) return Math.abs(n) === 1 ? forms[0] : forms[1];
  const [one, few, many] = forms;
  const a = Math.abs(n) % 100, b = a % 10;
  if (a >= 11 && a <= 14) return many;
  if (b === 1) return one;
  if (b >= 2 && b <= 4) return few;
  return many;
}
