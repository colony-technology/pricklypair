// Canonical colony terminal shell, sourced from colony.technology/site/public/index.html.
// Space Mono, --paper/--ink and a continuous typed stream. No cards or scroll triggers.

export const scriptSource = `// Canonical colony typed-line stream: six characters every sixteen milliseconds.
(() => {
  const lines=[...document.querySelectorAll('.typed')];
  if(window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const texts=lines.map(x=>x.textContent);
  lines.forEach(x=>x.textContent='');
  let i=0,pos=0;
  const tick=()=>{
    let budget=6;
    while(i<lines.length && budget>0){
      const text=texts[i];
      if(pos>=text.length){i++;pos=0;continue;}
      const size=Math.min(budget,text.length-pos);
      lines[i].textContent+=text.slice(pos,pos+size);
      pos+=size;budget-=size;
    }
    if(i<lines.length) setTimeout(tick,16);
  };
  tick();
})();`;

export const escape = value=>String(value).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
export const line = (value)=>'<div class="line typed">'+escape(value)+'</div>';
export function terminal(body, headers={}) {
  const source = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light dark">
<title>pricklypair | ᑕ.</title>
<style>
@font-face{font-family:"Space Mono";src:url("/space-mono-latin-400.woff2") format("woff2");font-weight:400;font-style:normal;font-display:swap;}
:root{--paper:#fff;--ink:#000;}
html[data-theme="dark"]{--paper:#000;--ink:#fff;}
@media(prefers-color-scheme:dark){html:not([data-theme]){--paper:#000;--ink:#fff;}}
*{box-sizing:border-box;}
html,body{margin:0;padding:0;background:var(--paper);color:var(--ink);}
body{min-height:100svh;display:flex;flex-direction:column;font:16px/1.5 "Space Mono",ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-weight:400;}
main{flex:1 0 auto;padding:44px 16px 36px 44px;max-width:min(100%,1040px);}
.line{min-height:1.5em;white-space:pre-wrap;overflow-wrap:anywhere;}
.spacer{height:1.5em;}
a{color:var(--ink);text-decoration:underline;text-underline-offset:3px;overflow-wrap:anywhere;}
form{margin:0;max-width:740px;}
label{display:block;}
input{display:block;width:min(100%,600px);padding:10px 0;margin:6px 0 14px;border:0;border-bottom:1px solid var(--ink);border-radius:0;outline-offset:3px;background:var(--paper);color:var(--ink);font:inherit;}
button{display:inline-block;background:none;color:var(--ink);border:0;border-radius:0;padding:6px 3px 8px 0;margin:6px 20px 8px 0;cursor:pointer;text-decoration:underline;text-underline-offset:4px;font:inherit;min-height:44px;text-align:left;}
button:hover,a:hover{opacity:.65;}
button:focus-visible,a:focus-visible,input:focus-visible{outline:2px solid var(--ink);outline-offset:3px;}
#foot{flex:none;padding:4px 12px 12px 44px;font-size:11px;opacity:.58;}
@media(max-width:520px){body{font-size:14px}main{padding:30px 12px 20px 16px;}#foot{padding-left:16px;}}
@media(prefers-reduced-motion:reduce){.typed{animation:none;}}
</style></head><body><main id="terminal" aria-label="pricklypair authorization terminal">${body}</main>
<footer id="foot">pricklypair / colony.technology / npx speedrunpapi</footer>
<script src="/terminal.js" defer></script></body></html>`;
  return new Response(source, {headers:{
    'Content-Type':'text/html; charset=utf-8',
    'Cache-Control':'no-store',
    'Content-Security-Policy':"default-src 'none'; font-src 'self'; style-src 'unsafe-inline'; script-src 'self'; form-action 'self' https://chatgpt.com; frame-ancestors 'none'; base-uri 'none'",
    'X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer',
    ...headers
  }});
}
