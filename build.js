import { mkdir, copyFile, rm } from 'node:fs/promises';
await rm('dist', { recursive: true, force: true });
await mkdir('dist');
for (const file of ['index.html', 'privacy.html', 'styles.css', 'app.js', 'calculator.js', 'measurements.js', 'favicon.svg', 'CNAME', 'sw.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png']) {
  await copyFile(file, `dist/${file}`);
}
