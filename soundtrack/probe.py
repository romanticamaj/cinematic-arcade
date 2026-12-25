"""Shared Chromium signal probe for the built or deployed arcade."""
from playwright.sync_api import sync_playwright
from pathlib import Path
from threading import Thread
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
import os,json
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
class Server(ThreadingHTTPServer):
 def handle_error(self,*args):pass
server=Server(('127.0.0.1',0),partial(Quiet,directory='docs'))
Thread(target=server.serve_forever,daemon=True).start()
base=os.getenv('ARCADE_URL','http://127.0.0.1:%s/'%server.server_port)
album=json.loads(Path('soundtrack/album.json').read_text(encoding='utf8'))
loops=json.loads(Path('soundtrack/loops.json').read_text(encoding='utf8'))
seconds=lambda key:loops[key][1]*240/loops[key][0]
aliases={'orbit':'redline-orbit','rhythm':'cloudline','courier':'night-shift'}
probe="""window.songs=[];window.shots=[];window.meters=[];window.__cueLog=[]
const start=AudioBufferSourceNode.prototype.start,connect=AudioNode.prototype.connect
AudioNode.prototype.connect=function(dest,...rest){
 if(dest instanceof AudioDestinationNode){
  const a=this.context.createAnalyser();a.fftSize=4096
  connect.call(this,a);meters.push(a)
 }
 return connect.call(this,dest,...rest)
}
AudioBufferSourceNode.prototype.start=function(t=0,offset=0,...args){
 const now=this.context.currentTime
 if(this.buffer.duration>20) songs.push({duration:this.buffer.duration,loop:this.loop,offset,t,now})
 else if(!this.loop) shots.push({t,now})  // every voice of every effect: takes, layers, the widening copy and the sub
 return start.call(this,t,offset,...args)
}
window.rms=()=>Math.max(0,...meters.map(a=>{
 const d=new Float32Array(a.fftSize);a.getFloatTimeDomainData(d)
 return Math.sqrt(d.reduce((s,x)=>s+x*x,0)/d.length)
}))
"""
