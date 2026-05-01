export function log(message: string, scope = "app"): void {
  const time = new Date().toISOString();
  console.log(`[${time}] [${scope}] ${message}`);
}
