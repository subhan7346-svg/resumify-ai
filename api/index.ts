import type { Request, Response } from 'express';
import { createApiApp } from '../server/app.ts';

export default async function handler(req: Request, res: Response) {
  const app = await createApiApp();
  return app(req, res);
}
