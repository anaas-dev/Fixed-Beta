const fs = require('fs');

const filePath = './supabase/functions/server/index.tsx';
const content = fs.readFileSync(filePath, 'utf8');

// Replace all occurrences of the model string in quotes
const updated = content.replace(/model: "gpt-5-nano"/g, 'model: "gpt-4o-mini"');

fs.writeFileSync(filePath, updated, 'utf8');

console.log('Replacement complete!');
console.log(`Replaced ${(content.match(/model: "gpt-5-nano"/g) || []).length} occurrences`);
