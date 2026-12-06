// Entry point Forge loads for every function in manifest.yml (`handler: index.<name>`).
// Each UI module has its own resolver, so the work item panel cannot call the admin functions.
export { handler as adminHandler } from './resolvers/admin';
export { handler as panelHandler } from './resolvers/panel';
export { handler as runnerHandler } from './resolvers/runner';

// Milestone 4: re-test a finding when its work item moves to Done (see lib/retest.js).
export { onIssueUpdated, checkRetest } from './lib/retest';
