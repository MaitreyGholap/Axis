export const generateId = (prefix) => {
  return `${prefix}-${Math.floor(Math.random() * 10000).toString().padStart(4, '0')}`;
};

export const randomFromArray = (arr) => arr[Math.floor(Math.random() * arr.length)];

export const randomBetween = (min, max) => Math.floor(Math.random() * (max - min + 1) + min);

export const generateTimestamp = (daysAgo = 0, hoursAgo = 0) => {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  date.setHours(date.getHours() - hoursAgo);
  date.setMinutes(date.getMinutes() - randomBetween(0, 59));
  return date.toISOString();
};

export const generateVitals = () => ({
  bp: `${randomBetween(110, 140)}/${randomBetween(70, 90)}`,
  heartRate: randomBetween(60, 100),
  temp: (randomBetween(970, 995) / 10).toFixed(1),
  spO2: randomBetween(95, 100)
});
