const puppeteerExtra = require("puppeteer-extra");
const StealthPlugin = require("puppeteer-extra-plugin-stealth");


puppeteerExtra.use(StealthPlugin());



async function getCleanCode(problemNumber) {
  let browser;
  try {

    browser = await puppeteerExtra.launch({
      headless: true,
      args: ["--no-sandbox", "--disable-setuid-sandbox"],
      defaultViewport: { width: 1280, height: 800 },
    });

    const page = await browser.newPage();
    const url = `https://walkccc.me/LeetCode/problems/${problemNumber}/#__tabbed_1_2`;

    await page.goto(url, { waitUntil: "domcontentloaded" });

    await page.waitForSelector("pre code", { timeout: 30000 });

    const cleanCode = await page.evaluate(`
  const el = document.querySelector("pre code");
  el ? el.innerText : null; // <-- Last expression's value is returned
`);
    if (!cleanCode) {
      throw new Error("Code block not found or empty");
    }

    return cleanCode;
  } catch (err) {
    console.error(`Error fetching code for problem #${problemNumber}:`, err);
    throw err;
  } finally {
    if (browser) await browser.close();
  }
}

module.exports = { getCleanCode };
