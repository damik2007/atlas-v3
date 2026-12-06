// MongoDB Atlas repository implementation for ATLAS
import crypto from 'node:crypto';
import { ObjectId } from 'mongodb';

export class MongoRepository {
  constructor(db) {
    this.db = db;
    this.users = db.collection('users');
    this.companies = db.collection('companies');
    this.notes = db.collection('notes');
    this.saved = db.collection('saved');
    this.feedback = db.collection('feedback');
  }

  async initIndexes() {
    await this.users.createIndex({ email: 1 }, { unique: true });
    await this.companies.createIndex({ userId: 1 });
    await this.notes.createIndex({ userId: 1, tenderId: 1 });
    await this.saved.createIndex({ userId: 1, tenderId: 1 }, { unique: true });
    await this.feedback.createIndex({ clientIdHash: 1 }, { unique: true });
  }

  // --- Users ---
  async findUserByEmail(email) {
    const doc = await this.users.findOne({ email: email.toLowerCase().trim() });
    return doc ? { ...doc, id: String(doc._id) } : null;
  }

  async findUserById(id) {
    try {
      const _id = typeof id === 'string' && ObjectId.isValid(id) ? new ObjectId(id) : id;
      const doc = await this.users.findOne({ _id });
      return doc ? { ...doc, id: String(doc._id) } : null;
    } catch {
      return null;
    }
  }

  async createUser({ email, name, passwordHash, role = 'Member' }) {
    const now = new Date();
    const doc = {
      email: email.toLowerCase().trim(),
      name: name.trim(),
      role,
      passwordHash,
      createdAt: now,
      lastLoginAt: now,
    };
    try {
      const res = await this.users.insertOne(doc);
      return { ...doc, _id: res.insertedId, id: String(res.insertedId) };
    } catch (err) {
      if (err.code === 11000) {
        const dupErr = new Error('User with this email already exists');
        dupErr.code = 'DUPLICATE_EMAIL';
        dupErr.status = 409;
        throw dupErr;
      }
      throw err;
    }
  }

  async updateUserLastLogin(id) {
    const _id = typeof id === 'string' && ObjectId.isValid(id) ? new ObjectId(id) : id;
    await this.users.updateOne({ _id }, { $set: { lastLoginAt: new Date() } });
  }

  // --- Companies ---
  async findCompanyById(id) {
    try {
      const _id = typeof id === 'string' && ObjectId.isValid(id) ? new ObjectId(id) : id;
      const doc = await this.companies.findOne({ _id });
      return doc ? { ...doc, id: String(doc._id) } : null;
    } catch {
      return null;
    }
  }

  async findCompaniesByUserId(userId) {
    const docs = await this.companies
      .find({ userId: String(userId) })
      .sort({ updatedAt: -1 })
      .toArray();
    return docs.map((d) => ({ ...d, id: String(d._id) }));
  }

  async createCompany(userId, profile) {
    const count = await this.companies.countDocuments({ userId: String(userId) });
    if (count >= 5) {
      const err = new Error('Company limit reached: maximum 5 companies per user.');
      err.code = 'LIMIT_REACHED';
      err.status = 422;
      throw err;
    }
    const now = new Date();
    const doc = {
      userId: String(userId),
      ...profile,
      createdAt: now,
      updatedAt: now,
    };
    const res = await this.companies.insertOne(doc);
    return { ...doc, _id: res.insertedId, id: String(res.insertedId) };
  }

  async updateCompany(id, userId, updates) {
    const _id = typeof id === 'string' && ObjectId.isValid(id) ? new ObjectId(id) : id;
    const existing = await this.companies.findOne({ _id });
    if (!existing) return null;
    if (existing.userId !== String(userId)) {
      const err = new Error('Forbidden: you do not own this company');
      err.status = 403;
      throw err;
    }
    const { _id: dropId, id: dropStrId, userId: dropUserId, ...cleanUpdates } = updates;
    const updatedAt = new Date();
    await this.companies.updateOne({ _id }, { $set: { ...cleanUpdates, updatedAt } });
    return this.findCompanyById(id);
  }

  async deleteCompany(id, userId) {
    const _id = typeof id === 'string' && ObjectId.isValid(id) ? new ObjectId(id) : id;
    const existing = await this.companies.findOne({ _id });
    if (!existing) return false;
    if (existing.userId !== String(userId)) {
      const err = new Error('Forbidden: you do not own this company');
      err.status = 403;
      throw err;
    }
    const res = await this.companies.deleteOne({ _id });
    return res.deletedCount > 0;
  }

  // --- Notes ---
  async findNoteById(id) {
    try {
      const _id = typeof id === 'string' && ObjectId.isValid(id) ? new ObjectId(id) : id;
      const doc = await this.notes.findOne({ _id });
      return doc ? { ...doc, id: String(doc._id) } : null;
    } catch {
      return null;
    }
  }

  async findNotesByUserId(userId, tenderId = null) {
    const query = { userId: String(userId) };
    if (tenderId) query.tenderId = String(tenderId);
    const docs = await this.notes.find(query).sort({ updatedAt: -1 }).toArray();
    return docs.map((d) => ({ ...d, id: String(d._id) }));
  }

  async countNotesByUserId(userId) {
    return this.notes.countDocuments({ userId: String(userId) });
  }

  async createNote({ userId, tenderId, text }) {
    const count = await this.countNotesByUserId(userId);
    if (count >= 200) {
      const err = new Error('Notes limit reached: maximum 200 notes per user.');
      err.code = 'LIMIT_REACHED';
      err.status = 422;
      throw err;
    }
    const now = new Date();
    const doc = {
      userId: String(userId),
      tenderId: String(tenderId),
      text: String(text).trim(),
      createdAt: now,
      updatedAt: now,
    };
    const res = await this.notes.insertOne(doc);
    return { ...doc, _id: res.insertedId, id: String(res.insertedId) };
  }

  async updateNote(id, userId, text) {
    const _id = typeof id === 'string' && ObjectId.isValid(id) ? new ObjectId(id) : id;
    const existing = await this.notes.findOne({ _id });
    if (!existing) return null;
    if (existing.userId !== String(userId)) {
      const err = new Error('Forbidden: you do not own this note');
      err.status = 403;
      throw err;
    }
    const updatedAt = new Date();
    await this.notes.updateOne({ _id }, { $set: { text: String(text).trim(), updatedAt } });
    return this.findNoteById(id);
  }

  async deleteNote(id, userId) {
    const _id = typeof id === 'string' && ObjectId.isValid(id) ? new ObjectId(id) : id;
    const existing = await this.notes.findOne({ _id });
    if (!existing) return false;
    if (existing.userId !== String(userId)) {
      const err = new Error('Forbidden: you do not own this note');
      err.status = 403;
      throw err;
    }
    const res = await this.notes.deleteOne({ _id });
    return res.deletedCount > 0;
  }

  // --- Saved Tenders ---
  async findSavedByUserId(userId) {
    const docs = await this.saved.find({ userId: String(userId) }).sort({ savedAt: -1 }).toArray();
    return docs.map((d) => ({ ...d, id: String(d._id) }));
  }

  async saveTender(userId, tenderId) {
    const now = new Date();
    const doc = {
      userId: String(userId),
      tenderId: String(tenderId),
      savedAt: now,
    };
    try {
      const res = await this.saved.insertOne(doc);
      return { ...doc, _id: res.insertedId, id: String(res.insertedId) };
    } catch (err) {
      if (err.code === 11000) {
        const dupErr = new Error('Tender already saved');
        dupErr.code = 'ALREADY_SAVED';
        dupErr.status = 409;
        throw dupErr;
      }
      throw err;
    }
  }

  async deleteSavedTender(userId, tenderId) {
    const res = await this.saved.deleteOne({ userId: String(userId), tenderId: String(tenderId) });
    return res.deletedCount > 0;
  }

  // --- Feedback ---
  async submitFeedback({ clientId, q1, q2, q3, q4, q5, comment = '', role = 'other' }) {
    const clientIdHash = crypto.createHash('sha256').update(clientId).digest('hex');
    const doc = {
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
    try {
      const res = await this.feedback.insertOne(doc);
      return { ...doc, _id: res.insertedId, id: String(res.insertedId) };
    } catch (err) {
      if (err.code === 11000) {
        const dupErr = new Error('Feedback already submitted from this client');
        dupErr.code = 'ALREADY_SUBMITTED';
        dupErr.status = 409;
        throw dupErr;
      }
      throw err;
    }
  }

  async getFeedbackSummary() {
    const items = await this.feedback.find({}).toArray();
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
    const items = await this.feedback.find({}).toArray();
    return items.map(({ _id, clientIdHash, q1, q2, q3, q4, q5, comment, role, createdAt }) => ({
      id: String(_id),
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
    await this.feedback.deleteMany({});
  }
}
