#!/usr/bin/env node
// Nonimo MCP: a local stdio server. No network listener, no dependencies.
import { arrancar } from '../src/servidor.mjs';
arrancar(process.stdin, process.stdout, { cwd: process.env.NONIMO_PROJECT_DIR || process.cwd(), env: process.env });
