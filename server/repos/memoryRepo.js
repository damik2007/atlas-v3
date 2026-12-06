// In-memory repository implementing full async database operations for ATLAS
import crypto from 'node:crypto';

let nextId = 1;
const genId = (prefix) => `${prefix}_${Date.now()}_${++nextId}`;

class MemoryRepository {
  constructor() {
    this.users = new Map();
    this.companies = new Map();
    this.notes = new Map();
    this.saved = new Map();
    this.feedback = new Map();
  }

  // --- Users ---
  async findUserByEmail(email) {
    const target = email.toLowerCase().trim();
    for (const u of this.users.values()) {
      if (u.email.toLowerCase() === target) return { ...u };
    }
    return null;
  }

  async findUserById(id) {
    const u = this.users.get(String(id));
    return u ? { ...u } : null;
  }

  async createUser({ email, name, passwordHash, role = 'Member' }) {
    const existing = await this.findUserByEmail(email);
    if (existing) {
      const err = new Error('User with this email already exists');
      err.code = 'DUPLICATE_EMAIL';
      err.status = 409;
      throw err;
    }
    const id = genId('usr');
    const now = new Date();
    const user = {
      _id: id,
      id,
      email: email.toLowerCase().trim(),
      name: name.trim(),
      role,
      passwordHash,
      createdAt: now,
      lastLoginAt: now,
    };
    this.users.set(id, user);
    return { ...user };
  }

  async updateUserLastLogin(id) {
    const u = this.users.get(String(id));
    if (u) {
      u.lastLoginAt = new Date();
      this.users.set(String(id), u);
    }
  }

  // --- Companies ---
  async findCompanyById(id) {
    const c = this.companies.get(String(id));
    return c ? { ...c } : null;
  }

  async findCompaniesByUserId(userId) {
    const list = [];
    for (const c of this.companies.values()) {
      if (c.userId === String(userId)) list.push({ ...c });
    }
    return list.sort((a, b) => b.updatedAt - a.updatedAt);
  }

  async createCompany(userId, profile) {
    const userCompanies = await this.findCompaniesByUserId(userId);
    if (userCompanies.length >= 5) {
      const err = new Error('Company limit reached: maximum 5 companies per user.');
      err.code = 'LIMIT_REACHED';
      err.status = 422;
      throw err;
    }
    const id = genId('co');
    const now = new Date();
    const company = {
      _id: id,
      id,
      userId: String(userId),
      ...profile,
      createdAt: now,
      updatedAt: now,
    };
    this.companies.set(id, company);
    return { ...company };
  }

  async updateCompany(id, userId, updates) {
    const c = this.companies.get(String(id));
    if (!c) return null;
    if (c.userId !== String(userId)) {
      const err = new Error('Forbidden: you do not own this company');
      err.status = 403;
      throw err;
    }
    const updated = {
      ...c,
      ...updates,
      _id: c._id,
      id: c.id,
      userId: c.userId,
      updatedAt: new Date(),
    };
    this.companies.set(String(id), updated);
    return { ...updated };
  }

  async deleteCompany(id, userId) {
    const c = this.companies.get(String(id));
    if (!c) return false;
    if (c.userId !== String(userId)) {
      const err = new Error('Forbidden: you do not own this company');
      err.status = 403;
      throw err;
    }
    return this.companies.delete(String(id));
  }

  // --- Notes ---
  async findNoteById(id) {
    const n = this.notes.get(String(id));
    return n ? { ...n } : null;
  }

  async findNotesByUserId(userId, tenderId = null) {
    const list = [];
    for (const n of this.notes.values()) {
      if (n.userId === String(userId)) {
        if (!tenderId || n.tenderId === tenderId) {
          list.push({ ...n });
        }
      }
    }
    return list.sort((a, b) => b.updatedAt - a.updatedAt);
  }

  async countNotesByUserId(userId) {
    let count = 0;
    for (const n of this.notes.values()) {
      if (n.userId === String(userId)) count++;
    }
    return count;
  }

  async createNote({ userId, tenderId, text }) {
    const count = await this.countNotesByUserId(userId);
    if (count >= 200) {
      const err = new Error('Notes limit reached: maximum 200 notes per user.');
      err.code = 'LIMIT_REACHED';
      err.status = 422;
      throw err;
    }
    const id = genId('note');
    const now = new Date();
    const note = {
      _id: id,
      id,
      userId: String(userId),
      tenderId: String(tenderId),
      text: String(text).trim(),
      createdAt: now,
      updatedAt: now,
    };
    this.notes.set(id, note);
    return { ...note };
  }

  async updateNote(id, userId, text) {
    const n = this.notes.get(String(id));
    if (!n) return null;
    if (n.userId !== String(userId)) {
      const err = new Error('Forbidden: you do not own this note');
      err.status = 403;
      throw err;
    }
    n.text = String(text).trim();
    n.updatedAt = new Date();
    this.notes.set(String(id), n);
    return { ...n };
  }

  async deleteNote(id, userId) {
    const n = this.notes.get(String(id));
    if (!n) return false;
    if (n.userId !== String(userId)) {
      const err = new Error('Forbidden: you do not own this note');
      err.status = 403;
      throw err;
    }
    return this.notes.delete(String(id));
  }

  // --- Saved Tenders ---
  async findSavedByUserId(userId) {
    const list = [];
    for (const s of this.saved.values()) {
      if (s.userId === String(userId)) list.push({ ...s });
    }
    return list.sort((a, b) => b.savedAt - a.savedAt);
  }

  async saveTender(userId, tenderId) {
    const key = `${userId}:${tenderId}`;
    if (this.saved.has(key)) {
      const err = new Error('Tender already saved');
      err.code = 'ALREADY_SAVED';
      err.status = 409;
      throw err;
    }
    const now = new Date();
    const item = {
      _id: genId('saved'),
      userId: String(userId),
      tenderId: String(tenderId),
      savedAt: now,
    };
    this.saved.set(key, item);
    return { ...item };
  }

  async deleteSavedTender(userId, tenderId) {
    const key = `${userId}:${tenderId}`;
    return this.saved.delete(key);
  }

  // --- Feedback ---
  async submitFeedback({ clientId, q1, q2, q3, q4, q5, comment = '', role = 'other' }) {
    const clientIdHash = crypto.createHash('sha256').update(clientId).digest('hex');
    if (this.feedback.has(clientIdHash)) {
      const err = new Error('Feedback already submitted from this client');
      err.code = 'ALREADY_SUBMITTED';
      err.status = 409;
      throw err;
    }
    const id = genId('fb');
    const item = {
      _id: id,
      id,
      clientIdHash,
      q1: Number(q1),
      q2: Number(q2),
      q3: Number(q3),
      q4: Number(q4),
      q5: Number(q5),
      comment: String(comment || '').trim().slice(0, 500),
      role: role || 'other',
      createdAt: new Date(),
    };
    this.feedback.set(clientIdHash, item);
    return { ...item };
  }

  async getFeedbackSummary() {
    const items = Array.from(this.feedback.values());
    const n = items.length;
    if (n === 0) {
      return {
        n: 0,
        averages: { q1: 0, q2: 0, q3: 0, q4: 0, q5: 0 },
        overall: 0,
        distribution: {
          q1: [0, 0, 0, 0, 0],
          q2: [0, 0, 0, 0, 0],
          q3: [0, 0, 0, 0, 0],
          q4: [0, 0, 0, 0, 0],
          q5: [0, 0, 0, 0, 0],
        },
        updatedAt: new Date().toISOString(),
      };
    }

    const sums = { q1: 0, q2: 0, q3: 0, q4: 0, q5: 0 };
    const dist = {
      q1: [0, 0, 0, 0, 0],
      q2: [0, 0, 0, 0, 0],
      q3: [0, 0, 0, 0, 0],
      q4: [0, 0, 0, 0, 0],
      q5: [0, 0, 0, 0, 0],
    };

    for (const item of items) {
      for (let i = 1; i <= 5; i++) {
        const k = `q${i}`;
        const val = item[k];
        sums[k] += val;
        if (val >= 1 && val <= 5) {
          dist[k][val - 1]++;
        }
      }
    }

    const averages = {
      q1: Math.round((sums.q1 / n) * 10) / 10,
      q2: Math.round((sums.q2 / n) * 10) / 10,
      q3: Math.round((sums.q3 / n) * 10) / 10,
      q4: Math.round((sums.q4 / n) * 10) / 10,
      q5: Math.round((sums.q5 / n) * 10) / 10,
    };
    const overall = Math.round(((averages.q1 + averages.q2 + averages.q3 + averages.q4 + averages.q5) / 5) * 10) / 10;

    return {
      n,
      averages,
      overall,
      distribution: dist,
      updatedAt: new Date().toISOString(),
    };
  }

  async getFeedbackExport() {
    return Array.from(this.feedback.values()).map(({ _id, clientIdHash, q1, q2, q3, q4, q5, comment, role, createdAt }) => ({
      id: _id,
      clientIdHash,
      q1,
      q2,
      q3,
      q4,
      q5,
      comment,
      role,
      createdAt,
    }));
  }

  async resetFeedback() {
    this.feedback.clear();
  }

  async clearAll() {
    this.users.clear();
    this.companies.clear();
    this.notes.clear();
    this.saved.clear();
    this.feedback.clear();
  }
}

export const memoryRepo = new MemoryRepository();
export function createMemoryRepo() {
  return new MemoryRepository();
}
