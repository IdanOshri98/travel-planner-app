import express from 'express';
import cors from 'cors';

import aiRoutes from "./routes/ai.routes.js";
import tripsRoutes from './routes/trips.routes.js';

import notFound from './middleware/notFound.js';
import errorHandler from './middleware/errorHandler.js';
import { requireAuth } from './middleware/auth.js';

const app = express();

const productionOrigin = 'https://travel-planner-app-taupe-beta.vercel.app';

app.use(cors({
  origin: process.env.NODE_ENV === 'production'
    ? productionOrigin
    : [productionOrigin, 'http://localhost:5173'],
}));

app.use(express.json());

app.get('/', (req, res) => {
  res.send('the server is working!');
});

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

// Who am I? Only for signed-in users: requireAuth runs first and answers 401
// without a valid token, so this handler always has req.user.
app.get('/me', requireAuth, (req, res) => {
  const { id, email, created_at } = req.user;
  res.json({ user: { id, email, created_at } });
});

app.use('/trips', tripsRoutes);
app.use('/ai', aiRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;