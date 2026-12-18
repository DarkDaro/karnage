// Arena data and generated decor.
import { DATA_EN } from './i18n.js';
export const AR = [

{n:'ДОК',sky:['#0a0e18','#0e1626','#16243a','#1e3448'],far:'#0c141e',mid:'bldg',mc:'#141d2a',gr:'#25282c',gr2:'#33383c',moon:'#c8d0d8'},
{n:'ХРАМ ПРИЗРАКОВ',sky:['#0c0a14','#141024','#1c1834','#282048'],far:'#120e1e',mid:'col',mc:'#1c1630',gr:'#241c32',gr2:'#322744',moon:'#c8a8e0'},
{n:'ГРОЗОВОЙ ГОРОД',sky:['#0a1018','#122028','#1a3038','#284850'],far:'#0e1a20',mid:'roof',mc:'#15242c',gr:'#26302e',gr2:'#303c38',moon:'#e8e088',rain:1},
{n:'КАМЕННОЛОМНЯ',sky:['#1a1410','#241c14','#34281c','#443424'],far:'#241c14',mid:'mtn',mc:'#302418',gr:'#4a3c2c',gr2:'#584836',moon:'#e0c8a0'},
{n:'ДОДЗЁ КЛИНКА',sky:['#101408','#1a200c','#28301a','#38402a'],far:'#141a0c',mid:'bam',mc:'#20301a',gr:'#3a3c28',gr2:'#484a32',moon:'#d8d8a8'},
{n:'ПУСТЫНЯ',sky:['#2a1408','#3c1e0a','#542c0e','#6a3c16'],far:'#3c2010',mid:'dune',mc:'#4a2a14',gr:'#8a6438',gr2:'#9a7444',moon:'#f0d060',sand:1},
{n:'ВУЛКАН',sky:['#180604','#280a06','#3c1008','#521a0a'],far:'#200806',mid:'lav',mc:'#2a0c08',gr:'#38201a',gr2:'#442820',moon:'#f06020',ember:1},
{n:'ЛЕДНИК',sky:['#08101c','#0c1828','#122438','#1a3050'],far:'#0c1826',mid:'ice',mc:'#16304a',gr:'#3a5068',gr2:'#486078',moon:'#d8ecff',snow:1},
{n:'КИБЕР-ЗАВОД',sky:['#0c0e12','#101418','#141a20','#1a222a'],far:'#10141a',mid:'pipe',mc:'#1a222c',gr:'#2e3238',gr2:'#3a3e44',moon:'#e04030'},
{n:'КЛАДБИЩЕ',sky:['#0a0c14','#10121e','#161828','#20223a'],far:'#0e1018',mid:'tomb',mc:'#181a28',gr:'#2c2e2a',gr2:'#383a34',moon:'#c8ccd8'}
];
for (let i = 0; i < AR.length; i += 1) if (DATA_EN.arenas[i]) AR[i].nEn = DATA_EN.arenas[i];

export function initArenas({ mul, RW, RH, FL, GR }) {
  AR.forEach((A,i)=>{const r=mul(i*991+7);A.fs=[];let x=-40;while(x<1020){const w=26+r()*54,h=30+r()*80;A.fs.push({x,w,h});x+=w+8+r()*40;}A.ms=[];x=-70;while(x<1150){A.ms.push({x,v:r()});x+=95+r()*70;}A.rb=[];for(let i2=0;i2<46;i2++)A.rb.push({x:r()*860,y:FL+4+((r()*26)|0),w:2+(r()*4|0),a:.08+r()*.16});A.stars=[];for(let i2=0;i2<42;i2++)A.stars.push({x:(r()*RW)|0,y:(4+r()*105)|0,p:r()*6.28,z:r()<.3?2:1});});// 30.09: звёзды с мерцанием
}
