import {build} from 'esbuild';
await build({entryPoints:['src/features/home/home-hero.jsx'],bundle:true,minify:true,format:'esm',target:['es2020'],outfile:'assets/home/interactive.js',legalComments:'eof',define:{'process.env.NODE_ENV':'"production"'}});
