// Optional: run against disposable services with Playwright installed locally.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const web=new URL(process.env.ANIMA_SMOKE_WEB_URL ?? 'http://localhost:3000');
const api=new URL(process.env.ANIMA_SMOKE_API_URL ?? 'http://localhost:4000');
for(const origin of [web,api]) assert.ok(['localhost','127.0.0.1','[::1]'].includes(origin.hostname), 'Use a disposable local environment.');
const {randomUUID}=require('node:crypto');
const email='pilot-'+randomUUID()+'@example.test';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.ANIMA_SMOKE_CHROMIUM || undefined});
 try{
  const context=await browser.newContext();
  const page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',async r=>{if(r.url().endsWith('/api/graphql')){try { const b=await r.json(); if(b.errors) console.log('graphql',b.errors.map(e=>e.message)); }catch{}}});
  const cdp=await context.newCDPSession(page);
  await cdp.send('WebAuthn.enable');
  const {authenticatorId}=await cdp.send('WebAuthn.addVirtualAuthenticator',{options:{protocol:'ctap2',transport:'internal',hasResidentKey:true,hasUserVerification:true,isUserVerified:true,automaticPresenceSimulation:true}});
  await page.goto(new URL('/register',web).href);
  await page.getByLabel('Display name').fill('Pilot test member');
  await page.getByLabel('Email').fill(email);
  await page.getByRole('button',{name:'Create identity with passkey'}).click();
  await page.waitForURL('**/app',{timeout:15000});
  const creds=await cdp.send('WebAuthn.getCredentials',{authenticatorId});
  assert.equal(creds.credentials.length,1);
  const meQuery = async(token)=>fetch(new URL('/api/graphql',api),{method:'POST',headers:{'content-type':'application/json',...(token?{authorization:'Bearer '+token}:{})},body:JSON.stringify({query:'{ me { email twin { id } } }'})}).then(res=>res.json());
  const token=await page.evaluate(()=>localStorage.getItem('anima.token'));assert.ok(token);
  assert.equal((await meQuery(token)).data.me.email,email);
  assert.ok((await meQuery(null)).errors?.length);
  await page.getByRole('button',{name:'Sign out'}).click();
  await page.waitForURL('**/login');
  assert.ok((await meQuery(token)).errors?.length,'former session revoked');
  await page.getByRole('button',{name:'Continue with passkey'}).click();
  await page.waitForURL('**/app',{timeout:15000});
  const newToken=await page.evaluate(()=>localStorage.getItem('anima.token'));
  assert.notEqual(newToken,token);
  assert.equal((await meQuery(newToken)).data.me.email,email);
  assert.deepEqual(errors,[]);
  console.log('PASS: synthetic account, virtual passkey registration/login, private me, anonymous rejection, and server-side logout revocation.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
