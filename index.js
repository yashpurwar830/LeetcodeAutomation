const puppeteerExtra = require("puppeteer-extra");
const fs = require("fs/promises");
const fsSync = require("fs");
const prompt = require("prompt-sync")();
const path = require("path");
const { execSync } = require("child_process");

const { getCleanCode } = require("./modules/codeFetcher");
const { solveProblem } = require("./modules/solve");
const { getRandomProblemNumberFromMap } = require("./modules/randomNumber");
const { isLoggedIn } = require("./modules/isLoggedIn");

// Detect if running inside pkg executable
const isPkg = typeof process.pkg !== "undefined";

const basePath = isPkg
  ? path.dirname(process.execPath)     // when packaged, exe location
  : __dirname;                        // in dev, current folder (app root)

// Dynamically require stealth plugin from external node_modules folder
const StealthPlugin = require('puppeteer-extra-plugin-stealth');

puppeteerExtra.use(StealthPlugin());



async function loadProblemMap() {
  const problemMapRaw = await fs.readFile(path.join(basePath, "problem_map.json"), "utf8");
  return JSON.parse(problemMapRaw);
}

console.log("This app uses a custom-built delay to mimic natural human behavior.");
console.log();

function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

(async () => {
  try {
    const problemMap = await loadProblemMap();

    const n = parseInt(prompt("How many random problems do you want to solve? Please enter number ( between 1 and 100 ) : "), 10);
    console.log();
    if (isNaN(n) || n <= 0 || n>=100) {
      console.log("❌ Invalid input. Please enter a positive number.");
      process.exit(1);
    }
    console.log("Logging you in !! Have patience good things take time.");

    let browser = await puppeteerExtra.launch({
      headless: false,
      args: ["--no-sandbox", "--disable-setuid-sandbox"],
      defaultViewport: { width: 1280, height: 800 },
    });

    let page = await browser.newPage();

    // Load and set cookies
    let storedCookies = JSON.parse(await fs.readFile(path.join(basePath, "cookies.json"), "utf8"));
    storedCookies = storedCookies.map((cookie) => ({
      ...cookie,
      url: "https://leetcode.com",
      domain: cookie.domain === undefined ? ".leetcode.com" : cookie.domain,
    }));

    await page.setCookie(...storedCookies);
    await page.goto("https://leetcode.com/", { waitUntil: "networkidle2" });
    await page.reload({ waitUntil: "networkidle2" });

    await delay(3000);

    const loggedIn = await isLoggedIn(page);
    if (!loggedIn) {
      console.log("❌ Login failed. Cookies may be expired.");
      console.log("Launching Browser to Login manually. ");
      await browser.close();

      execSync("npx electron ./modules/electronLogin.js", { stdio: "inherit" });

      browser = await puppeteerExtra.launch({
        headless: false,
        args: ["--no-sandbox", "--disable-setuid-sandbox"],
        defaultViewport: { width: 1280, height: 800 },
      });

      page = await browser.newPage();

      let refreshedCookies = JSON.parse(await fs.readFile(path.join(basePath, "cookies.json"), "utf8"));
      refreshedCookies = refreshedCookies.map((cookie) => ({
        ...cookie,
        url: "https://leetcode.com",
        domain: ".leetcode.com",
      }));

      await page.setCookie(...refreshedCookies);
      await page.goto("https://leetcode.com/", { waitUntil: "networkidle2" });
      await delay(3000);

      const loggedInAgain = await isLoggedIn(page);
      if (!loggedInAgain) {
        console.log("❌ Login still failed after using Browser. Exiting.");
        await browser.close();
        process.exit(1);
      }

      console.log("✅ Successfully logged in using refreshed cookies!");
    } else {
      console.log("✅ Successfully logged in using cookies!");
    }
    console.log("Please wait");

    const usedProblems = new Set();


    for (let i = 0; i < n; i++) {
      let problemNumber;
      do {
        problemNumber = getRandomProblemNumberFromMap();
      } while (usedProblems.has(problemNumber));

      usedProblems.add(problemNumber);

      const slug = problemMap[problemNumber];
      const leetcodeUrl = `https://leetcode.com/problems/${slug}`;
      console.log(`\n🎯 Solving problem [#${problemNumber}]: ${leetcodeUrl}`);

      const cppCode = await getCleanCode(problemNumber);
      await solveProblem(page, cppCode, leetcodeUrl);
    }

    // Wait 10 seconds before closing browser

    await browser.close();
    console.log(`\n✅ Finished solving ${n} problems!`);
  } catch (err) {
    console.error("Fatal error:", err);
    process.exit(1);
  }

  require("readline").createInterface({
    input: process.stdin,
    output: process.stdout
  }).question("Press Enter to exit...", () => process.exit(0));
})();