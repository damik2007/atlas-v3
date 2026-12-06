# ATLAS REST API Specification (v1.2.0)

Base URL: `https://atlas-tenders-api-k79b.azurewebsites.net` (Production)
Local Base URL: `http://localhost:3098` (Local Development)

All requests and responses use JSON (`application/json`) unless otherwise noted.
Endpoints requiring authentication accept a standard Bearer token header:
`Authorization: Bearer <jwt_token>`

---

## 1. Authentication Endpoints

### 1.1 Register User
- **Method**: `POST /api/auth/register`
- **Request Body**:
  ```json
  {
    "name": "Alex Mercer",
    "email": "alex@example.com",
    "password": "<STRONG_PASSWORD>"
  }
  ```
- **Password Rules**: Minimum 8 characters, at least 1 letter, at least 1 number.
- **Success Response (201 Created)**:
  ```json
  {
    "token": "eyJhbGciOi...",
    "user": {
      "id": "6af8a...",
      "name": "Alex Mercer",
      "email": "alex@example.com",
      "role": "user"
    }
  }
  ```
- **Error Responses**: `400 Bad Request` (validation error), `409 Conflict` (email already registered).

### 1.2 Login User
- **Method**: `POST /api/auth/login`
- **Request Body**:
  ```json
  {
    "email": "damik@karmaindustries.com",
    "password": "<CONFIDENTIAL_PASSWORD>"
  }
  ```
- **Success Response (200 OK)**: Returns JWT token and user profile object.
- **Error Responses**: `401 Unauthorized` with generic message `"Invalid email or password"` (timing-safe).

### 1.3 Get Current Profile
- **Method**: `GET /api/auth/me`
- **Headers**: `Authorization: Bearer <token>`
- **Success Response (200 OK)**:
  ```json
  {
    "user": {
      "id": "6af8a...",
      "name": "Demo User A",
      "email": "demo.a@atlas.demo",
      "role": "bidder"
    }
  }
  ```

---

## 2. Fast Bootstrap Endpoint

### 2.1 Get Initial App State
- **Method**: `GET /api/bootstrap`
- **Headers**: `Authorization: Bearer <token>`
- **Description**: Returns the authenticated user, their active company profile, and list of saved tender IDs in a single round-trip to eliminate waterfall requests.
- **Success Response (200 OK)**:
  ```json
  {
    "user": { "id": "...", "name": "...", "email": "...", "role": "..." },
    "company": { "id": "...", "name": "...", "turnover": 12000000 },
    "savedTenders": ["TND-IN-0001", "TND-DE-0002"]
  }
  ```

---

## 3. Companies CRUD

- **`GET /api/companies`**: List all companies owned by current user.
- **`POST /api/companies`**: Create a new company profile.
- **`GET /api/companies/:id`**: Get company details (enforces multi-tenant ownership).
- **`PATCH /api/companies/:id`**: Partially update company fields.
- **`PUT /api/companies/:id`**: Fully replace company profile.
- **`DELETE /api/companies/:id`**: Delete company profile (returns 204 No Content).

---

## 4. Private Tender Notes CRUD

- **`GET /api/notes?tenderId=TND-IN-0001`**: List user's private notes for a specific tender.
- **`POST /api/notes`**: Create a private note (`{ "tenderId": "...", "text": "..." }`).
- **`DELETE /api/notes/:id`**: Delete a private note (returns 204 No Content).

---

## 5. Saved Tenders (Bookmarks)

- **`GET /api/saved`**: List all tender IDs bookmarked by the authenticated user.
- **`POST /api/saved`**: Bookmark a tender (`{ "tenderId": "TND-IN-0001" }`).
- **`DELETE /api/saved/:tenderId`**: Remove a tender from bookmarks (returns 204 No Content).

---

## 6. Catalog & XML Views

- **`GET /api/countries`**: List all 42 supported countries with aggregated tender counts.
- **`GET /api/tenders?country=IN`**: Query tenders filtered by country, sector, or status.
- **`GET /api/tenders/:id`**: Full JSON record of a tender with clauses and evaluation rules.
- **`GET /api/tenders/:id.xml`**: OCDS/XML format export of the tender for external procurement pipelines.

---

## 7. Deterministic Scoring Engines (API Parity)

- **`POST /api/engines/match`**: Run the multi-criteria matching engine against a company profile and list of tenders.
- **`POST /api/engines/eligibility`**: Check whether a company satisfies all mandatory requirements for a specific tender.

---

## 8. In-App Feedback Survey

- **`POST /api/feedback`**: Submit user feedback with ratings and task checklist.
  - Features honeypot anti-spam (`website` field must remain empty).
  - Rate limited to 10 submissions per 15 minutes.
- **`GET /api/feedback/summary`**: Public aggregate count and average scores.
- **`GET /api/feedback/export`**: Full feedback data export. Requires header `x-export-key: <EXPORT_KEY>`.

---

## 9. System Health & Metadata

- **`GET /api/health`**: Returns status, database connectivity status (`connected`), and server uptime in seconds.
- **`GET /api/version`**: Returns API version (`1.2.0`), service name, active git branch, and runtime Node.js version.
