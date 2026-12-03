import { Router } from 'express';
import { accountsRouter } from '../modules/accounts/index.js';
import { authRouter, usersRouter } from '../modules/auth/index.js';

/**
 * Versioned API router mounted at `/api/v1`.
 *
 * Feature routers are mounted here via each module's public `index.js` (e.g.
 * `apiRouter.use('/auth', authRouter)`), keeping routes thin and module
 * boundaries intact.
 */
export const apiRouter = Router();

apiRouter.use('/auth', authRouter);
apiRouter.use('/users', usersRouter);
apiRouter.use('/accounts', accountsRouter);

export default apiRouter;
