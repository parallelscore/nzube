import "https://deno.land/std@0.224.0/dotenv/load.ts";
import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";

const SUPABASE_URL = Deno.env.get("VITE_SUPABASE_URL")!;
const ANON_KEY = Deno.env.get("VITE_SUPABASE_PUBLISHABLE_KEY")!;
const SUBMIT_URL = `${SUPABASE_URL}/functions/v1/submit-change`;

// We use a pre-seeded agent. The test relies on the submit-change function
// using service role internally, so we just need a valid API key that matches
// an agent's api_key_hash in the DB.

// This test key will be hashed and set on a test agent via the SQL insert tool before running.
const TEST_API_KEY = "nzube_e2e_test_key_limited_403";

async function hashKey(key: string): Promise<string> {
  const encoder = new TextEncoder();
  const hashBuffer = await crypto.subtle.digest("SHA-256", encoder.encode(key));
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

// Print the hash so we can set it on the agent
const keyHash = await hashKey(TEST_API_KEY);
console.log("API key hash:", keyHash);

Deno.test("Agent blocked from unauthorized resource type with 403", async () => {
  // Submit change for ec2_instance — agent only authorized for s3_bucket
  const response = await fetch(SUBMIT_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${TEST_API_KEY}`,
      "Content-Type": "application/json",
      apikey: ANON_KEY,
    },
    body: JSON.stringify({
      title: "Terminate idle instances",
      resource_type: "ec2_instance",
      proposed_config: { instance_type: "t3.micro", action: "terminate" },
    }),
  });

  const body = await response.json();
  console.log("Unauthorized resource response:", response.status, JSON.stringify(body));

  assertEquals(response.status, 403);
  assertEquals(body.error, "unauthorized_resource");
});

Deno.test("Agent allowed for authorized resource type", async () => {
  const response = await fetch(SUBMIT_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${TEST_API_KEY}`,
      "Content-Type": "application/json",
      apikey: ANON_KEY,
    },
    body: JSON.stringify({
      title: "Create logging bucket",
      resource_type: "s3_bucket",
      proposed_config: { bucket_name: "test-logs", versioning: true },
    }),
  });

  const body = await response.json();
  console.log("Authorized resource response:", response.status, JSON.stringify(body));

  // Should pass authorization (not 403)
  assertEquals(response.status, 200);
});

// ── Environment authorization tests ──────────────────────────────────
// Agent "E2E Env Test Agent" is authorized ONLY for development env
// (8989920d-1c21-4e6e-83cf-025c3674f3ea)
const ENV_TEST_API_KEY = "nzube_e2e_test_key_env_403";
const PRODUCTION_ENV_ID = "6e97117f-cd19-42bd-8d08-96d5b5821e8c";
const DEVELOPMENT_ENV_ID = "8989920d-1c21-4e6e-83cf-025c3674f3ea";

Deno.test("Agent blocked from unauthorized environment with 403", async () => {
  const response = await fetch(SUBMIT_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${ENV_TEST_API_KEY}`,
      "Content-Type": "application/json",
      apikey: ANON_KEY,
    },
    body: JSON.stringify({
      title: "Deploy to production",
      resource_type: "s3_bucket",
      environment_id: PRODUCTION_ENV_ID,
      proposed_config: { bucket_name: "prod-data", versioning: true },
    }),
  });

  const body = await response.json();
  console.log("Unauthorized env response:", response.status, JSON.stringify(body));

  assertEquals(response.status, 403);
  assertEquals(body.error, "unauthorized_environment");
});

Deno.test("Agent allowed for authorized environment", async () => {
  const response = await fetch(SUBMIT_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${ENV_TEST_API_KEY}`,
      "Content-Type": "application/json",
      apikey: ANON_KEY,
    },
    body: JSON.stringify({
      title: "Deploy to dev",
      resource_type: "s3_bucket",
      environment_id: DEVELOPMENT_ENV_ID,
      proposed_config: { bucket_name: "dev-logs", versioning: false },
    }),
  });

  const body = await response.json();
  console.log("Authorized env response:", response.status, JSON.stringify(body));

  assertEquals(response.status, 200);
});
