const shapes=[
 ['...11111...','..1222221..','.122222221.','12222222221','22002220022','22003230022','.333333333.','..32...23..','.23.....32.'],
 ['.1.......1.','.21..1..12.','..2221222..','.122222221.','22200200222','32200200223','2.3333333.2','3.23...32.3','..3.....3..'],
 ['....111....','...12221...','.112222211.','12222222221','22200200222','32200200223','.333333333.','..23.3.32..','..3..3..3..'],
 ['..1.....1..','..21...12..','1.2221222.1','22222222222','32200200223','3.2002002.3','..3333333..','..23...32..','.33.....33.'],
 ['.......1.......','......111......','......121......','.....12221.....','..1..12421..1..','..1.1244421.1..','..21245554212..','.1222455542221.','.1222233322221.','122233111332221','1233.22222.3321','33...3...3...33']
]
export const colors=[
 ['#ffccff','#ff54a8','#bb216b'],
 ['#eddaff','#b080ff','#733bdb'],
 ['#cbffff','#38e4ff','#158bd9'],
 ['#deffb0','#70fc8b','#10b775'],
 ['#ffffff','#bbdaff','#5864b0','#19e7ff','#1865cd']
]
function bake(index,phase){
  const pixels=shapes[index],palette=colors[index]
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=120
  const g=canvas.getContext('2d')
  g.translate(60-pixels[0].length*3,56-pixels.length*3)
  for(const depth of [5,0])pixels.forEach((row,j)=>[...row].forEach((cell,i)=>{
    if(cell==='.')return
    const x=6*i+(phase&&j>=7?Math.sign(5-i)*6:0),y=6*j+depth
    g.fillStyle=depth?'#251340':palette[cell-1]||'#130d31'
    g.fillRect(x,y,6,6)
    if(!depth&&cell!=='0'){
      g.fillStyle='#fff3'
      g.fillRect(x,y,6,1)
      g.fillStyle='#23065627'
      g.fillRect(x+5,y,1,6)
    }
  }))
  return canvas
}
export const sprites=shapes.map((_,i)=>[bake(i,0),bake(i,1)])
