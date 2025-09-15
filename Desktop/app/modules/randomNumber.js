const fs = require("fs");
const path = require("path");

function getRandomProblemNumberFromMap() {
  const problemMapPath = path.join(__dirname, "../problem_map.json");
  const problemMap = JSON.parse(fs.readFileSync(problemMapPath, "utf-8"));

  const keys = Object.keys(problemMap);
  const randomIndex = Math.floor(Math.random() * keys.length);
  return keys[randomIndex];
}

module.exports = { getRandomProblemNumberFromMap };
