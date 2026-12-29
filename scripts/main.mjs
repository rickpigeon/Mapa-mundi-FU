import { MODULE_ID, MODULE_TITLE } from "./constants.mjs";
import { getMap, getPaint, getSheet, registerSettings } from "./store.mjs";
import { MapApp } from "./map-app.mjs";
import { WorldSheetApp } from "./world-app.mjs";
import { emitOpen, listenSocket } from "./broadcast.mjs";
import { reportError, watchUncaught } from "./errors.mjs";

Hooks.once("init", () => {
  watchUncaught();
  registerSettings();
  game.keybindings.register(MODULE_ID, "abrir", {
    name: `Abrir o ${MODULE_TITLE}`,
    editable: [],
    restricted: false,
    onDown: () => {
      MapApp.open();
      return true;
    }
  });
});

Hooks.once("ready", () => {
  listenSocket({
    open: point => MapApp.open(point),
    focus: point => MapApp.focus(point),
    ping: (point, user) => MapApp.ping(point, user)
  });
  const module = game.modules.get(MODULE_ID);
  if ( module ) {
    module.api = {
      open: (point = null) => MapApp.open(point),
      showAll: (point = null) => emitOpen(point),
      sheet: () => WorldSheetApp.open(),
      map: () => getMap(),
      paint: () => getPaint(),
      worldSheet: () => getSheet()
    };
  }
});

function onSettingChanged(setting) {
  const key = String(setting?.key ?? "");
  if ( !key.startsWith(`${MODULE_ID}.`) ) return;
  const name = key.slice(MODULE_ID.length + 1);
  try {
    if ( name === "mapa" || name === "pintura" ) MapApp.onSetting(name);
    if ( name === "ficha" ) WorldSheetApp.refresh();
    if ( name === "mapa" ) WorldSheetApp.refresh();
  } catch ( err ) {
    reportError(err, "sincronizar");
  }
}
Hooks.on("createSetting", onSettingChanged);
Hooks.on("updateSetting", onSettingChanged);

Hooks.on("getSceneControlButtons", controls => {
  const tokens = controls?.tokens;
  if ( !tokens?.tools ) return;
  tokens.tools.mapaMundiFU = {
    name: "mapaMundiFU",
    title: MODULE_TITLE,
    icon: "mmfu-ic mmfu-ic-map-pinned",
    order: Object.keys(tokens.tools).length,
    button: true,
    visible: true,
    onChange: () => MapApp.open()
  };
});

Hooks.on("renderJournalDirectory", (app, html) => {
  try {
    const root = html instanceof HTMLElement ? html : html?.[0];
    if ( !root || root.querySelector(".mmfu-open-journal") ) return;
    const bar = root.querySelector(".header-actions") ?? root.querySelector(".directory-header");
    if ( !bar ) return;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "mmfu-open-journal";
    btn.innerHTML = `<i class="mmfu-ic mmfu-ic-map-pinned"></i> ${MODULE_TITLE}`;
    btn.addEventListener("click", ev => {
      ev.preventDefault();
      MapApp.open();
    });
    bar.append(btn);
  } catch ( err ) {
    reportError(err, "barra do diário");
  }
});
