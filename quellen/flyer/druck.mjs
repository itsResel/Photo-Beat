// Druck-PDFs der ausgewählten Citycards für FLYERALARM: 150 × 107 mm (1 mm Beschnitt), Seite 1 vorn, Seite 2 hinten
import {createRequire} from 'module';import fs from 'fs';const {chromium}=createRequire('/home/claude/.npm-global/lib/node_modules/')('playwright');
const L=JSON.parse(process.argv[2]),O='/tmp/druck/';fs.mkdirSync(O,{recursive:true});
const F='/home/claude/photobeat-galerie/site/box/fonts/';const ff=fs.readdirSync(F).filter(f=>/latin-(\d+)-normal/.test(f)&&!/ext/.test(f)).map(f=>`@font-face{font-family:Montserrat;font-weight:${f.match(/latin-(\d+)/)[1]};src:url(data:font/woff2;base64,${fs.readFileSync(F+f).toString('base64')})}`).join('');
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage({viewport:{width:582,height:420}});
for(const n of L)for(const [s,x] of [['1',n],['2',n+'_R']]){let h=fs.readFileSync('project/'+x+'.dc.html','utf8').replace(/<link[^>]*>/,'').replace(/<script.*?<\/script>/gs,'');await p.setContent(h);
 await p.addStyleTag({content:ff+`@page{size:150mm 107mm;margin:0}html,body{margin:0!important;padding:0!important;width:150mm;height:107mm;overflow:hidden!important;-webkit-print-color-adjust:exact}x-dc{display:block;position:absolute;left:-2mm;top:-2mm}`});await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(300);
 // Seitenfarbe bis zum Rand, sonst bleibt rechts eine Haarlinie
 await p.evaluate(()=>{const k=document.querySelector('x-dc div');document.documentElement.style.background=getComputedStyle(k).backgroundColor});
 // Spiegelung: Verläufe mit Transparenz gehen bei der CMYK-Umwandlung verloren, deshalb als Bild mit 600 dpi
 if(x==='S_03Spiegel'){const u=await b.newPage({viewport:{width:582,height:420},deviceScaleFactor:6.25});await u.setContent(h);await u.addStyleTag({content:ff+'html,body{margin:0!important}'});await u.evaluate(()=>document.fonts.ready);await u.waitForTimeout(300);
  await u.evaluate(()=>{for(const e of document.querySelectorAll('x-dc div p'))if(e.textContent.trim()!=='Spiegel')e.style.visibility='hidden'});const bild=(await u.screenshot({clip:{x:0,y:0,width:582,height:420}})).toString('base64');await u.close();
  await p.evaluate(async d=>{const k=document.querySelector('x-dc div');for(const e of [...k.children])if(e.textContent.trim()==='Spiegel'||/gradient/.test(e.getAttribute('style')))e.remove();const i=new Image();i.src='data:image/png;base64,'+d;i.style.cssText='position:absolute;left:0;top:0;width:582px;height:420px';k.prepend(i);await i.decode()},bild)}
 await p.pdf({path:`${O}${n}_${s}.pdf`,width:'150mm',height:'107mm',printBackground:true,preferCSSPageSize:true,pageRanges:'1'})}
await b.close();
