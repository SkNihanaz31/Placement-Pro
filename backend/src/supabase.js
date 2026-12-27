
import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";

dotenv.config();

const supabaseUrl = process.env.SUPABASE_URL?.trim();
const supabaseKey =
  process.env.SUPABASE_PUBLISHABLE_KEY?.trim();

if (!supabaseUrl || !supabaseKey) {
  throw new Error("Supabase URL or Key is missing");
}

const parsedUrl = new URL(supabaseUrl);

console.log("Supabase hostname:", parsedUrl.hostname);
console.log("Supabase URL path:", parsedUrl.pathname);

if (parsedUrl.pathname !== "/") {
  throw new Error(
    "Wrong Supabase URL. Remove /rest/v1/ from .env"
  );
}

// Normal Supabase connection
export const supabase = createClient(
  supabaseUrl,
  supabaseKey
);

// Verify logged-in student's token
export async function verifyStudent(token) {
  const { data, error } = await supabase.auth.getUser(token);

  if (error || !data.user) {
    throw new Error("Invalid or expired login session");
  }

  return data.user;
}

// Create a Supabase connection for the logged-in student
export function getAuthenticatedSupabase(token) {
  return createClient(supabaseUrl, supabaseKey, {
    global: {
      headers: {
        Authorization: `Bearer ${token}`
      }
    }
  });
}
