/* eslint-disable @typescript-eslint/no-require-imports */
const fs = require('fs');
const path = require('path');

const srcDir = 'C:\\Users\\aldy\\.gemini\\antigravity-cli\\brain\\b16b3425-13bd-4ea3-8532-b698cd2a5d2b';
const destDir = path.join(__dirname, 'public', 'images');

const imageMappings = {
  'seattle_eco_travel_1779530906997.png': 'seattle.png',
  'vancouver_eco_travel_1779530926131.png': 'vancouver.png',
  'los_angeles_eco_travel_1779530944255.png': 'los-angeles.png',
  'eco_travel_hero_1779531322231.png': 'hero_bg.png',
  'route_showcase_1779531338581.png': 'route_showcase.png',
  'toronto_eco_1779531357908.png': 'toronto.png',
  'mexico_city_eco_1779531375055.png': 'mexico-city.png',
  'timeline_traveler_1779531392991.png': 'timeline_traveler.png'
};

try {
  if (!fs.existsSync(destDir)) {
    fs.mkdirSync(destDir, { recursive: true });
    console.log(`Created directory: ${destDir}`);
  }

  for (const [srcName, destName] of Object.entries(imageMappings)) {
    const srcPath = path.join(srcDir, srcName);
    const destPath = path.join(destDir, destName);

    if (fs.existsSync(srcPath)) {
      fs.copyFileSync(srcPath, destPath);
      console.log(`Copied ${srcName} -> ${destName}`);
    } else {
      console.warn(`Warning: Source file not found: ${srcPath}`);
    }
  }
  console.log('Image copy task completed.');
} catch (err) {
  console.error('Error copying images:', err);
}
