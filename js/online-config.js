'use strict';
// Online play (Hole of the Day leaderboard, Head to Head) runs on a Supabase project.
// Paste the project's URL and its public "anon" key here (Supabase: Project Settings → API).
// Both are safe to publish: the database only accepts the game's own functions (supabase/schema.sql).
// Left empty, the game plays offline: a computer field for the Hole of the Day and rated computer opponents.
const ONLINE_CONFIG = { url: '', key: '' };
