export const simulateDelay = (min = 200, max = 500) => {
  const delay = Math.floor(Math.random() * (max - min + 1) + min);
  return new Promise(resolve => setTimeout(resolve, delay));
};

export const apiCall = async (fn, shouldFail = false) => {
  await simulateDelay();
  
  // Simulate random 2% error rate if not explicitly failing
  const willFail = shouldFail || Math.random() < 0.02;
  
  if (willFail) {
    throw new Error('Simulated API network error');
  }
  
  return fn();
};
