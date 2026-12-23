import { loadLocalEnv } from './config/env.js';
import { app } from './app.js';

loadLocalEnv();

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.trim().length < 16) {
  console.error('Erreur fatale : définissez JWT_SECRET (16+ caractères) dans votre environnement ou .env.');
  process.exit(1);
}

const PORT = Number(process.env.PORT ?? 3001);

app.listen(PORT, () => {
  console.log(`API Caisse Sociale (TP2 - Sprint 2) sur http://localhost:${PORT}`);
});
