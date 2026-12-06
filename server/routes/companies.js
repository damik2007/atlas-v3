// Companies CRUD endpoints
import { Router } from 'express';
import { getRepo } from '../db.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { companySchema, companyPatchSchema } from '../middleware/schemas.js';

export const companiesRouter = Router();

companiesRouter.use(requireAuth);

companiesRouter.get('/', async (req, res, next) => {
  try {
    const repo = getRepo();
    const companies = await repo.findCompaniesByUserId(req.user.userId);
    res.json(companies);
  } catch (err) {
    next(err);
  }
});

companiesRouter.get('/:id', async (req, res, next) => {
  try {
    const repo = getRepo();
    const company = await repo.findCompanyById(req.params.id);
    if (!company) {
      return res.status(404).json({ error: 'Company not found' });
    }
    if (company.userId !== req.user.userId) {
      return res.status(403).json({ error: 'Forbidden: you do not have permission to view this company' });
    }
    res.json(company);
  } catch (err) {
    next(err);
  }
});

companiesRouter.post('/', validate(companySchema), async (req, res, next) => {
  try {
    const repo = getRepo();
    const company = await repo.createCompany(req.user.userId, req.body);
    res.status(201).json(company);
  } catch (err) {
    if (err.code === 'LIMIT_REACHED') {
      return res.status(422).json({ error: err.message, code: 'LIMIT_REACHED' });
    }
    next(err);
  }
});

companiesRouter.put('/:id', validate(companySchema), async (req, res, next) => {
  try {
    const repo = getRepo();
    const updated = await repo.updateCompany(req.params.id, req.user.userId, req.body);
    if (!updated) {
      return res.status(404).json({ error: 'Company not found' });
    }
    res.json(updated);
  } catch (err) {
    if (err.status === 403) {
      return res.status(403).json({ error: err.message });
    }
    next(err);
  }
});

companiesRouter.patch('/:id', validate(companyPatchSchema), async (req, res, next) => {
  try {
    const repo = getRepo();
    const updated = await repo.updateCompany(req.params.id, req.user.userId, req.body);
    if (!updated) {
      return res.status(404).json({ error: 'Company not found' });
    }
    res.json(updated);
  } catch (err) {
    if (err.status === 403) {
      return res.status(403).json({ error: err.message });
    }
    next(err);
  }
});

companiesRouter.delete('/:id', async (req, res, next) => {
  try {
    const repo = getRepo();
    const ok = await repo.deleteCompany(req.params.id, req.user.userId);
    if (!ok) {
      return res.status(404).json({ error: 'Company not found' });
    }
    res.status(204).end();
  } catch (err) {
    if (err.status === 403) {
      return res.status(403).json({ error: err.message });
    }
    next(err);
  }
});
