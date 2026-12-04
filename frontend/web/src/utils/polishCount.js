export function formatPolishCount(count, singular, few, plural) {
  const absoluteCount = Math.abs(count);
  const lastTwoDigits = absoluteCount % 100;
  const lastDigit = absoluteCount % 10;

  if (absoluteCount === 1) return `${count} ${singular}`;
  if (lastDigit >= 2 && lastDigit <= 4 && (lastTwoDigits < 12 || lastTwoDigits > 14)) {
    return `${count} ${few}`;
  }
  return `${count} ${plural}`;
}
