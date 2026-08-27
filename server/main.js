'use strict'

import { startServer } from './server.js';
import { getServerConfig } from './modules/server.js';
import { registerRoutes } from './router.js';

registerRoutes();

const { port, host } = await getServerConfig();

startServer(port, host);