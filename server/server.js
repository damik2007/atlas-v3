// HTTP server startup and demo seeding logic
import http from 'node:http';
import { app } from './app.js';
import { PORT, SEED_DEMO, PASSWORD_DAMIK, PASSWORD_RAGU, PASSWORD_ADITYA } from './config.js';
import { initDb, closeDb, getRepo } from './db.js';
import { hashPassword } from './services/password.js';

export async function seedDemoUsers() {
  const repo = getRepo();
  try {
    // Seed Karma Industries Evaluator Accounts (Damik Reddy, Ragu Vamshi, Aditya)
    const karmaProfile = {
      name: 'Karma Industries Ltd',
      country: 'IN',
      turnoverUSD: 8500000,
      yearsInBusiness: 9,
      netWorthUSD: 3200000,
      certifications: ['ISO 9001', 'ISO 27001', 'CMMI Level 3', 'ISO 14001'],
      similarProjects: [
        { valueUSD: 2400000, year: 2024, clientCountry: 'IN' },
        { valueUSD: 1800000, year: 2023, clientCountry: 'AE' },
      ],
      blacklisted: false,
    };

    const karmaAccounts = [
      { email: 'damik@karmaindustries.com', name: 'Damik Reddy', role: 'Executive Lead & MD', pass: PASSWORD_DAMIK },
      { email: 'ragu@karmaindustries.com', name: 'Ragu Vamshi', role: 'Procurement Manager', pass: PASSWORD_RAGU },
      { email: 'aditya@karmaindustries.com', name: 'Aditya', role: 'Senior Bid Analyst', pass: PASSWORD_ADITYA },
    ];

    for (const acc of karmaAccounts) {
      if (!acc.pass) continue;
      let u = await repo.findUserByEmail(acc.email);
      if (!u) {
        const passHash = await hashPassword(acc.pass);
        u = await repo.createUser({
          email: acc.email,
          name: acc.name,
          role: acc.role,
          passwordHash: passHash,
        });
        await repo.createCompany(u.id, karmaProfile);
        console.log(`[Seed] Created Karma Industries user: ${acc.email} (${acc.role})`);
      }
    }
  } catch (err) {
    console.warn('[Seed] Demo seeding notice:', err.message);
  }
}

export async function startServer(port = PORT) {
  await initDb();
  if (SEED_DEMO || process.env.NODE_ENV !== 'production') {
    await seedDemoUsers();
  }

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(port, resolve));

  console.log(`\n========================================`);
  console.log(`✓ ATLAS REST API live on http://localhost:${port}`);
  console.log(`  Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`  Health probe: http://localhost:${port}/api/health`);
  console.log(`========================================\n`);

  const shutdown = async (signal) => {
    console.log(`\n[Server] Received ${signal}, closing server...`);
    server.close(async () => {
      await closeDb();
      console.log('[Server] Database closed, exit clean.');
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));

  return server;
}
