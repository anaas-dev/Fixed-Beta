import { Hono } from "npm:hono";
import { createClient } from "jsr:@supabase/supabase-js@2";
import * as kv from "./kv_store_prod.ts";

const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";

// Helper to get user from request
async function getUser(c: any) {
  let token = c.req.header('X-User-Token');
  
  // Fallback to Authorization header if X-User-Token is not present
  if (!token) {
      const authHeader = c.req.header('Authorization');
      if (authHeader) {
          token = authHeader.replace('Bearer ', '').trim();
      }
  }

  if (!token) return null;
  
  // Use Service Role Key if available for backend verification, otherwise fallback to Anon Key
  const supabase = createClient(supabaseUrl, supabaseServiceKey || supabaseAnonKey);
  
  const { data: { user }, error } = await supabase.auth.getUser(token);
  if (error || !user) return null;
  
  return user.id;
}

export function registerUserRoutes(app: Hono) {
  const prefix = "/make-server-772bad1f";

  // Helper to register routes with and without prefix to handle different deployment environments
  const register = (method: 'get' | 'post', path: string, handler: any) => {
      app[method](`${prefix}${path}`, handler);
      // Also register without prefix in case Supabase strips it or for local testing
      app[method](path, handler);
  };

  // --- Generic User Data (Periods, Subjects, Courses, Tasks) ---
  const getUserDataHandler = async (c: any) => {
    const userId = await getUser(c);
    if (!userId) return c.json({ error: "Unauthorized" }, 401);

    try {
      const [periods, subjects, courses, tasks] = await Promise.all([
        kv.get(`user:${userId}:periods`) || [],
        kv.get(`user:${userId}:subjects`) || [],
        kv.get(`user:${userId}:courses`) || [],
        kv.get(`user:${userId}:tasks`) || []
      ]);

      return c.json({ periods, subjects, courses, matrixTasks: tasks });
    } catch (e) {
      console.error("Error fetching user data:", e);
      return c.json({ error: String(e) }, 500);
    }
  };

  register('get', '/user-data', getUserDataHandler);

  const postUserDataHandler = async (c: any) => {
    const userId = await getUser(c);
    if (!userId) return c.json({ error: "Unauthorized" }, 401);

    try {
      const data = await c.req.json();
      const promises = [];
      
      if (data.periods) promises.push(kv.set(`user:${userId}:periods`, data.periods));
      if (data.subjects) promises.push(kv.set(`user:${userId}:subjects`, data.subjects));
      if (data.courses) promises.push(kv.set(`user:${userId}:courses`, data.courses));
      if (data.matrixTasks) promises.push(kv.set(`user:${userId}:tasks`, data.matrixTasks));

      await Promise.all(promises);
      return c.json({ success: true });
    } catch (e) {
      console.error("Error saving user data:", e);
      return c.json({ error: String(e) }, 500);
    }
  };

  register('post', '/user-data', postUserDataHandler);

  // --- Flashcards ---
  const getFlashcardsHandler = async (c: any) => {
    const userId = await getUser(c);
    if (!userId) return c.json({ error: "Unauthorized" }, 401);

    const decks = await kv.get(`user:${userId}:flashcards`) || [];
    return c.json(decks);
  };
  register('get', '/flashcards', getFlashcardsHandler);

  const postFlashcardsHandler = async (c: any) => {
    const userId = await getUser(c);
    if (!userId) return c.json({ error: "Unauthorized" }, 401);

    const decks = await c.req.json();
    await kv.set(`user:${userId}:flashcards`, decks);
    return c.json({ success: true });
  };
  register('post', '/flashcards', postFlashcardsHandler);

  // --- Mistakes ---
  const getMistakesHandler = async (c: any) => {
    const userId = await getUser(c);
    if (!userId) return c.json({ error: "Unauthorized" }, 401);

    const mistakes = await kv.get(`user:${userId}:mistakes`) || [];
    return c.json(mistakes);
  };
  register('get', '/mistakes', getMistakesHandler);

  const postMistakesHandler = async (c: any) => {
    const userId = await getUser(c);
    if (!userId) return c.json({ error: "Unauthorized" }, 401);

    const mistakes = await c.req.json();
    await kv.set(`user:${userId}:mistakes`, mistakes);
    return c.json({ success: true });
  };
  register('post', '/mistakes', postMistakesHandler);

  // --- Time Stats ---
  const getTimeStatsHandler = async (c: any) => {
    const userId = await getUser(c);
    if (!userId) return c.json({ error: "Unauthorized" }, 401);

    const stats = await kv.get(`user:${userId}:time_stats`) || {};
    return c.json(stats);
  };
  register('get', '/time-stats', getTimeStatsHandler);

  const postTimeStatsHandler = async (c: any) => {
    const userId = await getUser(c);
    if (!userId) return c.json({ error: "Unauthorized" }, 401);

    const stats = await c.req.json();
    await kv.set(`user:${userId}:time_stats`, stats);
    return c.json({ success: true });
  };
  register('post', '/time-stats', postTimeStatsHandler);

  // --- Schedule ---
  const getScheduleHandler = async (c: any) => {
    const userId = await getUser(c);
    if (!userId) return c.json({ error: "Unauthorized" }, 401);

    const schedule = await kv.get(`user:${userId}:schedule`) || [];
    return c.json(schedule);
  };
  register('get', '/schedule', getScheduleHandler);

  const postScheduleHandler = async (c: any) => {
    const userId = await getUser(c);
    if (!userId) return c.json({ error: "Unauthorized" }, 401);

    const schedule = await c.req.json();
    await kv.set(`user:${userId}:schedule`, schedule);
    return c.json({ success: true });
  };
  register('post', '/schedule', postScheduleHandler);

  // --- Settings (Preferences) ---
  const getSettingsHandler = async (c: any) => {
      const userId = await getUser(c);
      if (!userId) return c.json({ error: "Unauthorized" }, 401);
      
      const settings = await kv.get(`user:${userId}:settings`) || {};
      return c.json(settings);
  };
  register('get', '/settings', getSettingsHandler);
  
  const postSettingsHandler = async (c: any) => {
      const userId = await getUser(c);
      if (!userId) return c.json({ error: "Unauthorized" }, 401);
      
      const settings = await c.req.json();
      await kv.set(`user:${userId}:settings`, settings);
      return c.json({ success: true });
  };
  register('post', '/settings', postSettingsHandler);

  // --- Practice Bank (Lectures Content) ---
  const getPracticeBankHandler = async (c: any) => {
      const userId = await getUser(c);
      if (!userId) return c.json({ error: "Unauthorized" }, 401);
      
      const bank = await kv.get(`user:${userId}:practice_bank`) || {};
      return c.json(bank);
  };
  register('get', '/practice-bank', getPracticeBankHandler);

  const postPracticeBankHandler = async (c: any) => {
      const userId = await getUser(c);
      if (!userId) return c.json({ error: "Unauthorized" }, 401);
      
      const patch = await c.req.json();
      const existing = await kv.get(`user:${userId}:practice_bank`) || {};
      const merged = { ...existing, ...patch };
      await kv.set(`user:${userId}:practice_bank`, merged);
      return c.json({ success: true });
  };
  register('post', '/practice-bank', postPracticeBankHandler);

  // --- Memory Engine State ---
  const getMemoryStateHandler = async (c: any) => {
      const userId = await getUser(c);
      if (!userId) return c.json({ error: "Unauthorized" }, 401);
      
      const items = await kv.get(`user:${userId}:memory_items`) || {};
      const config = await kv.get(`user:${userId}:memory_config`) || {};
      return c.json({ items, config });
  };
  register('get', '/memory-state', getMemoryStateHandler);

  const postMemoryStateHandler = async (c: any) => {
      const userId = await getUser(c);
      if (!userId) return c.json({ error: "Unauthorized" }, 401);
      
      const { items, config } = await c.req.json();
      const promises = [];
      if (items) promises.push(kv.set(`user:${userId}:memory_items`, items));
      if (config) promises.push(kv.set(`user:${userId}:memory_config`, config));
      
      await Promise.all(promises);
      return c.json({ success: true });
  };
  register('post', '/memory-state', postMemoryStateHandler);
}
