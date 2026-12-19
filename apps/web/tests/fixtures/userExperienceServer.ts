import http from 'node:http';
import { SMOKE_FRONTEND_BASE_URL } from './authenticatedUserSession';
import { reviewApi, reviewResponse } from './userExperience';
const svg = (detail: boolean) => `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="720" viewBox="0 0 960 720"><rect width="960" height="720" fill="#e8edf0"/><rect x="${detail ? 320 : 355}" y="70" width="250" height="540" rx="42" fill="#273344"/><rect x="${detail ? 336 : 371}" y="88" width="218" height="504" rx="30" fill="#b5c7d1"/><circle cx="${detail ? 445 : 480}" cy="130" r="13" fill="#273344"/><text x="480" y="665" text-anchor="middle" font-family="sans-serif" font-size="24" fill="#334155">SYNTHETIC PRODUCT FIXTURE</text></svg>`;
const frontend = new URL(SMOKE_FRONTEND_BASE_URL);
if (!['http:', 'https:'].includes(frontend.protocol) ||
    ![reviewApi.hostname, 'localhost', '[::1]'].includes(frontend.hostname)) {
  throw new Error('UI review requires a loopback SMOKE_FRONTEND_URL');
}

http.createServer((req,res)=>{
  res.setHeader('Vary', 'Origin');
  if (req.headers.origin !== undefined) {
    if (req.headers.origin !== frontend.origin) {
      res.writeHead(403);
      res.end();
      return;
    }
    res.setHeader('Access-Control-Allow-Origin', frontend.origin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
  }
  res.setHeader('Access-Control-Allow-Headers', 'content-type,x-csrf-token,authorization,x-requested-with,x-client-platform');
  res.setHeader('Access-Control-Allow-Methods','GET,POST,PATCH,DELETE,OPTIONS');
  if(req.method==='OPTIONS'){res.writeHead(204);res.end();return;}
  if(req.url?.includes('/ui-review/')){res.setHeader('Content-Type','image/svg+xml');res.end(svg(req.url.includes('detail')));return;}
  const data=reviewResponse(req.url || '/');
  if(data===undefined) process.stdout.write(`UNMAPPED ${req.method} ${req.url}\n`);
  res.setHeader('Content-Type','application/json');
  res.end(JSON.stringify(data ?? {success:true,data:[]}));
}).listen(Number(reviewApi.port), reviewApi.hostname, () => {
  process.stdout.write(`Synthetic UI review API ready on ${reviewApi.origin}\n`);
});
