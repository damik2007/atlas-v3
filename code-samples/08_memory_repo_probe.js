// 08: Test Isolation Memory Repository Probe (server/repos/memoryRepo.js)
// Prevents test suites and audit walkers from mutating production database state
export class MemoryRepository {
  constructor() {
    this.users = new Map();
    this.companies = new Map();
    this.feedback = [];
  }

  async submitFeedback(doc) {
    const id = 'mem_' + Math.random().toString(36).slice(2, 9);
    this.feedback.push({ id, ...doc, createdAt: new Date() });
    return { id, ok: true };
  }

  async getFeedbackSummary() {
    return { n: this.feedback.length, averages: { q1: 5, q2: 5, q3: 5, q4: 5, q5: 5 }, overall: 5.0 };
  }
}
