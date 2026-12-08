const fs=require('node:fs'),path=require('node:path'),parser=require('@babel/parser'),traverse=require('@babel/traverse').default,generate=require('@babel/generator').default;
const rows=[];
function walk(folder){for(const entry of fs.readdirSync(folder,{withFileTypes:true})){
 const file=path.join(folder,entry.name);if(entry.isDirectory()){walk(file);continue}if(!/\.(js|jsx)$/.test(file)||/\.test\./.test(file))continue;
 const ast=parser.parse(fs.readFileSync(file,'utf8'),{sourceType:'module',plugins:['jsx']});
 traverse(ast,{CallExpression({node}){const member=node.callee;if(member.type!=='MemberExpression'||!['getItem','setItem','removeItem','clear'].includes(member.property.name))return;
  const object=generate(member.object).code;if(!/storage/i.test(object))return;
  rows.push({file:file.replaceAll('\\','/'),line:node.loc.start.line,operation:member.property.name,area:object,key:node.arguments[0]?generate(node.arguments[0]).code:null});
 }});
}}
walk('src');fs.writeFileSync('docs/p0-storage-inventory.json',JSON.stringify({description:'Source key expressions only. No browser values, identities, tokens or raw answers.',entries:rows},null,2));
console.log(JSON.stringify({operations:rows.length,files:new Set(rows.map(row=>row.file)).size}));
