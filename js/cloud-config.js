/* Online sign-in and shared trips (js/cloud.js) use a free Supabase project.
   Paste your project's two PUBLIC values below (Supabase > Project Settings > API Keys / Data API).
   Both are meant to be public: the database only lets signed-in travellers see their own trips
   (row-level security in supabase/setup.sql). NEVER paste the "secret" / "service_role" key here.
   Leave url empty to keep the app offline-only (plans stay on each device). */
window.TripCloudConfig = {
  url: '',            // e.g. 'https://abcdefghijkl.supabase.co'
  key: '',            // the publishable key ('sb_publishable_...') or the legacy 'anon' key

  // Logins are username + password. Supabase needs an e-mail behind each account, so the app makes
  // one up from the username (never used to send mail). Keep this the same once people have signed up.
  emailDomain: 'travellers.shanghai-trip.app',

  // Where invite links point (the published app).
  appUrl: 'https://archpop.github.io/shanghai-trip/'
};
