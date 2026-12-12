export const BANK = [
  { topic: 'Room cleanliness', question: 'How would you describe the cleanliness of your room?', options: ['Spotless', 'Clean', 'A few areas missed', 'Not clean'] },
  { topic: 'Staff', question: 'How was your interaction with our staff?', options: ['Very helpful', 'Polite', 'Slow to respond', 'Unhelpful'] },
  { topic: 'Comfort', question: 'How comfortable was your room?', options: ['Very comfortable', 'Comfortable enough', 'Bed or bedding issues', 'Noise or temperature issues'] },
  { topic: 'AC & amenities', question: 'How did the AC and in-room facilities work for you?', options: ['Everything worked well', 'Minor issues', 'AC problem', 'Water, TV or power problem'] },
  { topic: 'Food & room service', question: 'How was the food and in-room dining?', options: ['Tasty and on time', 'Good', 'Delayed', 'Did not meet expectations'] },
  { topic: 'Check-in & check-out', question: 'How smooth were check-in and check-out?', options: ['Quick and easy', 'Fine', 'Took too long', 'Confusing or difficult'] },
  { topic: 'Value for money', question: 'How do you feel about the value for what you paid?', options: ['Great value', 'Fair', 'Slightly expensive', 'Poor value'] },
  { topic: 'Location & access', question: 'How was the location and ease of reaching the hotel?', options: ['Very convenient', 'Convenient', 'Hard to find', 'Parking or access issues'] },
];

const clean = (v, max) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '');

export function fallbackQuestions() {
  const arr = [...BANK];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr.slice(0, 5);
}

export function validateQuestions(raw) {
  const list = Array.isArray(raw) ? raw : raw?.questions;
  if (!Array.isArray(list) || list.length < 5) return null;
  const out = [];
  const topics = new Set();
  for (const q of list) {
    const topic = clean(q?.topic, 40);
    const question = clean(q?.question, 140);
    const options = Array.isArray(q?.options)
      ? [...new Set(q.options.map(o => clean(o, 50)).filter(Boolean))].slice(0, 5)
      : [];
    if (!topic || !question || options.length < 3 || topics.has(topic.toLowerCase())) continue;
    topics.add(topic.toLowerCase());
    out.push({ topic, question, options });
    if (out.length === 5) return out;
  }
  return null;
}