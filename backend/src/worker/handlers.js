/**
 * Tiny handler registry shared by the worker process.
 *
 * Later tickets register their module job handlers here (usually from
 * `modules/<name>/*.jobs.js`). The registry intentionally knows nothing about
 * Agenda or business logic; it only maps a durable job type to a function.
 */

/** @type {Map<string, (payload: unknown, context?: object) => unknown>} */
const handlers = new Map();

export function registerHandler(type, handler) {
  if (typeof type !== 'string' || type.trim() === '') {
    throw new TypeError('registerHandler(type, handler): type must be a non-empty string');
  }
  if (typeof handler !== 'function') {
    throw new TypeError('registerHandler(type, handler): handler must be a function');
  }
  if (handlers.has(type)) {
    throw new Error(`A handler is already registered for job type "${type}"`);
  }
  handlers.set(type, handler);
  return handler;
}

export function getHandler(type) {
  return handlers.get(type);
}

export function listHandlers() {
  return [...handlers.keys()];
}

/** Test hook: reset the registry between test cases. */
export function clearHandlers() {
  handlers.clear();
}
