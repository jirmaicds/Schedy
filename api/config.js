// Vercel serverless function: exposes only public Supabase config to the static app.
// Set these env vars in Vercel → Project Settings → Environment Variables.
module.exports = function handler(req, res) {
  const url =
    process.env.SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    process.env.VITE_SUPABASE_URL ||
    process.env.PUBLIC_SUPABASE_URL ||
    '';

  const anonKey =
    process.env.SUPABASE_ANON_KEY ||
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY ||
    process.env.PUBLIC_SUPABASE_ANON_KEY ||
    '';

  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'public, max-age=300');
  // Allow the desktop app (http://127.0.0.1:8765) to read public config.
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.status(200).json({ url, anonKey });
};
