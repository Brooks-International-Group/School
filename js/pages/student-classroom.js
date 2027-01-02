import { DisconnectReason, Room, RoomEvent, Track } from "https://cdn.jsdelivr.net/npm/livekit-client@2.5.7/+esm";
import { supabase } from "../supabase.js";
import { t, applyLanguage } from "../language.js";
import { byId, requireRole, logout } from "../app.js";

const sessionId = new URLSearchParams(window.location.search).get("session");
const placeholder = document.querySelector(".classroom-stage-placeholder");
const camera = byId("remote-video");
const screenVideo = byId("screen-video");
let room = null;

function showError(key) {
  byId("error").textContent = t(key);
  byId("error").hidden = false;
}
const setStatus = (key) => { byId("connection-status").textContent = t(key); };

function showCamera(visible) {
  camera.hidden = !visible;
  placeholder.hidden = visible;
}

// Remet la page dans son état de départ.
function reset() {
  room = null;
  camera.srcObject = null;
  screenVideo.srcObject = null;
  showCamera(false);
  byId("screen-stage").hidden = true;
  byId("audio-container").replaceChildren();
  byId("sound-button").hidden = true;
  byId("join-button").disabled = false;
  byId("leave-button").disabled = true;
  setStatus("conn_offline");
}

function addTrack(track, publication) {
  if (track.kind === Track.Kind.Audio) {
    byId("audio-container").append(track.attach());
  } else if (publication.source === Track.Source.ScreenShare) {
    track.attach(screenVideo);
    byId("screen-stage").hidden = false;
  } else {
    track.attach(camera);
    showCamera(!publication.isMuted);
  }
}

function removeTrack(track, publication) {
  const elements = track.detach();
  if (track.kind === Track.Kind.Audio) elements.forEach((element) => element.remove());
  else if (publication.source === Track.Source.ScreenShare) byId("screen-stage").hidden = true;
  else showCamera(false);
}

// Le professeur coupe ou rallume sa caméra.
const onMute = (muted) => (publication) => {
  if (publication.source === Track.Source.Camera) showCamera(!muted);
};

async function join() {
  byId("error").hidden = true;
  byId("join-button").disabled = true;
  byId("loading").hidden = false;
  setStatus("conn_connecting");
  try {
    const { data, error } = await supabase.functions.invoke("livekit-token", { body: { sessionId } });
    if (error) {
      let code = "";
      try { code = (await error.context.json()).error; } catch {}
      const keys = { too_early: "err_too_early", closed: "err_closed", forbidden: "err_forbidden" };
      throw Object.assign(error, { key: keys[code] });
    }
    byId("session-title").textContent = data.title;

    // adaptiveStream et dynacast réduisent les données sur connexion faible.
    room = new Room({ adaptiveStream: true, dynacast: true });
    room
      .on(RoomEvent.TrackSubscribed, addTrack)
      .on(RoomEvent.TrackUnsubscribed, removeTrack)
      .on(RoomEvent.TrackMuted, onMute(true))
      .on(RoomEvent.TrackUnmuted, onMute(false))
      .on(RoomEvent.AudioPlaybackStatusChanged, () => { byId("sound-button").hidden = room.canPlaybackAudio; })
      .on(RoomEvent.Reconnecting, () => setStatus("conn_reconnecting"))
      .on(RoomEvent.Reconnected, () => setStatus("conn_connected"))
      .on(RoomEvent.Disconnected, (reason) => {
        reset();
        if (reason === DisconnectReason.PARTICIPANT_REMOVED) showError("err_forbidden");
      });

    await room.connect(data.url, data.token);
    setStatus("conn_connected");
    byId("leave-button").disabled = false;
    byId("sound-button").hidden = room.canPlaybackAudio;
  } catch (error) {
    console.error(error);
    await room?.disconnect();
    reset();
    showError(error.key ?? "err_generic");
  } finally {
    byId("loading").hidden = true;
  }
}

applyLanguage();
byId("join-button").addEventListener("click", join);
byId("leave-button").addEventListener("click", () => room?.disconnect());
byId("sound-button").addEventListener("click", async () => {
  await room?.startAudio();
  byId("sound-button").hidden = true;
});
byId("logout-btn").addEventListener("click", async () => {
  await room?.disconnect();
  await logout();
});

byId("join-button").disabled = true;
try {
  if (await requireRole(["student"])) {
    reset();
    if (!sessionId) {
      byId("join-button").disabled = true;
      showError("err_forbidden");
    }
  }
} catch (error) {
  console.error(error);
  showError("err_generic");
}
