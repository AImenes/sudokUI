import { writeFileSync } from 'node:fs';
import { preview } from './report';

const output = process.argv[2];
if (!output || !output.endsWith('.html')) throw new Error('Provide a new .html file outside dist and public.');
writeFileSync(output, preview(), { flag: 'wx' });
console.log(`Wrote the offline example to ${output}`);
