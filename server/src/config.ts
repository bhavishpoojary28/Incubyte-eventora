export function readConfig(env: NodeJS.ProcessEnv) {
  return { port: Number(env.PORT), uri: env.MONGODB_URI, mode: env.NODE_ENV };
}
