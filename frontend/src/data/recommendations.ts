export const getRecommendations = (score: number) => {
  if (score <= 30) {
    return [
      { id: 'r1', title: 'Maintain Wellness', description: 'Continue healthy habits' },
    ];
  }
  if (score <= 60) {
    return [
      { id: 'r2', title: 'Speak with a Counselor', description: 'Consider professional help' },
    ];
  }
  // ... more recommendations based on score
};
