const { app, BrowserWindow, session } = require("electron");
const fs = require("fs").promises;
const path = require("path");

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function saveCookies(winSession) {
  try {
    const cookies = await winSession.cookies.get({ url: "https://leetcode.com" });
    await fs.writeFile(path.join(__dirname, "../cookies.json"), JSON.stringify(cookies, null, 2));
    console.log("✅ Cookies saved!");
  } catch (err) {
    console.error("❌ Failed to save cookies:", err);
  }

  
}

async function createWindow() {
  const win = new BrowserWindow({
    width: 1200,
    height: 900,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  await win.loadURL("https://leetcode.com/accounts/login/");

  // Wait for the user to login manually
  // Here we poll/check every 3 seconds if logged in by checking cookies or URL
  const checkLoginInterval = setInterval(async () => {
    const cookies = await win.webContents.session.cookies.get({ url: "https://leetcode.com" });
    const hasSessionCookie = cookies.some((c) => c.name === "LEETCODE_SESSION");

    if (hasSessionCookie) {
      clearInterval(checkLoginInterval);
      console.log("✅ Login detected!");

      // Save cookies to file
      await saveCookies(win.webContents.session);

      // Close the window and quit app
      win.close();
      app.quit();
    }
  }, 3000);

  // Optional: handle window close event to quit app
  win.on("closed", () => {
    app.quit();
  });
}

app.whenReady().then(createWindow);

// On macOS, re-create window if none open
app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});

// Quit on all windows closed except macOS
app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
