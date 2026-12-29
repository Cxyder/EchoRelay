export function formatMinutes(total) {
  if (total < 1) return (total * 60) + ' s';
  const minutes = total % 60;
  const hours = Math.floor(total / 60);
  return [hours && hours + ' h', minutes && minutes + ' min'].filter(Boolean).join(' ');
}
