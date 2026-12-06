# ATLAS Cloud Deployment & Provisioning Guide

## 1. Prerequisites & Account Architecture
All infrastructure components utilize free or student tiers:
- **Cloudflare Pages**: Free Tier (Edge hosting for single-page app).
- **Microsoft Azure**: Azure for Students ($100 credit pool; App Service Basic B1 Linux, centralindia).
- **MongoDB Atlas**: M0 Free Tier (Azure provider, INDIA_CENTRAL region).

---

## 2. MongoDB Atlas M0 Setup

1. **Create Project & Cluster**:
   ```bash
   atlas projects create atlas-tenders
   atlas clusters create atlas-cluster --provider AZURE --region INDIA_CENTRAL --tier M0
   ```
2. **Configure Database User**:
   ```bash
   atlas dbusers create readWriteAnyDatabase --username atlas_app_user --password <SECURE_PASSWORD>
   ```
3. **Configure IP Access List**:
   ```bash
   atlas accessLists create 0.0.0.0/0 --comment "Allow Azure App Service dynamic outbound IPs"
   ```
4. **Connection String**:
   `mongodb+srv://atlas_app_user:<SECURE_PASSWORD>@atlas-cluster.2hjs0r5.mongodb.net/atlas_production?retryWrites=true&w=majority&appName=atlas-cluster`

---

## 3. Azure App Service Setup (Linux B1)

1. **Create Resource Group & App Service Plan**:
   ```bash
   az group create --name atlas-rg --location centralindia
   az appservice plan create --name atlas-plan --resource-group atlas-rg --sku B1 --is-linux
   ```
2. **Create Web App**:
   ```bash
   az webapp create --name atlas-tenders-api-k79b --resource-group atlas-rg --plan atlas-plan --runtime "NODE:22-lts"
   ```
3. **Configure Settings & Always-On**:
   ```bash
   az webapp config set --resource-group atlas-rg --name atlas-tenders-api-k79b \
     --always-on true \
     --startup-file "node server/index.js" \
     --min-tls-version 1.2 \
     --generic-configurations '{"healthCheckPath": "/api/health"}'

   az webapp update --resource-group atlas-rg --name atlas-tenders-api-k79b \
     --https-only true \
     --client-affinity-enabled false
   ```
4. **Deploy Pre-Built Standalone Server Package**:
   To avoid Azure Oryx build timeouts on monorepo dependencies:
   ```bash
   # Isolate server dependencies into dist-deploy/
   node scripts/prepareDeployBundle.mjs
   cd dist-deploy && npm install --omit=dev && zip -r ../dist-server.zip .
   cd ..
   az webapp deploy --resource-group atlas-rg --name atlas-tenders-api-k79b --src-path dist-server.zip --type zip --restart true
   ```

---

## 4. Cloudflare Pages Deployment

1. **Build Static Production Distribution**:
   ```bash
   npm run build
   ```
2. **Deploy to Cloudflare Pages**:
   ```bash
   npx wrangler pages deploy dist --project-name atlas-tenders --branch main --commit-dirty=true
   ```
3. **Verify Headers & Content-Security-Policy**:
   Ensure `dist/_headers` permits `connect-src` to `https://atlas-tenders-api-k79b.azurewebsites.net`.
