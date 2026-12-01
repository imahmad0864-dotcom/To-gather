import { Router } from 'express';

/**
 * Versioned API router mounted at `/api/v1`.
 *
 * Intentionally empty in BE-001. Later tickets mount feature routers here via
 * each module's public `index.js` (e.g. `apiRouter.use('/auth', auth.router)`),
 * keeping routes thin and module boundaries intact.
 */
export const apiRouter = Router();

export default apiRouter;
