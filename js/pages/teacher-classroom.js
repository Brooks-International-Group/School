import { Room, RoomEvent, Track, VideoPresets } from "https://cdn.jsdelivr.net/npm/livekit-client@2.5.7/+esm";
import { supabase } from "../supabase.js";
import { t, applyLanguage } from "../language.js";
import { byId, requireRole, logout } from "../app.js";

const sessionId = new URLSearchParams(window.location.search).get("session");
const video = byId("local-video");
const placeholder = document.querySelector(".classroom-stage-placeholder");
let room = null;

function showError(key) {
  byId("error").textContent = t(key);
  byId("error").hidden = false;
}
const setStatus = (key) => { byId("connection-status").textContent = t(key); };

// Met à jour la page selon l'état réel de la salle.
function sync() {
  const connected = room?.state === "connected";
  const me = room?.localParticipant;

  byId("join-button").disabled = Boolean(room);
  for (const id of ["mic-button", "camera-button", "screen-button", "leave-button"]) {
    byId(id).disabled = !connected;
  }

  const label = (id, key, on) => {
    byId(id).querySelector("span").textContent = t(key);
    byId(id).setAttribute("aria-pressed", String(Boolean(on)));
  };
  label("mic-button", me?.isMicrophoneEnabled ? "mic_off" : "mic_on", me?.isMicrophoneEnabled);
  label("camera-button", me?.isCameraEnabled ? "camera_off" : "camera_on", me?.isCameraEnabled);
  label("screen-button", me?.isScreenShareEnabled ? "screen_stop" : "screen_start", me?.isScreenShareEnabled);

  // Aperçu de la caméra
  const camera = connected ? me.getTrackPublication(Track.Source.Camera) : null;
  const cameraOn = Boolean(me?.isCameraEnabled && camera?.track);
  if (cameraOn) camera.track.attach(video);
  else video.srcObject = null;
  video.hidden = !cameraOn;
  placeholder.hidden = cameraOn;

  // Aperçu du partage d'écran
  const preview = byId("screen-preview");
  preview.querySelector("video")?.remove();
  const screen = connected ? me.getTrackPublication(Track.Source.ScreenShare) : null;
  if (screen?.track) {
    const element = screen.track.attach();
    element.muted = true;
    element.style.width = "100%";
    preview.append(element);
  }
  preview.hidden = !screen?.track;

  byId("viewer-count").textContent = `${connected ? room.remoteParticipants.size : 0} ${t("participants")}`;
}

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
    if (!data.isTeacher) throw Object.assign(new Error("not teacher"), { key: "err_forbidden" });
    byId("session-title").textContent = data.title;

    // Qualité modeste pour les connexions faibles.
    room = new Room({
      adaptiveStream: true, dynacast: true,
      videoCaptureDefaults: { resolution: VideoPresets.h360.resolution },
    });
    room
      .on(RoomEvent.ParticipantConnected, sync)
      .on(RoomEvent.ParticipantDisconnected, sync)
      .on(RoomEvent.LocalTrackPublished, sync)
      .on(RoomEvent.LocalTrackUnpublished, sync) // ex. "Arrêter le partage" du navigateur
      .on(RoomEvent.Reconnecting, () => setStatus("conn_reconnecting"))
      .on(RoomEvent.Reconnected, () => { setStatus("conn_connected"); sync(); })
      .on(RoomEvent.Disconnected, () => { room = null; setStatus("conn_offline"); sync(); });

    await room.connect(data.url, data.token);
    setStatus("conn_connected");
    try {
      await room.localParticipant.enableCameraAndMicrophone();
    } catch (deviceError) {
      console.error(deviceError);
      showError("err_devices"); // on reste connecté, les boutons permettent de réessayer
    }
  } catch (error) {
    console.error(error);
    await room?.disconnect();
    room = null;
    setStatus("conn_offline");
    showError(error.key ?? "err_generic");
  } finally {
    byId("loading").hidden = true;
    sync();
  }
}

async function toggle(buttonId, work) {
  if (!room) return;
  byId("error").hidden = true;
  byId(buttonId).disabled = true;
  try {
    await work(room.localParticipant);
  } catch (error) {
    console.error(error);
    // Annuler la fenêtre de partage d'écran n'est pas une erreur.
    if (!(buttonId === "screen-button" && error.name === "NotAllowedError")) showError("err_devices");
  }
  sync();
}

applyLanguage();
byId("join-button").addEventListener("click", join);
byId("mic-button").addEventListener("click", () =>
  toggle("mic-button", (me) => me.setMicrophoneEnabled(!me.isMicrophoneEnabled)));
byId("camera-button").addEventListener("click", () =>
  toggle("camera-button", (me) => me.setCameraEnabled(!me.isCameraEnabled)));
byId("screen-button").addEventListener("click", () =>
  toggle("screen-button", (me) => me.setScreenShareEnabled(!me.isScreenShareEnabled)));
byId("leave-button").addEventListener("click", () => room?.disconnect());
byId("logout-btn").addEventListener("click", async () => {
  await room?.disconnect();
  await logout();
});

byId("join-button").disabled = true;
try {
  if (await requireRole(["teacher"])) {
    sync();
    setStatus("conn_offline");
    if (!sessionId) {
      byId("join-button").disabled = true;
      showError("err_session_missing");
    }
  }
} catch (error) {
  console.error(error);
  showError("err_generic");
}
