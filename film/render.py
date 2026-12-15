"""Run after npm run build:pages with docs served on 8056. No stock music or ROM footage."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import base64,subprocess,json,sys
base='http://127.0.0.1:8056/'
folder=Path('film/work')
folder.mkdir(exist_ok=True)
entries=json.loads(subprocess.check_output(['node','--input-type=module','-e',"import {archive} from './arcade/archive.js'; console.log(JSON.stringify(archive))"]).decode())
entries.insert(0,dict(year=1958,id='intro',reference='Tennis for Two',intro=True,color='#93ffce',href='./'))
lines=[
 ('在布魯克海文實驗室，兩位訪客用旋鈕和按鈕，讓光點飛過示波器上的球網。','這段示意動畫刻意留白。下一站，聽一聲短音如何告訴玩家球碰到了什麼。'),
 ('球拍切成八段。打到邊緣和中央會有不同反射角度，來回愈久，速度愈快。','Alcorn 從同步訊號產生器找出不同音高。聽這一局，碰牆和接球各有自己的聲音。'),
 ('把第二名玩家換成磚牆。原機用彩色透明片替黑白畫面上色，讓層次一眼可讀。','這段演繹讓每層稜鏡有自己的音高。球打穿的順序，決定你聽到的短句。'),
 ('西角友宏受到打磚遊戲啟發。這次目標會逼近，也會還擊。隊列本身就是倒數。','四個低音反覆行進。隨敵人減少，音與音的空隙縮短，耳朵也能感覺壓力。'),
 ('向量螢幕畫出封閉又相通的空間。鬆開推進鍵，船仍有慣性，碎石還會從背後回來。','原機以硬體電路製造音效。聽低音像心跳一樣輪替，和短促的採礦聲分開。'),
 ('岩谷徹團隊讓每個追兵都有性格。有人追現在的位置，有人預測下一個轉角。','甲斐敏夫設計了原作音效。這裡用交替的短音標記移動，反追時升高音區。'),
 ('在公路上要避開移動物，在水上卻要主動靠近。一次規則翻轉，操作意義全變了。','原作會隨行動切換短曲。這裡的脈衝波把主旋律和低音分開，過河時換一句旋律。'),
 ('鈴木裕把終點擴充到五個，方向盤也能選擇難度。這段旅程由你決定路線。','川口博史的原作讓玩家自由選曲。聽這裡的兩段原創電台，用調頻合成敲出亮音。'),
 ('從 1989 年的電腦遊戲，到隔年的世嘉街機。消除留下的空位，正是下一次連鎖的起點。','原家用版曲名取材自希臘神話。本作讓鐘琴分解和弦，連鎖時把音高往上推。'),
 ('不同角色有不同的出招距離。攻擊可以銜接的發現，讓玩家開始研究每一瞬間。','下村陽子寫了大部分配樂，阿部功也參與作曲。這一站以合成銅管和鼓組互相呼應。'),
 ('1998 年初代把腳步變成輸入。到 2002 年，Extreme 的街機版已有約 240 首曲目。','當年碰一下球才有聲音。現在你要先聽見節拍，才知道下一次該何時出手。')]
def run(*args):
 subprocess.run(['ffmpeg','-y','-loglevel','error',*map(str,args)],check=True)
with sync_playwright() as playwright:
 browser=playwright.chromium.launch(channel='chromium',args=['--enable-unsafe-swiftshader'])
 for i,e in enumerate(entries):
  if sys.argv[1:] and str(i) not in sys.argv[1:]:continue
  e.update(index=i,a=lines[i][0],b=lines[i][1])
  page=browser.new_page(viewport={'width':768,'height':648})
  page.add_init_script(path='film/render.js')
  page.on('pageerror',lambda err:print('ERROR',err))
  page.goto(base+e['href'])
  page.wait_for_timeout(340)
  page.evaluate('e=>prepare(e)',e)
  name=folder/str(i)
  encoder=subprocess.Popen(['ffmpeg','-loglevel','error','-y','-f','image2pipe','-framerate','20','-vcodec','mjpeg','-i','-','-c:v','libx264','-crf','21','-preset','veryfast','-pix_fmt','yuv420p',str(name)+'.mp4'],stdin=subprocess.PIPE)
  for frame in range(200):
   encoded=page.evaluate('n=>drawFrame(n)',frame)
   data=base64.b64decode(encoded)
   if frame==74:Path(str(name)+'.jpg').write_bytes(data)
   encoder.stdin.write(data)
  encoder.stdin.close()
  assert encoder.wait()==0
  pcm=base64.b64decode(page.evaluate('getAudio()'))
  if i:assert any(pcm),e['id']
  Path(str(name)+'.pcm').write_bytes(pcm[:882000])
  page.close()
  print(i,e['id'],flush=True)
 browser.close()
if all((folder/f'{i}.pcm').exists() for i in range(11)):
 (folder/'cuts.txt').write_text(''.join(f"file '{i}.mp4'\n" for i in range(11)))
 (folder/'mix.pcm').write_bytes(b''.join((folder/f'{i}.pcm').read_bytes() for i in range(11)))
 run('-f','concat','-safe','0','-i',folder/'cuts.txt','-f','s16le','-ar','44100','-ac','1','-i',folder/'mix.pcm','-c:v','copy','-c:a','aac','-b:a','128k','-movflags','+faststart','docs/history.mp4')
