// Entry point Forge loads for every function in manifest.yml (`handler: index.<name>`).
// Each UI module has its own resolver, so the work item panel cannot call the admin functions.
export { handler as adminHandler } from './resolvers/admin';
export { handler as panelHandler } from './resolvers/panel';
export { handler as runnerHandler } from './resolvers/runner';
