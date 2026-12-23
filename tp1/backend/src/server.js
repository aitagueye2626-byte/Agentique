import { app } from './app.js';

const PORT = Number(process.env.PORT ?? 3001);

app.listen(PORT, () => {
  console.log(`API Caisse Sociale (TP1 - Sprint 1) sur http://localhost:${PORT}`);
});
