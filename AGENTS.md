# PROJECT UNKNOWN — Engineering Rules

- Use the PERN stack: React, Express, Node.js and PostgreSQL.
- Use Prisma for database access and migrations.
- Keep the backend a modular monolith.
- Validate all API input on the server.
- Never trust client-supplied scores, roles, participant IDs or unlock state.
- Hash passwords using Argon2id or bcrypt.
- Use secure HTTP-only cookies for authentication.
- Keep flags hashed with a server-only HMAC secret.
- Isolate intentionally vulnerable challenge services from the main platform.
- Never scan or target real campus infrastructure.
- Attribute every submission and hint request to an individual user.
- Rank participants individually using immutable individual reward records.
- Prefer simple, testable code over unnecessary abstractions.
