import sharp from "sharp";
import { mkdir } from "node:fs/promises";
import path from "node:path";

const outDir = path.join(process.cwd(), "public", "icons");
await mkdir(outDir, { recursive: true });

const mark = `
  <rect width="512" height="512" rx="128" fill="#0E7C66"/>
  <rect x="128" y="141" width="256" height="54" rx="27" fill="#F7FFFB"/>
  <rect x="128" y="231" width="186" height="54" rx="27" fill="#F7FFFB" opacity=".86"/>
  <rect x="128" y="321" width="115" height="54" rx="27" fill="#F7FFFB" opacity=".62"/>
  <circle cx="350" cy="347" r="37" fill="#D7F56B"/>
`;

const maskable = `
  <rect width="512" height="512" fill="#0E7C66"/>
  <rect x="146" y="155" width="220" height="46" rx="23" fill="#F7FFFB"/>
  <rect x="146" y="231" width="160" height="46" rx="23" fill="#F7FFFB" opacity=".86"/>
  <rect x="146" y="307" width="99" height="46" rx="23" fill="#F7FFFB" opacity=".62"/>
  <circle cx="330" cy="330" r="32" fill="#D7F56B"/>
`;

async function render(svg, size, filename) {
  await sharp(Buffer.from(svg)).resize(size, size).png().toFile(path.join(outDir, filename));
  console.log("gerado", filename);
}

const svgFor = (content) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${content}</svg>`;

await render(svgFor(mark), 192, "icon-192.png");
await render(svgFor(mark), 512, "icon-512.png");
await render(svgFor(mark), 180, "apple-touch-icon.png");
await render(svgFor(maskable), 512, "maskable-512.png");
await render(svgFor(mark), 32, "favicon-32.png");
