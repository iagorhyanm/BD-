import { execFileSync, execSync } from "node:child_process";
import fs from "node:fs";
import mysql from "mysql2/promise";

export default async function setup() {
  const url = "mysql://bandinha:bandinha@127.0.0.1:3306/bandinha_e2e";
  const c = await mysql.createConnection({ uri: url, multipleStatements: true });
  const [tabelas] = await c.query("SELECT table_name AS t FROM information_schema.tables WHERE table_schema = 'bandinha_e2e'");
  await c.query("SET FOREIGN_KEY_CHECKS=0");
  for (const { t } of tabelas as { t: string }[]) await c.query(`DROP TABLE \`${t}\``);
  await c.end();
  execFileSync("node", ["scripts/migrate.mjs"], { env: { ...process.env, DATABASE_URL: url }, stdio: "inherit" });
  fs.rmSync("./uploads-e2e", { recursive: true, force: true });
  const fx = "tests/e2e/fixtures";
  if (!fs.existsSync(`${fx}/video-45mb.mp4`))
    execSync(`ffmpeg -y -loglevel error -f lavfi -i testsrc2=size=1280x720:rate=30 -f lavfi -i sine=frequency=330 -t 40 -c:v libx264 -b:v 8800k -maxrate 9M -bufsize 9M -pix_fmt yuv420p -c:a aac -shortest ${fx}/video-45mb.mp4`);
  if (!fs.existsSync(`${fx}/video-grande.mp4`))
    execSync(`ffmpeg -y -loglevel error -f lavfi -i testsrc2=size=1280x720:rate=30 -t 50 -c:v libx264 -b:v 9500k -pix_fmt yuv420p ${fx}/video-grande.mp4`);
}
