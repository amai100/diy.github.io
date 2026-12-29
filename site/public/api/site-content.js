/*
 * Static fallback for GitHub Pages: the bundled site falls back to its
 * built-in content when no admin overrides are present. When the full Node
 * server is running, it serves this same path dynamically from the database.
 */
window.__SITE_CONTENT__ = {};
