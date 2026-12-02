// Tell Bing (and the other IndexNow search engines) that the website changed,
// so they recrawl now instead of waiting. Run after each website deploy:
//
//   node scripts/indexnow.mjs            # every page in the live sitemap
//   node scripts/indexnow.mjs /about /contact
//
// The key is public by design: search engines check that
// https://sdcsecurity.in/<key>.txt holds it, which proves we own the site.
const HOST = "sdcsecurity.in";
const KEY = "68dfb9903319d01335386d9f7997505b";

const paths = process.argv.slice(2);
let urls;
if (paths.length) {
  urls = paths.map((p) => `https://${HOST}${p.startsWith("/") ? p : `/${p}`}`);
} else {
  // The deployed static copy's sitemap (the live site challenges scripts like this one).
  const { readFile } = await import("node:fs/promises");
  const { homedir } = await import("node:os");
  const xml = await readFile(`${homedir()}/Developer/sdc-website/public/sitemap.xml`, "utf8");
  urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
}
if (!urls.length) throw new Error("No URLs to submit");

const res = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify({ host: HOST, key: KEY, keyLocation: `https://${HOST}/${KEY}.txt`, urlList: urls }),
});
console.log(`IndexNow: ${res.status} ${res.statusText} for ${urls.length} URLs`);
if (res.status >= 400) process.exit(1);
