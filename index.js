import fetch from "node-fetch";
import { createClient } from "@supabase/supabase-js";

const CHANNEL_LOGIN = process.env.CHANNEL_LOGIN || "erdbeerpfoetchen";
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

function uniqLower(arr) {
  return [...new Set(arr.map(u => String(u).toLowerCase().trim()).filter(Boolean))];
}

async function getChatters(channelLogin) {
  const res = await fetch(`https://tmi.twitch.tv/group/user/${channelLogin}/chatters`);
  const json = await res.json();
  const c = json?.chatters || {};
  return uniqLower([
    ...(c.viewers || []),
    ...(c.vips || []),
    ...(c.moderators || [])
  ]);
}

async function run() {
  const users = await getChatters(CHANNEL_LOGIN);
  if (!users.length) {
    console.log("No chatters");
    process.exit(0);
  }

  await supabase.rpc("watchtime_add_batch", {
    p_channel_login: CHANNEL_LOGIN,
    p_user_logins: users,
    p_add_seconds: 60
  });

  console.log(`Added 60s for ${users.length} users`);
  process.exit(0);
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
