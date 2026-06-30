require("dotenv").config();

const { Client } = require("pg");

async function main() {
  const adminEmail = process.env.SMTP_USER?.replace(/^["']|["']$/g, "").trim();
  if (!adminEmail) {
    throw new Error("SMTP_USER is required to migrate legacy reminders.");
  }

  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();

  try {
    const before = await client.query(`
      SELECT
        COUNT(*)::int AS total,
        COUNT(*) FILTER (
          WHERE email IS NULL OR BTRIM(email) = ''
        )::int AS missing_email
      FROM "Reminder"
    `);

    const updated = await client.query(
      `
        UPDATE "Reminder"
        SET email = $1
        WHERE email IS NULL OR BTRIM(email) = ''
      `,
      [adminEmail]
    );

    console.log(
      JSON.stringify({
        totalReminders: before.rows[0].total,
        legacyRemindersUpdated: updated.rowCount,
      })
    );
  } finally {
    await client.end();
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
