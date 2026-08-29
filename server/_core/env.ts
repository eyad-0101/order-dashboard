export const ENV = {
  cookieSecret: process.env.JWT_SECRET || "local-development-session-secret-change-me",
  databaseUrl: process.env.DATABASE_URL ?? "",
  localUsername: process.env.LOCAL_AUTH_USERNAME || "admin",
  localPassword: process.env.LOCAL_AUTH_PASSWORD || "admin123",
  localName: process.env.LOCAL_AUTH_NAME || "مدير النظام",
  localEmail: process.env.LOCAL_AUTH_EMAIL || "admin@localhost",
  localRole: process.env.LOCAL_AUTH_ROLE === "user" ? "user" as const : "admin" as const,
  localOpenId: `local:${(process.env.LOCAL_AUTH_USERNAME || "admin").toLocaleLowerCase()}`,
  isProduction: process.env.NODE_ENV === "production",
  forgeApiUrl: process.env.BUILT_IN_FORGE_API_URL ?? "",
  forgeApiKey: process.env.BUILT_IN_FORGE_API_KEY ?? "",
};
