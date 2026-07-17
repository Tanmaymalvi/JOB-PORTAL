import dotenv from "dotenv";

dotenv.config({ path: "./.env" });

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

async function run() {
  try {
    const url = `${supabaseUrl}/rest/v1/`;
    console.log("Fetching from:", url);
    const res = await fetch(url, {
      headers: {
        apikey: supabaseKey,
        Authorization: `Bearer ${supabaseKey}`
      }
    });

    console.log("Status:", res.status);
    const data = await res.json();
    console.log("Info keys:", Object.keys(data));
    console.log("Definitions/Paths:", Object.keys(data.paths || {}));
    if (data.definitions) {
      console.log("Definitions keys:", Object.keys(data.definitions));
    }
  } catch (err) {
    console.error("Error fetching OpenAPI spec:", err.message);
  }
}

run();
