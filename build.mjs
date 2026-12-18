import {build} from "esbuild";import {cp,mkdir,writeFile} from "node:fs/promises";
await mkdir("docs",{recursive:true});await cp("public","docs",{recursive:true});await build({entryPoints:["src/app.js"],bundle:true,minify:true,format:"esm",outfile:"docs/app.js",legalComments:"eof",target:["es2022"]});await writeFile("docs/.nojekyll","");
