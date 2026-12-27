import './studio-env.mjs';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {spawn} from 'node:child_process';

const root = path.dirname(fileURLToPath(import.meta.url));
const publicDir = root;
const dataDir = path.join(root,'.data','runs');
const port = Number(process.env.PORT || 4173);
const runs = new Map();
const types = {'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8',
  '.svg':'image/svg+xml','.json':'application/json; charset=utf-8'};
const names = ['01_产品机会简报.md','02_AI技术架构.md','03_完整PRD.md','04_开发任务清单.md','05_质量评审报告.md'];
const send = (res,status,obj) => {
  res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
  res.end(JSON.stringify(obj));
};
const configured = () => Boolean(process.env.DEEPSEEK_API_KEY && process.env.ZHIPUAI_API_KEY);
function readBody(req) {
  return new Promise((resolve,reject)=>{
    let s='';
    req.on('data',chunk=>{s+=chunk;if(s.length>100000){reject(new Error('请求过大'));req.destroy();}});
    req.on('end',()=>{try{resolve(JSON.parse(s));}catch{reject(new Error('JSON 格式错误'));}});
    req.on('error',reject);
  });
}
function runView(run) {
  const docs = names.filter(n=>fs.existsSync(path.join(run.dir,'output',n))).map(n=>({
    name:n,content:fs.readFileSync(path.join(run.dir,'output',n),'utf8')}));
  let report = null;
  try{report=JSON.parse(fs.readFileSync(path.join(run.dir,'output','run-report.json'),'utf8'));}catch{}
  let score = null;
  for (const f of ['review-final.json','review-initial.json']) {
    try {
      const r=JSON.parse(fs.readFileSync(path.join(run.dir,'output','.state',f),'utf8'));
      if (Number.isFinite(r.score)) {score=r.score;break;}
    } catch {}
  }
  return {id:run.id,status:run.status,docs,report,score,error:run.error || null};
}
const server = http.createServer(async(req,res)=>{
  const host = req.headers.host || '';
  if (!new RegExp('^(localhost|127\\.0\\.0\\.1):'+port+'$','i').test(host)) return send(res,403,{error:'仅允许本机访问'});
  const url = new URL(req.url,'http://'+host);
  if (url.pathname.startsWith('/api/')) {
    const origin = req.headers.origin;
    if (origin && origin !== 'http://'+host) return send(res,403,{error:'来源不允许'});
    if (req.method==='GET' && url.pathname==='/api/config')
      return send(res,200,{liveConfigured:configured(),runtime:process.version});
    if (req.method==='POST' && url.pathname==='/api/runs') {
      if (!(req.headers['content-type'] || '').startsWith('application/json')) return send(res,415,{error:'需要 JSON'});
      if (!configured()) return send(res,409,{error:'请先配置 DeepSeek 和智谱 API 环境变量'});
      if ([...runs.values()].some(r=>r.status==='running')) return send(res,409,{error:'已有任务正在运行'});
      let body;
      try{body=await readBody(req);}catch{return send(res,400,{error:'请求格式错误'});}
      if (body.authorized!==true || typeof body.brief!=='string' || !body.brief.trim() ||
          body.brief.length>40000 || (body.evidence && (typeof body.evidence!=='string' || body.evidence.length>40000)))
        return send(res,400,{error:'请确认授权并填写有效需求'});
      const id=crypto.randomUUID(), dir=path.join(dataDir,id);
      fs.mkdirSync(dir,{recursive:true,mode:0o700});
      fs.writeFileSync(path.join(dir,'brief.md'),body.brief,'utf8');
      fs.writeFileSync(path.join(dir,'evidence.md'),body.evidence || '未提供已核实证据。','utf8');
      const run={id,dir,status:'running'}; runs.set(id,run);
      const child=spawn(process.execPath,[path.join(root,'studio-engine.mjs'),
        '--brief',path.join(dir,'brief.md'),'--evidence',path.join(dir,'evidence.md'),
        '--out',path.join(dir,'output'),'--execute'],{cwd:root,windowsHide:true,stdio:'ignore',env:process.env});
      child.on('error',()=>{run.status='failed';run.error='无法启动编排器';});
      child.on('close',code=>{if(run.status==='running') {run.status=code===0?'completed':'attention';if(code!==0)run.error='执行未完全通过，请查看运行报告';}});
      return send(res,202,{id,status:'running'});
    }
    const match=url.pathname.match(/^\/api\/runs\/([a-f0-9-]+)$/);
    if (req.method==='GET' && match && runs.has(match[1])) return send(res,200,runView(runs.get(match[1])));
    return send(res,404,{error:'接口不存在'});
  }
  if (req.method!=='GET' && req.method!=='HEAD') return send(res,405,{error:'方法不允许'});
  if (!['/','/index.html'].includes(url.pathname)) return send(res,404,{error:'文件不存在'});
  const rel='index.html';
  const file=path.resolve(publicDir,rel);
  if (!file.startsWith(publicDir+path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile())
    return send(res,404,{error:'文件不存在'});
  res.writeHead(200,{'Content-Type':types[path.extname(file)] || 'application/octet-stream',
    'X-Content-Type-Options':'nosniff','Cache-Control':'no-cache',
    'Content-Security-Policy':"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'"});
  if(req.method==='HEAD') return res.end();
  fs.createReadStream(file).pipe(res);
});
server.on('clientError',(_,socket)=>socket.end('HTTP/1.1 400 Bad Request\r\n\r\n'));
server.listen(port,'127.0.0.1',()=>console.log('Product OS Studio  http://127.0.0.1:'+port));
