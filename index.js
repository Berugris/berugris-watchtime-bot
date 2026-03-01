import fetch from "node-fetch";
import { createClient } from "@supabase/supabase-js";

const CHANNEL_LOGIN = process.env.CHANNEL_LOGIN || "erdbeerpfoetchen";
const POLL_MS = Number(process.env.POLL_MS || "60000");

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

function uniqLower(arr) {
  const set = new Set();
  for (const u of arr || []) {
    const v = String(u || "").toLowerCase().trim();
    if (v) set.add(v);
  }
  return [...set];
}

async function getChatters(channelLogin) {
  const url = `https://tmi.twitch.tv/group/user/${channelLogin}/chatters`;
  const res = await fetch(url);
  const json = await res.json();
  const c = json?.chatters || {};
  return uniqLower([
    ...(c.viewers || []),
    ...(c.vips || []),
    ...(c.moderators || [])
  ]);
}

async function tick() {
  const users = await getChatters(CHANNEL_LOGIN);

  if (!users.length) return;

  await supabase.rpc("watchtime_add_batch", {
    p_channel_login: CHANNEL_LOGIN,
    p_user_logins: users,
    p_add_seconds: Math.floor(POLL_MS / 1000)
  });

  console.log(`+${Math.floor(POLL_MS/1000)}s for ${users.length} users`);
}

setInterval(() => {
  tick().catch(console.error);
}, POLL_MS);

tick().catch(console.error);
