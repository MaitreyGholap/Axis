// Vercel entry point: Vercel runs this file as a serverless function and passes every request to
// the Express app (server/vercel.json rewrites all paths here). Locally, src/server.js is used instead.
import { createApp } from '../src/app.js';

export default createApp();
