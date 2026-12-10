export function renderStationRole(role, period, note) {
  const row = document.createElement('div');
  row.className = 'station-role-heading';

  const title = document.createElement('p');
  title.className = 'station-role-name';
  title.textContent = role;

  const dates = document.createElement('div');
  dates.className = 'station-role-period';
  dates.textContent = period;
  if (note) {
    const secondary = document.createElement('small');
    secondary.textContent = note;
    dates.append(secondary);
  }

  row.append(title, dates);
  return row;
}
