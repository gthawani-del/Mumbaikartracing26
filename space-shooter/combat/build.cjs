const fs=require('fs'),z=require('zlib'),terser=require(process.env.TERSER||'terser');
const src=fs.readFileSync('index.html','utf8');
const prod=src.replace(/<script>([^]*?)<\/script>/,(_,js)=>'<script>'+terser.minify_sync(js,{toplevel:true}).code+'</script>');
fs.writeFileSync('Relay-Nine.html',prod);
console.log(Buffer.byteLength(src),Buffer.byteLength(prod),z.gzipSync(prod,{level:9}).length,z.brotliCompressSync(prod).length)
