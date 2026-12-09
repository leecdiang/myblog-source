'use strict';
// Offline candidate generator; original v9 and all dark assets remain untouched.
// Run from any directory: node tools/grade-white-light.cjs /absolute/preview-dir
const sharp = require('sharp');
const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');
const root = path.resolve(__dirname, '..');
const dest = process.argv[2] && path.resolve(process.argv[2]);
if (!dest) throw new Error('Specify a separate output directory outside source/');
const source = path.join(root, 'source');
if (dest === source || dest.startsWith(source + path.sep)) throw new Error('Preview output must be outside source/');
const grades = {
  gentle: {landscape: .32, portrait: .32},
  pure: {landscape: .64, portrait: .56},
  gallery: {landscape: .76, portrait: .67}
};
const clamp = (x, low, high) => Math.max(low, Math.min(high, x));
const smooth = (a,b,x) => {const t=clamp((x-a)/(b-a),0,1); return t*t*(3-2*t);};
const luma = (r,g,b) => .2126*r+.7152*g+.0722*b;
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
async function run() {
  await fs.mkdir(dest,{recursive:true});
  const report = [];
  for (const orientation of ['landscape','portrait']) {
    const original = await fs.readFile(path.join(source,'images/ambient','halo-light-'+orientation+'-v9.webp'));
    const {data,info} = await sharp(original).removeAlpha().toColourspace('srgb').raw().toBuffer({resolveWithObject:true});
    const {width,height,channels} = info;
    if (channels !== 3) throw new Error('Expected RGB original');
    const low = await sharp(data,{raw:info}).blur(12).raw().toBuffer();
    for (const [name, strengths] of Object.entries(grades)) {
      const amount = strengths[orientation];
      const out = Buffer.alloc(data.length);
      let white=0, clip=0, lift=0;
      for(let i=0;i<data.length;i+=3) {
        const r=low[i],g=low[i+1],b=low[i+2], y=luma(r,g,b);
        const chroma=Math.max(r,g,b)-Math.min(r,g,b);
        // Protect saturated halo and shadows; operate on the low-frequency
        // luminance field while carrying the original high-frequency residual.
        const neutral=1-smooth(7,42,chroma), bright=smooth(120,225,y);
        const requestedLift=(255-y)*amount*bright*(.12+.88*neutral);
        // Keep room for grain above bright regions in the blurred field.
        const add=Math.min(requestedLift, Math.max(0, 253-Math.max(r,g,b)));
        const neutralMix=amount*.23*neutral*bright;
        const delta=[add+(y-r)*neutralMix,add+(y-g)*neutralMix,add+(y-b)*neutralMix];
        let scale=1;
        for(let c=0;c<3;c++) {
          if(delta[c]>0) scale=Math.min(scale,(255-data[i+c])/delta[c]);
          else if(delta[c]<0) scale=Math.min(scale,-data[i+c]/delta[c]);
        }
        // Limit headroom rather than clipping channels independently.
        scale=clamp(scale,0,1);
        for(let c=0;c<3;c++) out[i+c]=Math.round(clamp(data[i+c]+scale*delta[c],0,255));
        const yy=luma(out[i],out[i+1],out[i+2]); lift+=yy-luma(data[i],data[i+1],data[i+2]);
        if(Math.min(out[i],out[i+1],out[i+2])>=250)white++;
        if(Math.max(out[i],out[i+1],out[i+2])===255)clip++;
      }
      const file='halo-light-'+orientation+'-white-'+name+'.webp';
      const bytes=await sharp(out,{raw:info}).webp({quality:95,effort:6,smartSubsample:true}).toBuffer();
      await fs.writeFile(path.join(dest,file),bytes);
      report.push({orientation,name,width,height,originalBytes:original.length,bytes:bytes.length,originalSHA256:sha(original),sha256:sha(bytes),meanLumaLiftBeforeEncoding:lift/(width*height),nearWhiteFractionBeforeEncoding:white/(width*height),maxChannelFractionBeforeEncoding:clip/(width*height)});
    }
  }
  await fs.writeFile(path.join(dest,'white-light-metrics.json'),JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify(report,null,2));
}
run().catch(e=>{console.error(e);process.exitCode=1;});
