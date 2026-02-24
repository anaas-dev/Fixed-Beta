import { Hono } from "npm:hono";
import { createClient } from "jsr:@supabase/supabase-js@2.49.8";
import * as kv from "./kv_store_prod.ts";

const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";

// Helper to get user from request
async function getUser(c: any): Promise<{ userId: string | null, error?: string }> {
  let token = c.req.header('X-User-Token');
  
  // Fallback to Authorization header if X-User-Token is not present
  if (!token) {
      const authHeader = c.req.header('Authorization');
      if (authHeader) {
          token = authHeader.replace('Bearer ', '').trim();
          // Note: If the token is the Anon Key (which passes Gatekeeper), 
          // supabase.auth.getUser(anonKey) will fail to return a user, which is correct.
      }
  }

  if (!token) return { userId: null, error: "Missing user token" };
  
  // Use Service Role Key if available for backend verification, otherwise fallback to Anon Key
  const supabase = createClient(supabaseUrl, supabaseServiceKey || supabaseAnonKey);
  
  const { data: { user }, error } = await supabase.auth.getUser(token);
  if (error) {
    console.error("Auth error:", error.message);
    return { userId: null, error: error.message };
  }
  if (!user) return { userId: null, error: "User not found" };
  
  return { userId: user.id };
}

export function registerLearningAssetsRoutes(app: Hono) {
  const prefix = "/make-server-772bad1f";

  // GET Learning Assets
  app.get(`${prefix}/learning-assets`, async (c) => {
    const { userId, error } = await getUser(c);
    if (!userId) return c.json({ error: `Unauthorized: ${error || 'Unknown error'}` }, 401);

    try {
      const assets = await kv.get(`user:${userId}:learning_assets`) || [];
      return c.json({ assets });
    } catch (e) {
      console.error("Error fetching learning assets:", e);
      return c.json({ error: String(e) }, 500);
    }
  });

  // POST Create Learning Asset
  app.post(`${prefix}/learning-assets`, async (c) => {
    const { userId, error } = await getUser(c);
    if (!userId) return c.json({ error: `Unauthorized: ${error || 'Unknown error'}` }, 401);

    try {
      const newAsset = await c.req.json();
      if (!newAsset || !newAsset.id) {
        return c.json({ error: "Invalid asset data" }, 400);
      }

      const assets = await kv.get(`user:${userId}:learning_assets`) || [];
      assets.push(newAsset);
      await kv.set(`user:${userId}:learning_assets`, assets);

      return c.json({ asset: newAsset, success: true });
    } catch (e) {
      console.error("Error creating learning asset:", e);
      return c.json({ error: String(e) }, 500);
    }
  });

  // PUT Update Learning Asset
  app.put(`${prefix}/learning-assets/:id`, async (c) => {
    const { userId, error } = await getUser(c);
    if (!userId) return c.json({ error: `Unauthorized: ${error || 'Unknown error'}` }, 401);

    const assetId = c.req.param('id');
    if (!assetId) return c.json({ error: "Missing asset ID" }, 400);

    try {
      const updates = await c.req.json();
      const assets = await kv.get(`user:${userId}:learning_assets`) || [];
      
      const index = assets.findIndex((a: any) => a.id === assetId);
      if (index === -1) {
        return c.json({ error: "Asset not found" }, 404);
      }

      // Merge updates
      assets[index] = { ...assets[index], ...updates };
      await kv.set(`user:${userId}:learning_assets`, assets);

      return c.json({ asset: assets[index], success: true });
    } catch (e) {
      console.error("Error updating learning asset:", e);
      return c.json({ error: String(e) }, 500);
    }
  });
}
