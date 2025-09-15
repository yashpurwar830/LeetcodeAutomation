async function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function solveProblem(page, cppCode, url) {
  // Navigate to the problem page
  await page.goto(url, { waitUntil: "networkidle2" });

  // Wait for Monaco editor to load
  await page.waitForSelector(".monaco-editor");

  // 🔧 Paste code directly into Monaco editor to preserve formatting
  await page.evaluate((code) => {
    const editor = monaco.editor.getEditors()[0];
    if (editor) {
      editor.setValue(code); // preserves all spaces, tabs, and line breaks
      editor.updateOptions({
        autoClosingBrackets: "never",
        autoClosingQuotes: "never",
        autoSurround: "never",
      });
    }
  }, cppCode);

  console.log("✅ Code pasted with formatting preserved");

  // Wait 1 second before submitting (optional)
  await delay(1000);

  // Wait for the submit button and click it
  await page.waitForSelector('[data-e2e-locator="console-submit-button"]');
  await page.click('[data-e2e-locator="console-submit-button"]');

  console.log("🚀 Code submitted!");

  // Wait 10 seconds after submission to see the results
  console.log("⏳ Waiting 10 seconds after submission...");
  await delay(10000);
}

module.exports = { solveProblem };
