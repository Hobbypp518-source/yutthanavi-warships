// The world's modern warships, one line each. Dimensions are approximate public figures.
// id | name | short | pennant | type | length m | beam m | tons | knots | layout
// Layout words: gN guns forward, G gun aft, s stealth gun, vCxR / wCxR launch cells fore / aft,
// b[cfso] bridge (classic, faceted, stealth, old), m[prlty] mast (pole, raked, lattice, tower, pyramid), D dome on mast,
// fN funnels, fw paired funnels, xN missile tubes amidships, X big tubes along the sides, a arm launcher, h hangar, p pad, cN close-in guns, dN domes
// Carriers: ski, cat, ang (angled deck), i2 two islands, jN aircraft, heli
export const NATIONS = {
  TH: ['ไทย'], US: ['สหรัฐฯ'], CN: ['จีน', 0x8f9aa1, 0x566058], RU: ['รัสเซีย', 0x737e85, 0x5e3b33], JP: ['ญี่ปุ่น', 0x717b81, 0x43484b], KR: ['เกาหลีใต้', 0x838e95], KP: ['เกาหลีเหนือ', 0x86918f, 0x5b3f36], IN: ['อินเดีย', 0x8b989d, 0x5a4a44], PK: ['ปากีสถาน'], GB: ['สหราชอาณาจักร', 0x8c959b, 0x4c5a54], FR: ['ฝรั่งเศส', 0x99a2a8], IT: ['อิตาลี', 0x929ca3, 0x5a5f62], DE: ['เยอรมนี', 0x88929a], ES: ['สเปน', 0x8b959c], NL: ['เนเธอร์แลนด์', 0x7d8a93], NO: ['นอร์เวย์', 0x79858a], DK: ['เดนมาร์ก', 0x747f84], SE: ['สวีเดน', 0x59645f, 0x3d4542], FI: ['ฟินแลนด์', 0x5d675f, 0x3f4640], GR: ['กรีซ', 0x8a99a5], TR: ['ตุรกี'], PT: ['โปรตุเกส'], PL: ['โปแลนด์'], RO: ['โรมาเนีย'], SG: ['สิงคโปร์', 0x7a858b], ID: ['อินโดนีเซีย', 0x8c969c, 0x4d5b50], MY: ['มาเลเซีย', 0x818f97], VN: ['เวียดนาม', 0x7e8d95, 0x5c3f37], PH: ['ฟิลิปปินส์'], MM: ['เมียนมา'], BN: ['บรูไน'], BD: ['บังกลาเทศ'], TW: ['ไต้หวัน', 0x858f95], AU: ['ออสเตรเลีย', 0x7c8689], NZ: ['นิวซีแลนด์'], CA: ['แคนาดา', 0x808d90], BR: ['บราซิล'], AR: ['อาร์เจนตินา'], CL: ['ชิลี'], PE: ['เปรู'], MX: ['เม็กซิโก'], ZA: ['แอฟริกาใต้'], EG: ['อียิปต์'], DZ: ['แอลจีเรีย'], MA: ['โมร็อกโก'], IL: ['อิสราเอล'], IR: ['อิหร่าน', 0x8b9694, 0x55605a], AE: ['สหรัฐอาหรับฯ', 0x9c9f99], SA: ['ซาอุดีอาระเบีย', 0x979e9d], QA: ['กาตาร์', 0x979e9d], OM: ['โอมาน', 0x979e9d], UA: ['ยูเครน']
};
export const TYPES = { PC: 'เรือเร็วโจมตี', K: 'คอร์เวต', FF: 'ฟริเกต', DD: 'พิฆาต', CG: 'ลาดตระเวน', BB: 'ประจัญบาน', CV: 'บรรทุกเครื่องบิน', LH: 'ยกพลขึ้นบก', SS: 'ดำน้ำ' };
const DATA = {
  TH: `naresuan|HTMS Naresuan|Naresuan|421|FF|120|13|2985|32|g1 v4x2 bo ml f1 x4 h p c2 d1
chaophraya|HTMS Chao Phraya|Chao Phraya|455|FF|103|11.3|1924|30|g1 bo mp f1 x4 G c4
phutthayotfa|HTMS Phutthayotfa Chulalok|Phutthayotfa|461|FF|133|14.3|4260|27|g1 a bo mt f1 h p c1
rattanakosin|HTMS Rattanakosin|Rattanakosin|441|K|76.8|9.6|960|26|g1 bo mp f1 x4 c1 d1
khirirat|HTMS Khamronsin|Khamronsin|531|K|62|8.2|630|25|g1 bo mp f1 c1
tapi|HTMS Tapi|Tapi|431|K|84.5|9.8|1172|20|g1 bo ml f1 c1
pattani|HTMS Pattani|Pattani|511|K|95.5|11.8|1460|25|g1 bc mp f1 p c1
krabi|HTMS Krabi|Krabi|551|K|90.5|13.5|1969|23|g1 bc mp f1 x4 p c1
ratcharit|HTMS Ratcharit|Ratcharit|321|PC|49.8|7.5|270|37|g1 bo mp x4 c1
chakri|HTMS Chakri Naruebet|Chakri Naruebet|911|CV|182.6|22.5|11486|26|ski j6 heli
angthong|HTMS Ang Thong|Ang Thong|791|LH|141|21|7600|17|g1 bc mt f1 h p c2
chang|HTMS Chang|Chang|792|LH|210|28|25000|25|bs mt fw h p c4 d2`,
  US: `burke3|USS Jack H. Lucas|Jack H. Lucas|125|DD|155|20|9700|31|g1 v8x4 c1 bf mr f2 w8x8 h p
tico|USS Ticonderoga|Ticonderoga|47|CG|173|16.8|9800|32|g1 v8x8 bf ml f2 x8 h p w8x8 G c2 d2
zumwalt|USS Zumwalt|Zumwalt|1000|DD|186|24.6|15700|33|zum
freedom|USS Freedom|Freedom|1|FF|118|17.6|3500|45|g1 s bs mt fw h p c1 d1
independence|USS Independence|Independence|2|FF|128|16|3100|44|g1 s bs mt fw h p c1 tri d2
constellation|USS Constellation|Constellation|62|FF|151|19.7|7300|26|g1 s v8x4 bs mt f1 x8 h p c1 d2
perry|USS Oliver Hazard Perry|O. H. Perry|7|FF|136|13.7|4100|29|a bo ml f1 h p c1 d1
spruance|USS Spruance|Spruance|963|DD|172|16.8|8000|32|g1 v8x8 bo ml f2 x4 h p G c2
kidd|USS Kidd|Kidd|993|DD|172|16.8|9800|33|g1 a bo ml f2 x4 h p G c2 d1
knox|USS Knox|Knox|1052|FF|133|14.3|4200|27|g1 a bo mt f1 h p c1
virginiacgn|USS Virginia (CGN-38)|Virginia CGN|38|CG|179|19.2|11000|30|g1 a bo ml x8 G p c2 d2
california|USS California|California|36|CG|179|18.6|10500|30|g1 a bo ml x8 G p c2 d1
longbeach|USS Long Beach|Long Beach|9|CG|220|21.8|15500|30|a bf mp x8 p c2 d1
bainbridge|USS Leahy|Leahy|16|CG|162|16.8|7800|32|a bo ml f2 x8 p c2 d1
farragut|USS Farragut|Farragut|37|DD|156|16|6100|33|g1 a bo ml f2 x4 p
adams|USS Charles F. Adams|C. F. Adams|2|DD|133|14.3|4500|33|g1 bo ml f2 a G x2
iowa|USS Iowa|Iowa|61|BB|270|33|57500|33|bb
nimitz|USS Nimitz|Nimitz|68|CV|333|41|100000|31|cat ang j22
ford|USS Gerald R. Ford|Gerald R. Ford|78|CV|337|41|100000|30|cat ang aft j24
enterprise|USS Enterprise|Enterprise|65|CV|342|40.5|93000|33|cat ang j20
kittyhawk|USS Kitty Hawk|Kitty Hawk|63|CV|326|39.5|83000|33|cat ang j20
midway|USS Midway|Midway|41|CV|305|37|64000|33|cat ang j16
wasp|USS Wasp|Wasp|1|LH|257|32|40500|22|flat j10 heli
america|USS America|America|6|LH|257|32.3|45000|22|flat j14 heli
sanantonio|USS San Antonio|San Antonio|17|LH|208|32|25000|22|bs mt fw h p c2 mt2
cyclone|USS Cyclone|Cyclone|1|PC|55|7.6|331|35|bo mp c2
ohio|USS Ohio (SSGN)|Ohio|726|SS|170|12.8|18700|25|vls
losangeles|USS Los Angeles|Los Angeles|688|SS|110|10|6900|32|
virginia|USS Virginia (SSN-774)|Virginia|774|SS|115|10.4|7900|32|
seawolf|USS Seawolf|Seawolf|21|SS|108|12.2|9100|35|`,
  CN: `kunming|Type 052D Kunming|Kunming|172|DD|157|17.2|7500|30|g1 s v8x4 c1 bf mt f1 d2 x0 w8x4 h p
lanzhou|Type 052C Lanzhou|Lanzhou|170|DD|155|17|7000|29|g1 v6x6 c1 bf mt f1 x4 d1 h p
shenyang|Type 051C Shenyang|Shenyang|115|DD|155|17|7100|30|g1 v4x2 bc mp f2 x4 d2 w4x4 p c2
guangzhou|Type 052B Guangzhou|Guangzhou|168|DD|155|17|6500|30|g1 a bc mp f1 x8 d2 a2 h p c2
harbin|Type 052 Harbin|Harbin|112|DD|144|16|4800|31|g1 a bo mp f1 x8 h p c2 d1
hangzhou|Type 956E Hangzhou|Hangzhou|136|DD|156|17.3|7900|32|g1 X bo mt f1 G p c4 d3
jinan|Type 051 Luda|Luda|105|DD|132|12.8|3670|32|g1 bo ml f2 x8 G c2
xuzhou|Type 054A Xuzhou|Xuzhou|530|FF|134|16|4050|27|g1 s v8x4 bs mt x4 f1 h p c2 d3
luohe|Type 054B Luohe|Luohe|545|FF|147|18|6000|30|g1 s v8x4 bs my x4 f1 h p c2 d1
maanshan|Type 054 Ma'anshan|Ma'anshan|525|FF|134|16|3900|27|g1 a bs mt x4 f1 h p c4 d1
jiaxing|Type 053H3 Jiaxing|Jiaxing|521|FF|112|12.4|2400|28|g1 a bo mp f1 x4 h p c2
bengbu|Type 056 Bengbu|Bengbu|582|K|89|11.1|1500|25|g1 s bs mt x2 f1 p c1 d1
houbei|Type 022 Houbei|Houbei|2208|PC|42.6|12.2|220|36|bs mp x4 c1 cat2
liaoning|Liaoning|Liaoning|16|CV|305|35|60000|32|ski ang j18
shandong|Shandong|Shandong|17|CV|305|35.5|66000|31|ski ang j20
fujian|Fujian|Fujian|18|CV|316|39|80000|31|cat ang j24
hainan|Type 075 Hainan|Hainan|31|LH|237|33|36000|23|flat j10 heli
sichuan|Type 076 Sichuan|Sichuan|51|LH|252|36|45000|23|flat i2 j14 heli
kunlunshan|Type 071 Kunlun Shan|Kunlun Shan|998|LH|210|28|25000|25|g1 bs mt fw h p c4 d2
yuan|Type 039A Yuan|Yuan|330|SS|77.6|8.4|3600|20|
shang|Type 093 Shang|Shang|407|SS|110|11|7000|30|
jin|Type 094 Jin|Jin|411|SS|135|12.5|11000|22|vls hump`,
  RU: `slava|Varyag (Slava class)|Varyag|011|CG|186|20.8|11500|32|g1 X bo ml f1 d3 w4x8 h p c4
sovremenny|Sovremenny|Sovremenny|434|DD|156|17.3|7900|33|g1 a X bo mt f1 G p c4 d3
udaloy|Marshal Shaposhnikov|Shaposhnikov|543|DD|163|19.3|7600|35|g2 bo ml f2 X w4x2 h p c4
chabanenko|Admiral Chabanenko|Chabanenko|650|DD|163|19.3|8900|30|g1 bo ml f2 X w4x4 h p c2
kashin|Smetlivy (Kashin class)|Smetlivy|810|DD|144|15.8|4400|35|g1 a bo ml f2 x4 a2 G p
kara|Kerch (Kara class)|Kerch|713|CG|173|18.5|9700|32|a bo ml X f1 d2 a2 h p c4
gorshkov|Admiral Gorshkov|Gorshkov|454|FF|135|16.4|5400|29|g1 s v4x8 bs my f1 v8x2 h p c2
grigorovich|Admiral Grigorovich|Grigorovich|745|FF|125|15.2|4035|30|g1 v4x6 v4x2 bs mt f1 d1 h p c2
neustrashimy|Neustrashimy|Neustrashimy|772|FF|129|15.6|4400|30|g1 v4x8 bo mp f2 x4 h p c2
krivak|Ladny (Krivak class)|Ladny|801|FF|123|14.2|3500|32|X a bo ml f1 G c2
steregushchiy|Steregushchiy|Steregushchiy|530|K|104.5|13|2200|27|g1 s v4x3 bs mt f1 x4 h p c2
gremyashchiy|Gremyashchiy|Gremyashchiy|337|K|106|13|2500|27|g1 s v4x4 bs my f1 v4x2 h p c2
tatarstan|Tatarstan (Gepard class)|Tatarstan|691|FF|102|13.1|1930|28|g1 bo mp x4 f1 c2 d1
buyanm|Grad Sviyazhsk (Buyan-M)|Buyan-M|021|K|74|11|949|26|g1 s bs mt v4x2 c1
karakurt|Mytishchi (Karakurt class)|Karakurt|567|K|67|11|870|30|g1 s bs my v4x2 c1
tarantul|R-60 (Tarantul class)|Tarantul|955|PC|56|10.2|493|42|g1 bo mp x2 c2 d1
nanuchka|Zyb (Nanuchka class)|Nanuchka|560|PC|59|12.6|660|32|X bo mp G c1 d1
bora|Bora|Bora|615|K|65.6|17.2|1050|55|g1 bo mp x4 c2 cat2 d1
grisha|MPK-Grisha|Grisha|199|K|71|9.8|1030|34|a bo mp f1 G c1
bykov|Vasily Bykov|Vasily Bykov|368|K|94|14|1700|30|g1 s bs mt h p
papanin|Ivan Papanin|Ivan Papanin|300|K|114|20|8500|18|g1 s bs mt f1 h p
kuznetsov|Admiral Kuznetsov|Kuznetsov|063|CV|305|35|58600|29|ski ang j16
ivangren|Ivan Gren|Ivan Gren|010|LH|120|16.5|6600|18|g1 bo mp f1 h p c2
ropucha|Ropucha class|Ropucha|158|LH|112|15|4080|18|g1 bo ml f1 G
kilo|Kilo class|Kilo|237|SS|74|9.9|3000|20|
lada|Sankt Peterburg (Lada class)|Lada|585|SS|66.8|7.1|1765|21|
akula|Gepard (Akula class)|Akula|335|SS|110|13.6|12700|33|pod
yasen|Severodvinsk (Yasen class)|Yasen|560|SS|130|13|13800|31|vls
oscar|Omsk (Oscar II)|Oscar II|186|SS|155|18.2|19400|32|vls wide
borei|Yuri Dolgoruky (Borei class)|Borei|535|SS|170|13.5|24000|29|vls hump
typhoon|Dmitriy Donskoi (Typhoon)|Typhoon|208|SS|175|23|48000|27|vls wide mid`,
  JP: `kongo|JS Kongo|Kongo|173|DD|161|21|9500|30|g1 v8x4 c1 bf ml f2 x4 w8x8 p c1
atago|JS Atago|Atago|177|DD|165|21|10000|30|g1 s v8x8 c1 bf mt f2 x4 w8x4 h p c1
maya|JS Maya|Maya|179|DD|170|21|10250|30|g1 s v8x8 c1 bf mt f2 x4 w8x4 h p c1
akizuki|JS Akizuki|Akizuki|115|DD|151|18.3|6800|30|g1 v8x4 c1 bf mp f2 x4 h p c1
asahi|JS Asahi|Asahi|119|DD|151|18.3|6800|30|g1 v8x4 c1 bf mp f2 x4 h p c1 d1
takanami|JS Takanami|Takanami|110|DD|151|17.4|6300|30|g1 v8x4 c1 bc ml f2 x4 h p c1
murasame|JS Murasame|Murasame|101|DD|151|17.4|6100|30|g1 v8x2 c1 bc ml f2 x4 v8x2 h p c1
hatakaze|JS Hatakaze|Hatakaze|171|DD|150|16.4|5900|30|a g1 bo ml f1 x4 G p c2
shirane|JS Shirane|Shirane|143|DD|159|17.5|7500|32|g2 a bo ml f2 h p c2
asagiri|JS Asagiri|Asagiri|151|DD|137|14.6|4900|30|g1 a bo ml f2 x4 h p c2
hatsuyuki|JS Hatsuyuki|Hatsuyuki|122|DD|130|13.6|4000|30|g1 a bo ml f1 x4 h p c2
abukuma|JS Abukuma|Abukuma|229|FF|109|13.4|2550|27|g1 bo ml f2 a x4 c1
mogami|JS Mogami|Mogami|1|FF|133|16.3|5500|30|g1 s v8x2 bs my f1 x4 h p c1
hyuga|JS Hyuga|Hyuga|181|CV|197|30|19000|30|flat j7 heli
izumo|JS Izumo|Izumo|183|CV|248|34|26000|30|flat j12 heli
osumi|JS Osumi|Osumi|4001|LH|178|25.8|14000|22|flat j5 heli
hayabusa|JS Hayabusa|Hayabusa|824|PC|50|8.4|240|44|g1 bs mp x4 c1
soryu|JS Soryu|Soryu|501|SS|84|9.1|4200|20|
taigei|JS Taigei|Taigei|513|SS|84|9.1|4300|20|`,
  KR: `sejong|ROKS Sejong the Great|Sejong|991|DD|166|21.4|11000|30|g1 v8x6 c1 bf mt f2 x8 w8x10 h p c1
jeongjo|ROKS Jeongjo the Great|Jeongjo|995|DD|170|21|12000|30|g1 s v8x6 c1 bf mt f2 x4 w8x6 h p c1
chungmugong|ROKS Chungmugong Yi Sun-sin|Yi Sun-sin|975|DD|150|17.4|5520|30|g1 v8x4 c1 bs mp f2 x4 h p c1 d2
gwanggaeto|ROKS Gwanggaeto the Great|Gwanggaeto|971|DD|135|14.2|3900|30|g1 bc mp f1 v8x2 x4 h p c2
incheon|ROKS Incheon|Incheon|811|FF|114|14|3250|30|g1 bs mt f1 x4 h p c1
daegu|ROKS Daegu|Daegu|818|FF|122|14|3600|30|g1 v8x2 bs mt f1 x4 h p c1
chungnam|ROKS Chungnam|Chungnam|828|FF|129|14.8|4300|30|g1 s v8x2 bs my f1 x4 h p c1
pohang|ROKS Cheonan (Pohang class)|Pohang|772|K|88|10|1220|32|g1 bo mp f1 G c2 x2
yoonyoungha|ROKS Yoon Youngha|Yoon Youngha|711|PC|63|9|570|40|g1 s bs mt x4 c1
dokdo|ROKS Dokdo|Dokdo|6111|LH|199|29|18800|23|flat j6 heli
dosan|ROKS Dosan Ahn Changho|Dosan|083|SS|83.5|9.6|3750|20|vls`,
  KP: `choehyon|Choe Hyon|Choe Hyon|51|DD|144|16|5000|30|g1 s v8x4 c1 bf my f1 x8 w6x6 p`,
  IN: `kolkata|INS Kolkata|Kolkata|63|DD|163|17.4|7500|30|g1 v4x4 v4x4 bs mt f2 d1 h p c4
visakhapatnam|INS Visakhapatnam|Visakhapatnam|66|DD|163|17.4|7400|30|g1 v4x4 v4x4 bs mt f2 d1 h p c4
delhi|INS Delhi|Delhi|61|DD|163|17|6200|28|g1 a bo ml X f2 d2 a2 h p c4
rajput|INS Rajput|Rajput|51|DD|147|15.8|4970|35|g1 a bo ml X f2 a2 h p c2
shivalik|INS Shivalik|Shivalik|47|FF|142|16.9|6200|32|g1 s a v4x2 bs mt f1 d2 h p c2
nilgiri|INS Nilgiri|Nilgiri|33|FF|149|17.8|6670|28|g1 s v4x4 bs mt f1 v4x2 h p c2
talwar|INS Talwar|Talwar|40|FF|125|15.2|4035|30|g1 a v4x2 bs mp f1 d1 h p c2
brahmaputra|INS Brahmaputra|Brahmaputra|31|FF|126|14.5|3850|30|g1 x8 bo ml f1 d1 h p c2
kamorta|INS Kamorta|Kamorta|28|K|109|13.4|3300|25|g1 s bs mt f1 h p c2
khukri|INS Khukri|Khukri|49|K|91|10.5|1350|25|g1 x2 bo mp f1 p c2 d1
veer|INS Veer|Veer|40|PC|56|10.5|455|36|g1 bo mp x2 c2
vikramaditya|INS Vikramaditya|Vikramaditya|33|CV|283|31|45400|30|ski ang j14
vikrant|INS Vikrant|Vikrant|11|CV|262|32|43000|28|ski ang j16
jalashwa|INS Jalashwa|Jalashwa|41|LH|173|32|17500|20|bo ml f2 p c2
kalvari|INS Kalvari|Kalvari|21|SS|67.5|6.2|1775|20|
arihant|INS Arihant|Arihant|2|SS|111|11|6000|24|vls hump`,
  PK: `tughril|PNS Tughril|Tughril|261|FF|134|16|4050|27|g1 s v8x4 bs mt x4 f1 h p c2 d3
zulfiquar|PNS Zulfiquar|Zulfiquar|251|FF|123|13.8|3140|29|g1 a bc mp f1 x4 h p c2
babur|PNS Babur|Babur|280|K|108|14.8|2900|26|g1 v4x4 bs mt f1 x4 h p c1`,
  GB: `daring|HMS Daring|Daring|32|DD|152|21.2|8500|32|g1 v8x6 bs mt D f1 x4 d1 h p c2 mt2
glasgow|HMS Glasgow (Type 26)|Glasgow|88|FF|150|20.8|8000|27|g1 v8x3 v8x3 bs my f1 h p c2
venturer|HMS Venturer (Type 31)|Venturer|12|FF|139|19.8|5700|28|g1 s bs mt f1 v8x4 h p c2 mt2
norfolk|HMS Norfolk (Type 23)|Norfolk|230|FF|133|16.1|4900|28|g1 v8x4 x4 bc mt D f1 h p c2 d1
cornwall|HMS Cornwall (Type 22)|Cornwall|99|FF|148|14.8|5300|30|g1 a bo mp x8 f1 d1 a2 h p c1
sheffield|HMS Sheffield (Type 42)|Sheffield|80|DD|125|14.3|4100|30|g1 a bo mp D f1 h p c2 d1
bristol|HMS Bristol|Bristol|23|DD|154|16.8|7100|28|g1 bo mp f1 fw d1 a2 p
leander|HMS Leander|Leander|109|FF|113|12.5|2960|28|g1 bo mp f1 h p c1
amazon|HMS Amazon (Type 21)|Amazon|169|FF|117|12.7|3250|32|g1 x4 bo mp f1 h p c1
forth|HMS Forth|Forth|222|K|90|13|2000|24|bs mp fw p c1
queenelizabeth|HMS Queen Elizabeth|Queen Elizabeth|08|CV|284|39|65000|27|ski i2 j20
invincible|HMS Invincible|Invincible|05|CV|210|27.5|22000|28|ski j9 heli
ocean|HMS Ocean|Ocean|12|LH|203|28.5|21500|18|flat j8 heli
albion|HMS Albion|Albion|14|LH|176|28.9|19500|18|bs mt f1 p c2 mt2
astute|HMS Astute|Astute|119|SS|97|11.3|7800|30|
trafalgar|HMS Trafalgar|Trafalgar|107|SS|85|9.8|5300|30|
vanguard|HMS Vanguard|Vanguard|28|SS|150|12.8|15900|25|vls hump`,
  FR: `forbin|FS Forbin (Horizon)|Forbin|620|DD|153|20.3|7050|29|g2 s v8x6 bs mt D f2 x4 mt2 h p c1
aquitaine|FS Aquitaine (FREMM)|Aquitaine|650|FF|142|20|6000|27|g1 s v8x4 bs mt D x4 f1 h p c1
ronarch|FS Amiral Ronarc'h (FDI)|Ronarc'h|660|FF|122|17.7|4500|27|g1 s v8x4 bs my x4 f1 h p c1
lafayette|FS La Fayette|La Fayette|710|FF|125|15.4|3600|25|g1 s bs mt x4 f1 h p c1
floreal|FS Floréal|Floréal|730|FF|93.5|14|2950|20|g1 bc mp fw h p c1
cassard|FS Cassard|Cassard|614|DD|139|14|4700|29|g1 bo mp D f1 x4 a2 h p c1
leygues|FS Georges Leygues|G. Leygues|640|DD|139|14|4500|30|g1 bo mp f1 x4 a2 h p c1
tourville|FS Tourville|Tourville|610|DD|153|15.8|6100|32|g2 bo mp D f1 x4 a2 h p c1
estienne|FS D'Estienne d'Orves|D'Estienne|781|K|80|10.3|1250|24|g1 bo mp f1 x2 c1
cdg|FS Charles de Gaulle|C. de Gaulle|91|CV|261|31.5|42500|27|cat ang fwd j18
clemenceau|FS Clemenceau|Clemenceau|98|CV|265|31.7|32800|32|cat ang j14
mistral|FS Mistral|Mistral|9013|LH|199|28|21300|19|flat j7 heli
suffren|FS Suffren|Suffren|635|SS|99.5|8.8|5300|25|
rubis|FS Rubis|Rubis|601|SS|73.6|7.6|2600|25|
triomphant|FS Le Triomphant|Triomphant|616|SS|138|12.5|14300|25|vls hump`,
  IT: `doria|ITS Andrea Doria|Andrea Doria|553|DD|153|20.3|7050|29|g2 s v8x6 bs mt D f2 x4 mt2 h p G c1
bergamini|ITS Carlo Bergamini|Bergamini|590|FF|144|19.7|6700|27|g1 s v8x4 bs mt D x4 f1 h p c2
thaon|ITS Thaon di Revel|Thaon di Revel|430|FF|143|16.5|6200|32|g1 s v8x2 bs my f2 x4 h p c1
delapenne|ITS Luigi Durand de la Penne|De la Penne|560|DD|148|16.1|5400|31|g1 a bo ml f2 x4 d2 a2 h p c2
maestrale|ITS Maestrale|Maestrale|570|FF|123|12.9|3040|33|g1 a bo mp f1 x2 h p c2 d1
lupo|ITS Lupo|Lupo|564|FF|113|11.3|2500|35|g1 bo mp f1 x4 a2 h p c2
minerva|ITS Minerva|Minerva|551|K|87|10.5|1285|25|g1 bo mp f1 a2 c1
comandanti|ITS Cigala Fulgosi|Fulgosi|490|K|88.6|12.2|1520|26|g1 s bs mt f1 h p
sparviero|ITS Sparviero|Sparviero|420|PC|23|7|63|46|g1 bo mp x1
garibaldi|ITS Giuseppe Garibaldi|Garibaldi|551|CV|180|24|13850|30|ski j8 heli
cavour|ITS Cavour|Cavour|550|CV|244|29.5|28000|28|ski j12
trieste|ITS Trieste|Trieste|9890|LH|245|32|38000|25|ski i2 j12 heli
sangiorgio|ITS San Giorgio|San Giorgio|9892|LH|133|20.5|8000|21|flat j4 heli
todaro|ITS Salvatore Todaro|Todaro|526|SS|56|7|1830|20|`,
  DE: `sachsen|FGS Sachsen|Sachsen|219|FF|143|17.4|5800|29|g1 v8x4 c1 bs my f2 x4 mt2 h p c1
baden|FGS Baden-Württemberg|Baden-Württ.|222|FF|150|18.8|7200|26|g1 s c1 bs mt f1 x4 mt2 h p c1
brandenburg|FGS Brandenburg|Brandenburg|215|FF|139|16.7|3600|29|g1 v8x2 c1 bc mp f1 x4 h p c1 mt2
bremen|FGS Bremen|Bremen|207|FF|130|14.6|3680|30|g1 a x4 bo mp f1 h p c2 d1
luetjens|FGS Lütjens|Lütjens|185|DD|134|14.3|4500|33|g1 bo mp f2 a2 G c2
braunschweig|FGS Braunschweig|Braunschweig|260|K|89|13.3|1840|26|g1 s c1 bs mt f1 x2 p c1
gepardde|FGS Gepard|Gepard S71|6121|PC|57.6|7.8|390|40|g1 bo mp x4 c1 d1
type212|U-31 (Type 212A)|Type 212A|181|SS|57|7|1830|20|
type209|Type 209|Type 209|209|SS|61|6.2|1500|22|`,
  ES: `bazan|SPS Álvaro de Bazán|Álvaro de Bazán|101|FF|147|18.6|6400|28|g1 v8x6 bf mt f2 x4 h p c1 d1
bonifaz|SPS Bonifaz (F-110)|Bonifaz|111|FF|145|18.6|6100|26|g1 v8x2 bs my f1 x4 h p c1
santamaria|SPS Santa María|Santa María|81|FF|138|14.3|4100|29|a bo ml f1 h p c1 d1
descubierta|SPS Descubierta|Descubierta|31|K|89|10.4|1480|25|g1 bo mp fw x4 a2 c2
meteoro|SPS Meteoro|Meteoro|41|K|94|14.2|2860|20|g1 bs mt f1 h p
juancarlos|SPS Juan Carlos I|Juan Carlos I|61|LH|231|30|26000|21|ski j12 heli
asturias|SPS Príncipe de Asturias|P. de Asturias|11|CV|196|24.3|16700|26|ski j9 heli
galicia|SPS Galicia|Galicia|51|LH|160|25|13800|20|bc mp fw h p c2
isaacperal|SPS Isaac Peral|Isaac Peral|81|SS|80.8|7.3|3000|19|`,
  NL: `zevenprovincien|HNLMS De Zeven Provinciën|Zeven Provinciën|802|FF|144|18.8|6050|30|g1 v8x5 c1 bs my D f2 x4 h p c1
doorman|HNLMS Karel Doorman|Karel Doorman|827|FF|122|14.4|3320|30|g1 bc mp f1 x4 d1 h p c1
kortenaer|HNLMS Kortenaer|Kortenaer|807|FF|130|14.6|3630|30|g1 a bo mp f1 x4 h p c1 d1
holland|HNLMS Holland|Holland|840|K|108|16|3750|21|g1 bs my fw h p c1
rotterdam|HNLMS Rotterdam|Rotterdam|800|LH|166|25|12750|19|bs mt fw h p c2
walrus|HNLMS Walrus|Walrus|802|SS|67.7|8.4|2800|21|`,
  NO: `nansen|HNoMS Fridtjof Nansen|F. Nansen|310|FF|134|16.8|5290|27|g1 v8x2 bf mt f1 x4 h p c1
skjold|HNoMS Skjold|Skjold|960|PC|47.5|13.5|274|60|g1 s bs mt x2 cat2
storm|HNoMS Hauk|Hauk|986|PC|36.5|6.2|150|34|bo mp x3 c1
svalbard|NoCGV Svalbard|Svalbard|303|K|104|19|6375|18|g1 bc mp f1 h p`,
  DK: `huitfeldt|HDMS Iver Huitfeldt|Iver Huitfeldt|361|FF|139|19.8|6645|30|g2 s bs mt D v8x4 x8 f1 mt2 h p c1
absalon|HDMS Absalon|Absalon|341|FF|137|19.5|6300|24|g1 bs mt x8 f1 h p c2
thetis|HDMS Thetis|Thetis|357|K|112|14.4|3500|21|g1 bc mp f1 h p`,
  SE: `visby|HSwMS Visby|Visby|31|K|73|10.4|640|35|g1 s bs mt x2 p
goteborg|HSwMS Göteborg|Göteborg|21|K|57|8|420|30|g1 bs mp x4 c1
gotland|HSwMS Gotland|Gotland|19|SS|60.4|6.2|1600|20|`,
  FI: `hamina|FNS Hamina|Hamina|80|PC|51|8.5|250|32|g1 s bs mt x2
pohjanmaa|FNS Pohjanmaa|Pohjanmaa|10|K|117|16|4300|26|g1 s v8x2 bs my f1 x4 h p c1`,
  GR: `hydra|HS Hydra (MEKO 200HN)|Hydra|452|FF|117|14.8|3350|31|g1 bc mp x4 fw v8x2 h p c2
kimon|HS Kimon|Kimon|601|FF|122|17.7|4500|27|g1 s v8x4 bs my x4 f1 h p c1
roussen|HS Roussen|Roussen|67|PC|62|9.5|668|34|g1 bs mt x4 c1`,
  TR: `istanbul|TCG İstanbul|İstanbul|515|FF|113|14.4|3100|29|g1 s bs mt f1 x8 v8x2 h p c1
heybeliada|TCG Heybeliada (Ada class)|Heybeliada|511|K|99.5|14.4|2400|29|g1 s bs mt f1 x4 h p c1
barbaros|TCG Barbaros|Barbaros|244|FF|118|14.8|3380|32|g1 bc mp x4 fw v8x2 h p c3
gabya|TCG Gaziantep (G class)|Gaziantep|490|FF|138|13.7|4100|29|a v8x1 bo ml f1 h p c1 d1
kilic|TCG Kılıç|Kılıç|330|PC|62|8.3|552|40|g1 bs mp x4 c1
anadolu|TCG Anadolu|Anadolu|400|LH|231|30|27400|21|ski j12 heli
reis|TCG Pirireis|Pirireis|330|SS|67.6|6.3|2010|20|`,
  PT: `vascodagama|NRP Vasco da Gama|Vasco da Gama|330|FF|116|14.8|3200|32|g1 bc mp x4 fw a2 h p c1`,
  PL: `orkan|ORP Orkan|Orkan|421|PC|49|8.7|369|38|g1 bo mp x4 c1
slazak|ORP Ślązak|Ślązak|241|K|95|13.5|2150|30|g1 s bs mt f1 p c2`,
  RO: `marasesti|ROS Mărășești|Mărășești|111|FF|145|14.8|5790|27|g2 bo ml f1 X h p c2
regeleferdinand|ROS Regele Ferdinand|Regele Ferdinand|221|FF|148|14.8|5300|30|g1 bo mp f1 h p d1`,
  SG: `formidable|RSS Formidable|Formidable|68|FF|115|16.3|3200|27|g1 s v8x4 bs mt D x8 f1 h p
victory|RSS Victory|Victory|88|K|62|8.5|595|37|g1 v8x2 bc mt x4 c1
independencesg|RSS Independence|Independence LMV|15|K|80|12|1250|27|g1 s bs my f1 p c1
endurance|RSS Endurance|Endurance|207|LH|141|21|8500|20|g1 bc mt fw h p c1
fearless|RSS Fearless|Fearless|94|PC|55|8.6|500|36|g1 bs mp c1
invinciblesg|RSS Invincible (Type 218SG)|Invincible 218SG|218|SS|70|6.3|2200|18|`,
  ID: `martadinata|KRI R.E. Martadinata|Martadinata|331|FF|105|14.2|2365|28|g1 s bs mt x4 f1 v6x2 h p c1
diponegoro|KRI Diponegoro|Diponegoro|365|K|91|13|1700|28|g1 bs mt x2 f1 p a
bungtomo|KRI Bung Tomo|Bung Tomo|357|K|89|12.8|1940|30|g1 v8x2 bs mt x4 f1 p c2
ahmadyani|KRI Ahmad Yani|Ahmad Yani|351|FF|113|12.5|2850|28|g1 bo mp f1 x4 h p c2
brawijaya|KRI Brawijaya|Brawijaya|320|FF|143|16.5|6200|32|g1 s v8x2 bs my f2 x4 h p c1
sampari|KRI Sampari|Sampari|628|PC|60|8.1|460|28|g1 bs mp x4 c1
fatahillah|KRI Fatahillah|Fatahillah|361|K|84|11.1|1450|30|g1 bo mp f1 x4 c2
makassar|KRI Makassar|Makassar|590|LH|122|22|11400|15|g1 bc mp fw h p
nagapasa|KRI Nagapasa|Nagapasa|403|SS|61|6.3|1400|21|`,
  MY: `lekiu|KD Lekiu|Lekiu|30|FF|106|12.8|2270|28|g1 v8x2 bs mt x4 f1 h p c2
maharajalela|KD Maharaja Lela|Maharaja Lela|2501|FF|111|16|3100|28|g1 s v8x2 bs mt x4 f1 h p c2
kasturi|KD Kasturi|Kasturi|25|K|98|11.5|1850|28|g1 bo mp f1 x4 p c2
kedah|KD Kedah|Kedah|171|K|91|12.9|1850|22|g1 bs mt f1 h p c1
laksamana|KD Laksamana Hang Nadim|Laksamana|134|K|62|9.3|675|36|g1 bo mp x3 a2 c1
tunku|KD Tunku Abdul Rahman|Tunku|1|SS|67.5|6.2|1712|20|`,
  VN: `dinhtienhoang|VPNS Đinh Tiên Hoàng|Đinh Tiên Hoàng|011|FF|102|13.1|2100|28|g1 s bs mt x4 f1 p c2 d1
molniya|VPNS Molniya|Molniya VN|377|PC|56|10.2|500|38|g1 bo mp x4 c2 d1
hanoi|VPNS Hà Nội|Hà Nội|182|SS|74|9.9|3100|20|`,
  PH: `joserizal|BRP Jose Rizal|Jose Rizal|150|FF|107.5|13.8|2600|25|g1 s v8x1 bs mt x4 f1 h p c1
miguelmalvar|BRP Miguel Malvar|Miguel Malvar|06|FF|118|15|3200|25|g1 s v8x2 bs my x4 f1 h p c1
delpilar|BRP Gregorio del Pilar|G. del Pilar|15|FF|115|13|3250|28|g1 bo mp fw h p c1
tarlac|BRP Tarlac|Tarlac|601|LH|123|21.8|11583|16|bc mp fw h p`,
  MM: `kyansittha|UMS Kyan Sittha|Kyan Sittha|12|FF|108|13.5|3000|30|g1 bs mt x4 f1 h p c2
aungzeya|UMS Aung Zeya|Aung Zeya|11|FF|108|13.5|2500|30|g1 bo mp x4 f1 h p c2 d1`,
  BN: `darussalam|KDB Darussalam|Darussalam|06|K|80|13|1625|22|g1 bs mt f1 x2 p c1`,
  BD: `bangabandhu|BNS Bangabandhu|Bangabandhu|25|FF|104|12.5|2370|25|g1 bo mp f1 x2 h p c2 d1`,
  TW: `keelung|ROCS Kee Lung|Kee Lung|1801|DD|172|16.8|9800|33|g1 a bo ml f2 x4 h p G c2 d1
kangding|ROCS Kang Ding|Kang Ding|1202|FF|125|15.4|3600|25|g1 a bs mt x4 f1 h p c2
chengkung|ROCS Cheng Kung|Cheng Kung|1101|FF|138|13.7|4100|29|a bo ml x4 f1 h p c1 d1
tuochiang|ROCS Tuo Chiang|Tuo Chiang|618|K|60.4|14|600|43|g1 s bs mt x8 c1 cat2
yushan|ROCS Yu Shan|Yu Shan|1401|LH|153|23|10600|21|g1 bs mt fw h p c2 d1
haikun|ROCS Hai Kun|Hai Kun|711|SS|70|8|2500|17|`,
  AU: `hobart|HMAS Hobart|Hobart|39|DD|147|18.6|7000|28|g1 v8x6 bf mt f2 x4 h p c1 d2
anzac|HMAS Anzac|Anzac|150|FF|118|14.8|3600|27|g1 bc my x4 fw v8x1 h p
adelaide|HMAS Adelaide (FFG)|Adelaide FFG|01|FF|138|13.7|4100|29|a v8x1 bo ml f1 h p c1 d1
arafura|HMAS Arafura|Arafura|203|K|80|13|1640|20|bs mt f1 p c1
armidale|HMAS Armidale|Armidale|83|PC|56.8|9.7|300|25|bs mp c1
canberra|HMAS Canberra|Canberra|02|LH|231|30|27500|20|ski j9 heli
collins|HMAS Collins|Collins|73|SS|77.4|7.8|3400|20|`,
  NZ: `tekaha|HMNZS Te Kaha|Te Kaha|77|FF|118|14.8|3600|27|g1 v4x5 bc mt fw h p c1
otago|HMNZS Otago|Otago|148|K|85|14|1900|22|bc mp f1 h p`,
  CA: `halifax|HMCS Halifax|Halifax|330|FF|134|16.4|4770|30|g1 bc mp x4 f1 v4x2 h p c1 mt2
iroquois|HMCS Iroquois|Iroquois|280|DD|130|15.2|5100|29|v8x4 g1 bo ml f1 h p c1
dewolf|HMCS Harry DeWolf|Harry DeWolf|430|K|103|19|6615|17|g1 bc mp f1 h p`,
  BR: `tamandare|Tamandaré|Tamandaré|200|FF|107|16|3500|25|g1 v4x3 bs my x4 f1 h p c1
niteroi|Niterói|Niterói|40|FF|129|13.5|3700|30|g1 bo mp f1 x4 a2 h p c2
barroso|Barroso|Barroso|34|K|103|11.4|2400|27|g1 bo mp f1 x4 h p c1
riachuelo|Riachuelo|Riachuelo|40|SS|71.6|6.2|1870|20|`,
  AR: `almirantebrown|ARA Almirante Brown|Almirante Brown|10|DD|126|15|3360|30|g1 bo mp x4 fw a2 h p c2 d1
espora|ARA Espora|Espora|41|K|91|11|1790|27|g1 bo mp x2 f1 G h p c1
bouchard|ARA Bouchard|Bouchard|51|K|87|13.6|1650|21|bs mt fw h p`,
  CL: `cochrane|CNS Almirante Cochrane|A. Cochrane|05|FF|133|16.1|4900|28|g1 v8x4 x4 bc mt D f1 h p c2
latorre|CNS Capitán Prat|Capitán Prat|11|FF|138|13.7|4100|29|a v8x1 bo ml f1 h p c1 d1
piloto|CNS Piloto Pardo|Piloto Pardo|81|K|80.6|13|1728|21|g1 bc mp f1 h p`,
  PE: `aguirre|BAP Almirante Grau (Lupo)|Almirante Grau|51|FF|113|11.3|2500|35|g1 bo mp f1 x4 a2 h p c2`,
  MX: `reformador|ARM Benito Juárez|Benito Juárez|101|FF|107|14|2570|28|g1 s bs mt x4 f1 h p a2 c1
oaxaca|ARM Oaxaca|Oaxaca|161|K|86|10.5|1680|20|g1 bc mp f1 h p`,
  ZA: `amatola|SAS Amatola|Amatola|145|FF|121|16.3|3700|28|g1 s bs mt x4 v8x2 h p c1`,
  EG: `elfateh|ENS El Fateh (Gowind)|El Fateh|971|K|102|16|2600|25|g1 s v8x2 bs mt x4 f1 h p c2
ezzat|ENS S. Ezzat|S. Ezzat|682|PC|62|10|600|41|g1 bs mt x4 c1 a2
nasser|ENS Gamal Abdel Nasser|Gamal A. Nasser|1010|LH|199|28|21300|19|flat j9 heli`,
  DZ: `erradii|Erradii (MEKO A-200)|Erradii|910|FF|121|16.3|3700|29|g1 s v8x4 bs mt x8 h p c1
kalaat|Kalaat Béni Abbès|K. Béni Abbès|474|LH|143|21.5|9000|20|g1 bs mt f1 v8x2 p c2`,
  MA: `mohammed6|Mohammed VI|Mohammed VI|701|FF|142|20|6000|27|g1 s v8x2 bs mt D x4 f1 h p
tarik|Tarik Ben Ziyad (Sigma)|Tarik|613|K|105|13|2300|27|g1 v6x2 bs mt x2 f1 h p`,
  IL: `magen|INS Magen (Sa'ar 6)|Sa'ar 6|80|K|90|13.5|1900|26|g1 s v8x2 bs my x8 f1 v8x4 h p c2
eilat|INS Eilat (Sa'ar 5)|Sa'ar 5|501|K|85.6|11.9|1275|33|c1 bs mt x4 f1 v8x4 h p
hetz|INS Hetz (Sa'ar 4.5)|Sa'ar 4.5|63|PC|61.7|7.6|498|34|c1 bo mt x4 v8x2 G
dolphin|INS Dolphin|Dolphin|1|SS|57.3|6.8|1900|20|`,
  IR: `jamaran|IRIS Jamaran|Jamaran|76|FF|94|11.1|1500|30|g1 bo mp x2 f1 a2 p c1
dena|IRIS Dena|Dena|75|FF|95|11.1|1500|30|g1 bo mp x2 f1 a2 p c1
alvand|IRIS Alvand|Alvand|71|FF|94.5|11.1|1540|30|g1 bo mp f1 x2 a2 c1
soleimani|IRGCN Shahid Soleimani|S. Soleimani|313|K|67|18|600|32|c1 bs mt v6x2 x4 p cat2
zagros|IRIS Zagros|Zagros|7|K|103|11.5|1700|28|g1 bo mp f1 x2 p c1
fateh|IRIS Fateh|Fateh|920|SS|48|4.7|593|14|`,
  AE: `baynunah|Baynunah|Baynunah|171|K|71.3|11|915|32|g1 s bs mt x4 h p v4x2
abudhabi|Abu Dhabi|Abu Dhabi|191|K|88|12.2|1650|25|g1 s bs mt f1 x4 h p`,
  SA: `alriyadh|HMS Al Riyadh|Al Riyadh|812|FF|133|17.2|4650|25|g1 s v8x2 bs mt x4 f1 h p
aljubail|HMS Al Jubail (Avante 2200)|Al Jubail|828|K|104|14|2470|27|g1 s v8x2 bs mt x4 f1 h p c1
badr|HMS Badr|Badr|612|K|75|9.6|1038|30|g1 bo mp f1 x4 c1 d1`,
  QA: `alzubarah|Al Zubarah|Al Zubarah|101|K|107|14.7|3250|28|g1 s v8x2 bs my x4 f1 h p c1
alfulk|Al Fulk|Al Fulk|141|LH|143|21.5|9000|20|g1 bs my f1 v8x2 p c2`,
  OM: `alshamikh|Al Shamikh (Khareef)|Al Shamikh|40|K|99|14.6|2660|28|g1 s v6x2 bs mt x4 f1 h p c2`,
  UA: `mazepa|Hetman Ivan Mazepa|Ivan Mazepa|211|K|99.5|14.4|2400|29|g1 s v8x2 bs mt f1 x4 h p c1
sahaidachny|Hetman Sahaidachny|Sahaidachny|130|FF|123|14.2|3510|32|g1 a bo ml f1 h p c2`
};

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// Smaller hulls turn and reload faster; bigger ones carry more armour.
export function stats(c) {
  const k = clamp(Math.log(c.tons / 250) / Math.log(400), 0, 1), o = (c.lay || '').split(' '), has = w => o.includes(w), ss = c.type == 'SS', cv = has('flat') || has('ski') || has('cat'), v = o.find(w => /^[vw]\d/.test(w));
  const arms = c.arms || (ss ? [0, 1, 4] : cv ? [0, 1, 3, 5] : has('bb') || has('zum') ? [0, 1, 2, 3, ...(has('zum') ? [5] : [])] : [0, ...(v || c.tons > 900 ? [1] : []), ...(o.some(w => /^g\d|^G$/.test(w)) ? [2] : []), 3, ...(['K', 'FF', 'DD', 'CG'].includes(c.type) && c.tons > 700 ? [4] : []), ...(has('p') ? [5] : [])]);
  const dps = [2600, 1970, 2060, 2000, 1700, cv ? 1500 : 480], sum = arms.reduce((a, i) => a + dps[i], 0), n = clamp(Math.pow(10800 / sum, .6), 1, 1.7);
  const cells = o.filter(w => /^[vw]\d/.test(w)).reduce((a, w) => { const [x, y] = w.slice(1).split('x'); return a + x * y; }, 0);
  return { free: clamp(1.6 + c.L * .034, 2, 7.8), rise: clamp(c.L * .024, 1, 4.6), draft: clamp(c.B * .34, 1.8, 10), hp: Math.round((215 + 330 * Math.pow(k, 1.15)) * (ss ? .8 : 1)) * 1000, turn: clamp(1.5 - c.L / 260, .55, 1.4), reload: .84 + k * .34, atk: n * (.88 + k * .24), aa: ss ? .3 : clamp(.72 + cells / 110 + (o.filter(w => /^c\d/.test(w)).length ? .12 : 0), .7, 1.35), ...c, knots: clamp(c.knots, 22, 40), kn: c.knots, arms, cv, sub: ss };
}
export const FLEET = {};
for (const n in DATA) for (const l of DATA[n].split('\n')) { const [id, name, short, number, type, L, B, tons, knots, lay] = l.split('|'); FLEET[id] = { name, short, number, type, nat: n, L: +L, B: +B, tons: +tons, knots: +knots, lay }; }
