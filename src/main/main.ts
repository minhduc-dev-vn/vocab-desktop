import path from "node:path";
import { app, BrowserWindow } from "electron";
import { createAppServices, type AppServices } from "./createAppServices";
import { registerIpcHandlers } from "./ipc/registerIpcHandlers";

let mainWindow: BrowserWindow | null = null;
let services: AppServices | null = null;

const createWindow = async (): Promise<void> => {
  mainWindow = new BrowserWindow({
    width: 1320,
    height: 860,
    minWidth: 1000,
    minHeight: 680,
    backgroundColor: "#0e1624",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  const devServerUrl = process.env.VITE_DEV_SERVER_URL;
  if (devServerUrl) {
    await mainWindow.loadURL(devServerUrl);
  } else {
    await mainWindow.loadFile(path.join(__dirname, "../../renderer/index.html"));
  }
};

app.whenReady().then(async () => {
  services = createAppServices();
  registerIpcHandlers(services);
  await createWindow();

  app.on("activate", async () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      await createWindow();
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});

app.on("before-quit", () => {
  services?.close();
  services = null;
});
