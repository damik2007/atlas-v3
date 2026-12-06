// Generates Postman v2.1.0 collection and environment files for ATLAS API
import fs from 'node:fs';
import path from 'node:path';

const collection = {
  info: {
    _postman_id: 'atlas-tenders-api-v1',
    name: 'ATLAS Tenders API Test Suite',
    description: 'Comprehensive automated test collection for ATLAS Tenders Full-Stack Express REST API',
    schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json',
  },
  item: [
    {
      name: '01 Auth',
      item: [
        {
          name: 'Register User',
          event: [
            {
              listen: 'test',
              script: {
                type: 'text/javascript',
                exec: [
                  'pm.test("Status code is 201", function () {',
                  '    pm.response.to.have.status(201);',
                  '});',
                  'var jsonData = pm.response.json();',
                  'pm.test("Token returned and stored", function () {',
                  '    pm.expect(jsonData.token).to.be.a("string");',
                  '    pm.environment.set("authToken", jsonData.token);',
                  '});',
                ],
              },
            },
          ],
          request: {
            method: 'POST',
            header: [{ key: 'Content-Type', value: 'application/json' }],
            body: {
              mode: 'raw',
              raw: JSON.stringify({
                email: 'newman.tester.{{$randomInt}}@atlas.demo',
                name: 'Newman Test Runner',
                password: 'Password123!',
              }),
            },
            url: { raw: '{{baseUrl}}/api/auth/register', host: ['{{baseUrl}}'], path: ['api', 'auth', 'register'] },
          },
        },
        {
          name: 'Login User A',
          event: [
            {
              listen: 'test',
              script: {
                type: 'text/javascript',
                exec: [
                  'pm.test("Status code is 200", function () {',
                  '    pm.response.to.have.status(200);',
                  '});',
                  'var jsonData = pm.response.json();',
                  'pm.test("Valid token received", function () {',
                  '    pm.expect(jsonData.token).to.be.a("string");',
                  '    pm.environment.set("authToken", jsonData.token);',
                  '});',
                ],
              },
            },
          ],
          request: {
            method: 'POST',
            header: [{ key: 'Content-Type', value: 'application/json' }],
            body: {
              mode: 'raw',
              raw: JSON.stringify({
                email: 'demo.a@atlas.demo',
                password: '{{demoPasswordA}}',
              }),
            },
            url: { raw: '{{baseUrl}}/api/auth/login', host: ['{{baseUrl}}'], path: ['api', 'auth', 'login'] },
          },
        },
        {
          name: 'Get Current Profile (Me)',
          event: [
            {
              listen: 'test',
              script: {
                type: 'text/javascript',
                exec: [
                  'pm.test("Status code is 200", function () {',
                  '    pm.response.to.have.status(200);',
                  '});',
                  'var jsonData = pm.response.json();',
                  'pm.test("Profile matches User A", function () {',
                  '    pm.expect(jsonData.user.email).to.eql("demo.a@atlas.demo");',
                  '});',
                ],
              },
            },
          ],
          request: {
            method: 'GET',
            header: [{ key: 'Authorization', value: 'Bearer {{authToken}}' }],
            url: { raw: '{{baseUrl}}/api/auth/me', host: ['{{baseUrl}}'], path: ['api', 'auth', 'me'] },
          },
        },
        {
          name: 'Reject Wrong Password',
          event: [
            {
              listen: 'test',
              script: {
                type: 'text/javascript',
                exec: [
                  'pm.test("Status code is 401", function () {',
                  '    pm.response.to.have.status(401);',
                  '});',
                ],
              },
            },
          ],
          request: {
            method: 'POST',
            header: [{ key: 'Content-Type', value: 'application/json' }],
            body: {
              mode: 'raw',
              raw: JSON.stringify({
                email: 'demo.a@atlas.demo',
                password: 'WrongPassword999!',
              }),
            },
            url: { raw: '{{baseUrl}}/api/auth/login', host: ['{{baseUrl}}'], path: ['api', 'auth', 'login'] },
          },
        },
      ],
    },
    {
      name: '02 Bootstrap',
      item: [
        {
          name: 'Fast Bootstrap',
          event: [
            {
              listen: 'test',
              script: {
                type: 'text/javascript',
                exec: [
                  'pm.test("Status code is 200", function () {',
                  '    pm.response.to.have.status(200);',
                  '});',
                  'var jsonData = pm.response.json();',
                  'pm.test("Bootstrap returns user and active company", function () {',
                  '    pm.expect(jsonData.user).to.be.an("object");',
                  '    pm.expect(jsonData.savedIds).to.be.an("array");',
                  '});',
                ],
              },
            },
          ],
          request: {
            method: 'GET',
            header: [{ key: 'Authorization', value: 'Bearer {{authToken}}' }],
            url: { raw: '{{baseUrl}}/api/bootstrap', host: ['{{baseUrl}}'], path: ['api', 'bootstrap'] },
          },
        },
      ],
    },
    {
      name: '03 Companies CRUD',
      item: [
        {
          name: 'List Companies',
          event: [
            {
              listen: 'test',
              script: {
                type: 'text/javascript',
                exec: [
                  'pm.test("Status code is 200", function () {',
                  '    pm.response.to.have.status(200);',
                  '});',
                ],
              },
            },
          ],
          request: {
            method: 'GET',
            header: [{ key: 'Authorization', value: 'Bearer {{authToken}}' }],
            url: { raw: '{{baseUrl}}/api/companies', host: ['{{baseUrl}}'], path: ['api', 'companies'] },
          },
        },
        {
          name: 'Create Company',
          event: [
            {
              listen: 'test',
              script: {
                type: 'text/javascript',
                exec: [
                  'pm.test("Status code is 201", function () {',
                  '    pm.response.to.have.status(201);',
                  '});',
                  'var jsonData = pm.response.json();',
                  'pm.environment.set("companyId", jsonData.id);',
                ],
              },
            },
          ],
          request: {
            method: 'POST',
            header: [
              { key: 'Authorization', value: 'Bearer {{authToken}}' },
              { key: 'Content-Type', value: 'application/json' },
            ],
            body: {
              mode: 'raw',
              raw: JSON.stringify({
                name: 'Newman Solutions Ltd',
                country: 'IN',
                yearsInBusiness: 5,
                netWorthUSD: 2000000,
                bidCapacityUSD: 8000000,
                employees: 45,
                sectors: ['tech', 'cloud'],
                categories: ['works'],
                certifications: ['iso_9001'],
              }),
            },
            url: { raw: '{{baseUrl}}/api/companies', host: ['{{baseUrl}}'], path: ['api', 'companies'] },
          },
        },
        {
          name: 'Get Company Details',
          event: [
            {
              listen: 'test',
              script: {
                type: 'text/javascript',
                exec: [
                  'pm.test("Status code is 200", function () {',
                  '    pm.response.to.have.status(200);',
                  '});',
                  'var jsonData = pm.response.json();',
                  'pm.test("Matches created company", function () {',
                  '    pm.expect(jsonData.name).to.eql("Newman Solutions Ltd");',
                  '});',
                ],
              },
            },
          ],
          request: {
            method: 'GET',
            header: [{ key: 'Authorization', value: 'Bearer {{authToken}}' }],
            url: { raw: '{{baseUrl}}/api/companies/{{companyId}}', host: ['{{baseUrl}}'], path: ['api', 'companies', '{{companyId}}'] },
          },
        },
        {
          name: 'Update Company (PATCH)',
          event: [
            {
              listen: 'test',
              script: {
                type: 'text/javascript',
                exec: [
                  'pm.test("Status code is 200", function () {',
                  '    pm.response.to.have.status(200);',
                  '});',
                  'var jsonData = pm.response.json();',
                  'pm.expect(jsonData.employees).to.eql(60);',
                ],
              },
            },
          ],
          request: {
            method: 'PATCH',
            header: [
              { key: 'Authorization', value: 'Bearer {{authToken}}' },
              { key: 'Content-Type', value: 'application/json' },
            ],
            body: {
              mode: 'raw',
              raw: JSON.stringify({ employees: 60 }),
            },
            url: { raw: '{{baseUrl}}/api/companies/{{companyId}}', host: ['{{baseUrl}}'], path: ['api', 'companies', '{{companyId}}'] },
          },
        },
        {
          name: 'Delete Company',
          event: [
            {
              listen: 'test',
              script: {
                type: 'text/javascript',
                exec: [
                  'pm.test("Status code is 204", function () {',
                  '    pm.response.to.have.status(204);',
                  '});',
                ],
              },
            },
          ],
          request: {
            method: 'DELETE',
            header: [{ key: 'Authorization', value: 'Bearer {{authToken}}' }],
            url: { raw: '{{baseUrl}}/api/companies/{{companyId}}', host: ['{{baseUrl}}'], path: ['api', 'companies', '{{companyId}}'] },
          },
        },
      ],
    },
    {
      name: '04 Notes CRUD',
      item: [
        {
          name: 'Create Private Note',
          event: [
            {
              listen: 'test',
              script: {
                type: 'text/javascript',
                exec: [
                  'pm.test("Status code is 201", function () {',
                  '    pm.response.to.have.status(201);',
                  '});',
                  'var jsonData = pm.response.json();',
                  'pm.environment.set("noteId", jsonData.id);',
                ],
              },
            },
          ],
          request: {
            method: 'POST',
            header: [
              { key: 'Authorization', value: 'Bearer {{authToken}}' },
              { key: 'Content-Type', value: 'application/json' },
            ],
            body: {
              mode: 'raw',
              raw: JSON.stringify({
                tenderId: 'TND-IN-0001',
                text: 'Reviewed eligibility rules with finance team. Bid capacity covers the threshold.',
              }),
            },
            url: { raw: '{{baseUrl}}/api/notes', host: ['{{baseUrl}}'], path: ['api', 'notes'] },
          },
        },
        {
          name: 'List Notes for Tender',
          event: [
            {
              listen: 'test',
              script: {
                type: 'text/javascript',
                exec: [
                  'pm.test("Status code is 200", function () {',
                  '    pm.response.to.have.status(200);',
                  '});',
                  'var jsonData = pm.response.json();',
                  'pm.expect(jsonData.length).to.be.greaterThan(0);',
                ],
              },
            },
          ],
          request: {
            method: 'GET',
            header: [{ key: 'Authorization', value: 'Bearer {{authToken}}' }],
            url: { raw: '{{baseUrl}}/api/notes?tenderId=TND-IN-0001', host: ['{{baseUrl}}'], path: ['api', 'notes'], query: [{ key: 'tenderId', value: 'TND-IN-0001' }] },
          },
        },
        {
          name: 'Delete Note',
          event: [
            {
              listen: 'test',
              script: {
                type: 'text/javascript',
                exec: [
                  'pm.test("Status code is 204", function () {',
                  '    pm.response.to.have.status(204);',
                  '});',
                ],
              },
            },
          ],
          request: {
            method: 'DELETE',
            header: [{ key: 'Authorization', value: 'Bearer {{authToken}}' }],
            url: { raw: '{{baseUrl}}/api/notes/{{noteId}}', host: ['{{baseUrl}}'], path: ['api', 'notes', '{{noteId}}'] },
          },
        },
      ],
    },
    {
      name: '05 Saved Tenders',
      item: [
        {
          name: 'Save Tender',
          event: [
            {
              listen: 'test',
              script: {
                type: 'text/javascript',
                exec: [
                  'pm.test("Status code is 201", function () {',
                  '    pm.response.to.have.status(201);',
                  '});',
                ],
              },
            },
          ],
          request: {
            method: 'POST',
            header: [
              { key: 'Authorization', value: 'Bearer {{authToken}}' },
              { key: 'Content-Type', value: 'application/json' },
            ],
            body: {
              mode: 'raw',
              raw: JSON.stringify({ tenderId: 'TND-IN-0001' }),
            },
            url: { raw: '{{baseUrl}}/api/saved', host: ['{{baseUrl}}'], path: ['api', 'saved'] },
          },
        },
        {
          name: 'List Saved Tenders',
          event: [
            {
              listen: 'test',
              script: {
                type: 'text/javascript',
                exec: [
                  'pm.test("Status code is 200", function () {',
                  '    pm.response.to.have.status(200);',
                  '});',
                  'var jsonData = pm.response.json();',
                  'pm.expect(jsonData.length).to.be.greaterThan(0);',
                ],
              },
            },
          ],
          request: {
            method: 'GET',
            header: [{ key: 'Authorization', value: 'Bearer {{authToken}}' }],
            url: { raw: '{{baseUrl}}/api/saved', host: ['{{baseUrl}}'], path: ['api', 'saved'] },
          },
        },
        {
          name: 'Unsave Tender',
          event: [
            {
              listen: 'test',
              script: {
                type: 'text/javascript',
                exec: [
                  'pm.test("Status code is 204", function () {',
                  '    pm.response.to.have.status(204);',
                  '});',
                ],
              },
            },
          ],
          request: {
            method: 'DELETE',
            header: [{ key: 'Authorization', value: 'Bearer {{authToken}}' }],
            url: { raw: '{{baseUrl}}/api/saved/TND-IN-0001', host: ['{{baseUrl}}'], path: ['api', 'saved', 'TND-IN-0001'] },
          },
        },
      ],
    },
    {
      name: '06 Catalog & XML',
      item: [
        {
          name: 'Get Countries',
          event: [
            {
              listen: 'test',
              script: {
                type: 'text/javascript',
                exec: [
                  'pm.test("Status code is 200", function () {',
                  '    pm.response.to.have.status(200);',
                  '});',
                  'var jsonData = pm.response.json();',
                  'pm.expect(jsonData.length).to.eql(42);',
                ],
              },
            },
          ],
          request: {
            method: 'GET',
            url: { raw: '{{baseUrl}}/api/countries', host: ['{{baseUrl}}'], path: ['api', 'countries'] },
          },
        },
        {
          name: 'Get Tenders Filtered',
          event: [
            {
              listen: 'test',
              script: {
                type: 'text/javascript',
                exec: [
                  'pm.test("Status code is 200", function () {',
                  '    pm.response.to.have.status(200);',
                  '});',
                ],
              },
            },
          ],
          request: {
            method: 'GET',
            url: { raw: '{{baseUrl}}/api/tenders?country=IN', host: ['{{baseUrl}}'], path: ['api', 'tenders'], query: [{ key: 'country', value: 'IN' }] },
          },
        },
        {
          name: 'Get Tender Detail',
          event: [
            {
              listen: 'test',
              script: {
                type: 'text/javascript',
                exec: [
                  'pm.test("Status code is 200", function () {',
                  '    pm.response.to.have.status(200);',
                  '});',
                ],
              },
            },
          ],
          request: {
            method: 'GET',
            url: { raw: '{{baseUrl}}/api/tenders/TND-IN-0001', host: ['{{baseUrl}}'], path: ['api', 'tenders', 'TND-IN-0001'] },
          },
        },
        {
          name: 'Get Tender XML View',
          event: [
            {
              listen: 'test',
              script: {
                type: 'text/javascript',
                exec: [
                  'pm.test("Status code is 200", function () {',
                  '    pm.response.to.have.status(200);',
                  '});',
                  'pm.test("Content-Type is XML", function () {',
                  '    pm.expect(pm.response.headers.get("Content-Type")).to.include("application/xml");',
                  '});',
                ],
              },
            },
          ],
          request: {
            method: 'GET',
            url: { raw: '{{baseUrl}}/api/tenders/TND-IN-0001.xml', host: ['{{baseUrl}}'], path: ['api', 'tenders', 'TND-IN-0001.xml'] },
          },
        },
      ],
    },
    {
      name: '07 Engines Parity',
      item: [
        {
          name: 'Match Tenders Engine',
          event: [
            {
              listen: 'test',
              script: {
                type: 'text/javascript',
                exec: [
                  'pm.test("Status code is 200", function () {',
                  '    pm.response.to.have.status(200);',
                  '});',
                  'var jsonData = pm.response.json();',
                  'pm.expect(jsonData.length).to.be.greaterThan(0);',
                ],
              },
            },
          ],
          request: {
            method: 'POST',
            header: [{ key: 'Content-Type', value: 'application/json' }],
            body: {
              mode: 'raw',
              raw: JSON.stringify({
                company: {
                  country: 'IN',
                  turnoverUSD: { '2023': 15000000 },
                  yearsInBusiness: 6,
                  sectors: ['tech', 'cloud'],
                },
              }),
            },
            url: { raw: '{{baseUrl}}/api/engines/match', host: ['{{baseUrl}}'], path: ['api', 'engines', 'match'] },
          },
        },
        {
          name: 'Check Eligibility Engine',
          event: [
            {
              listen: 'test',
              script: {
                type: 'text/javascript',
                exec: [
                  'pm.test("Status code is 200", function () {',
                  '    pm.response.to.have.status(200);',
                  '});',
                  'var jsonData = pm.response.json();',
                  'pm.expect(jsonData.verdict).to.be.a("string");',
                ],
              },
            },
          ],
          request: {
            method: 'POST',
            header: [{ key: 'Content-Type', value: 'application/json' }],
            body: {
              mode: 'raw',
              raw: JSON.stringify({
                tenderId: 'TND-IN-0001',
                company: {
                  country: 'IN',
                  turnoverUSD: { '2023': 15000000 },
                  yearsInBusiness: 6,
                  sectors: ['tech'],
                },
              }),
            },
            url: { raw: '{{baseUrl}}/api/engines/eligibility', host: ['{{baseUrl}}'], path: ['api', 'engines', 'eligibility'] },
          },
        },
      ],
    },
    {
      name: '08 Feedback Survey',
      item: [
        {
          name: 'Submit Feedback',
          event: [
            {
              listen: 'test',
              script: {
                type: 'text/javascript',
                exec: [
                  'pm.test("Status code is 201", function () {',
                  '    pm.response.to.have.status(201);',
                  '});',
                ],
              },
            },
          ],
          request: {
            method: 'POST',
            header: [{ key: 'Content-Type', value: 'application/json' }],
            body: {
              mode: 'raw',
              raw: JSON.stringify({
                clientId: 'newman-client-id-{{$randomInt}}',
                q1: 5,
                q2: 5,
                q3: 4,
                q4: 5,
                q5: 5,
                comment: 'Automated Newman survey test response.',
                role: 'student',
              }),
            },
            url: { raw: '{{baseUrl}}/api/feedback', host: ['{{baseUrl}}'], path: ['api', 'feedback'] },
          },
        },
        {
          name: 'Honeypot Spam Defense Check',
          event: [
            {
              listen: 'test',
              script: {
                type: 'text/javascript',
                exec: [
                  'pm.test("Status code is 400 for spam", function () {',
                  '    pm.response.to.have.status(400);',
                  '});',
                ],
              },
            },
          ],
          request: {
            method: 'POST',
            header: [{ key: 'Content-Type', value: 'application/json' }],
            body: {
              mode: 'raw',
              raw: JSON.stringify({
                clientId: 'newman-spam-{{$randomInt}}',
                q1: 5,
                q2: 5,
                q3: 5,
                q4: 5,
                q5: 5,
                website: 'http://spam-bot.xyz',
              }),
            },
            url: { raw: '{{baseUrl}}/api/feedback', host: ['{{baseUrl}}'], path: ['api', 'feedback'] },
          },
        },
        {
          name: 'Feedback Summary Aggregates',
          event: [
            {
              listen: 'test',
              script: {
                type: 'text/javascript',
                exec: [
                  'pm.test("Status code is 200", function () {',
                  '    pm.response.to.have.status(200);',
                  '});',
                  'var jsonData = pm.response.json();',
                  'pm.expect(jsonData.n).to.be.at.least(0);',
                ],
              },
            },
          ],
          request: {
            method: 'GET',
            url: { raw: '{{baseUrl}}/api/feedback/summary', host: ['{{baseUrl}}'], path: ['api', 'feedback', 'summary'] },
          },
        },
        {
          name: 'Feedback Export Auth Check',
          event: [
            {
              listen: 'test',
              script: {
                type: 'text/javascript',
                exec: [
                  'pm.test("Status code is 401 without export key", function () {',
                  '    pm.response.to.have.status(401);',
                  '});',
                ],
              },
            },
          ],
          request: {
            method: 'GET',
            url: { raw: '{{baseUrl}}/api/feedback/export', host: ['{{baseUrl}}'], path: ['api', 'feedback', 'export'] },
          },
        },
        {
          name: 'Feedback Export With Key',
          event: [
            {
              listen: 'test',
              script: {
                type: 'text/javascript',
                exec: [
                  'pm.test("Status code is 200 with valid export key", function () {',
                  '    pm.response.to.have.status(200);',
                  '});',
                  'var jsonData = pm.response.json();',
                  'pm.expect(jsonData).to.be.an("array");',
                ],
              },
            },
          ],
          request: {
            method: 'GET',
            header: [{ key: 'x-export-key', value: '{{exportKey}}' }],
            url: { raw: '{{baseUrl}}/api/feedback/export', host: ['{{baseUrl}}'], path: ['api', 'feedback', 'export'] },
          },
        },
      ],
    },
    {
      name: '09 Health & Metadata',
      item: [
        {
          name: 'Health Check',
          event: [
            {
              listen: 'test',
              script: {
                type: 'text/javascript',
                exec: [
                  'pm.test("Status code is 200", function () {',
                  '    pm.response.to.have.status(200);',
                  '});',
                  'var jsonData = pm.response.json();',
                  'pm.expect(jsonData.status).to.eql("ok");',
                ],
              },
            },
          ],
          request: {
            method: 'GET',
            url: { raw: '{{baseUrl}}/api/health', host: ['{{baseUrl}}'], path: ['api', 'health'] },
          },
        },
        {
          name: 'API Version',
          event: [
            {
              listen: 'test',
              script: {
                type: 'text/javascript',
                exec: [
                  'pm.test("Status code is 200", function () {',
                  '    pm.response.to.have.status(200);',
                  '});',
                  'var jsonData = pm.response.json();',
                  'pm.expect(jsonData.version).to.be.a("string");',
                ],
              },
            },
          ],
          request: {
            method: 'GET',
            url: { raw: '{{baseUrl}}/api/version', host: ['{{baseUrl}}'], path: ['api', 'version'] },
          },
        },
      ],
    },
  ],
};

const localEnv = {
  id: 'atlas-local-env',
  name: 'ATLAS Local Environment',
  values: [
    { key: 'baseUrl', value: 'http://localhost:3098', enabled: true },
    { key: 'authToken', value: '', enabled: true },
    { key: 'companyId', value: '', enabled: true },
    { key: 'noteId', value: '', enabled: true },
    { key: 'demoPasswordA', value: '', enabled: true },
    { key: 'exportKey', value: '', enabled: true },
  ],
};

const azureEnv = {
  id: 'atlas-azure-env',
  name: 'ATLAS Azure Live Environment',
  values: [
    { key: 'baseUrl', value: 'https://atlas-tenders-api-k79b.azurewebsites.net', enabled: true },
    { key: 'authToken', value: '', enabled: true },
    { key: 'companyId', value: '', enabled: true },
    { key: 'noteId', value: '', enabled: true },
    { key: 'demoPasswordA', value: '', enabled: true },
    { key: 'exportKey', value: '', enabled: true },
  ],
};

fs.writeFileSync(path.resolve('postman/ATLAS.postman_collection.json'), JSON.stringify(collection, null, 2));
fs.writeFileSync(path.resolve('postman/ATLAS.local.postman_environment.json'), JSON.stringify(localEnv, null, 2));
fs.writeFileSync(path.resolve('postman/ATLAS.azure.postman_environment.json'), JSON.stringify(azureEnv, null, 2));
console.log('Postman collection and environment files generated successfully!');
