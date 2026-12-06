# Switch on sign-in and shared trips (about 5 minutes)

The map runs on GitHub Pages, which can only serve files. Accounts, shared trips and live
Co-Plan editing need a small database. This uses **Supabase** on its free plan.
Until it is set up, the app works exactly as before, with pins and plan kept on each device.

## 1. Make a Supabase project
1. Go to <https://supabase.com> and click **Start your project**. Signing in with GitHub is fine.
2. Click **New project**.
   - Name: `shanghai-trip`
   - Database password: click **Generate** and save it somewhere (the app does not need it).
   - Region: **Southeast Asia (Singapore)** or **Northeast Asia (Tokyo)**.
   - Plan: **Free**.
3. Wait a minute or two while the project starts.

## 2. Create the tables
1. In the left menu open **SQL Editor**, then **New query**.
2. Open `supabase/setup.sql` from this folder, copy all of it, paste it in, and click **Run**.
3. You should see *Success. No rows returned*. (It is safe to run it again later.)

## 3. Let people sign in with a username
1. Left menu: **Authentication**, then **Sign In / Providers** (on some dashboards: *Providers*, then *Email*).
2. Keep **Email** enabled and **Allow new users to sign up** on.
3. Turn **Confirm email** **off**, then **Save**.
   The app logs in with a username; behind it Supabase stores a made-up address
   (`username@travellers.shanghai-trip.app`) that never receives mail, so confirmation must be off.

## 4. Copy the two public values
1. Left menu: **Project Settings** (gear), then **API Keys**. Copy the **Publishable key** (`sb_publishable_…`).
   If you only see "Legacy API keys", copy the **anon public** key instead.
2. Copy the **Project URL** (`https://xxxx.supabase.co`). It is under **Project Settings > Data API**, or under the **Connect** button at the top.
3. Paste both into the thread, or put them in `js/cloud-config.js` yourself:
   ```js
   url: 'https://xxxx.supabase.co',
   key: 'sb_publishable_xxxxxxxx',
   ```

**Never** paste the *secret* key (`sb_secret_…`) or the *service_role* key anywhere in this app or the
GitHub repo. The publishable key is meant to be public: the database only lets each signed-in
traveller see the trips they are on (row-level security in `supabase/setup.sql`).

## Good to know
- Free projects **pause after about a week with no use**. If the Trip tab says it can't reach the
  server, open the Supabase dashboard and click **Restore project**. While you are planning and
  travelling it stays awake.
- There is no "forgot password" (there is no real e-mail). The trip owner can see members in the
  Supabase dashboard (**Authentication > Users**) and delete an account there so the person can sign up again.
- Plans are saved about a second after each change. If two people change the Co-Plan at the very
  same moment, the last save wins; everyone sees the result within a second.
