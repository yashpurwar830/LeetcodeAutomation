// modules/isLoggedIn.js
async function isLoggedIn(page) {
  try {
    await page.waitForSelector('#navbar_user_avatar', { timeout: 5000 });
    return true;
  } catch {
    return false;
  }
}

module.exports = { isLoggedIn };
