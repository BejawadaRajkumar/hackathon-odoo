const fs = require('fs');
const path = require('path');

const directories = [
  path.join(__dirname, 'src', 'pages'),
  path.join(__dirname, 'src', 'components')
];

const replacements = [
  // Backgrounds
  { regex: /bg-white/g, replacement: 'bg-white dark:bg-gray-800' },
  { regex: /bg-gray-50/g, replacement: 'bg-gray-50 dark:bg-gray-900' },
  { regex: /bg-gray-100/g, replacement: 'bg-gray-100 dark:bg-gray-800' },
  { regex: /bg-gray-200/g, replacement: 'bg-gray-200 dark:bg-gray-700' },
  // Texts
  { regex: /text-gray-800/g, replacement: 'text-gray-800 dark:text-gray-100' },
  { regex: /text-gray-900/g, replacement: 'text-gray-900 dark:text-gray-50' },
  { regex: /text-gray-700/g, replacement: 'text-gray-700 dark:text-gray-200' },
  { regex: /text-gray-600/g, replacement: 'text-gray-600 dark:text-gray-300' },
  { regex: /text-gray-500/g, replacement: 'text-gray-500 dark:text-gray-400' },
  // Borders
  { regex: /border-gray-200/g, replacement: 'border-gray-200 dark:border-gray-700' },
  { regex: /border-gray-100/g, replacement: 'border-gray-100 dark:border-gray-700' },
];

function processFile(filePath) {
  let content = fs.readFileSync(filePath, 'utf8');
  let originalContent = content;

  replacements.forEach(r => {
    // We want to avoid matching things we already replaced, e.g. dark:bg-gray-800
    // So we can use a lookbehind or just simple replacement since dark:bg-gray-X won't match bg-gray-X unless it matches the word boundary
    // Let's use word boundaries
    const regexWithBoundary = new RegExp(`\\b${r.regex.source}\\b(?!\\s*dark:)`, 'g');
    content = content.replace(regexWithBoundary, r.replacement);
  });

  if (content !== originalContent) {
    fs.writeFileSync(filePath, content, 'utf8');
    console.log(`Updated ${filePath}`);
  }
}

function walkDir(dir) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    if (fs.statSync(fullPath).isDirectory()) {
      walkDir(fullPath);
    } else if (fullPath.endsWith('.jsx')) {
      processFile(fullPath);
    }
  }
}

directories.forEach(walkDir);
console.log('Done!');
