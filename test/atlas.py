from PIL import Image
import glob,math
f=sorted(glob.glob('/tmp/cells/*.png'));n=len(f);W,H=256,96;R=math.ceil(n/16)
o=Image.new('RGBA',(W*16,H*R))
for i,x in enumerate(f):o.paste(Image.open(x).convert('RGBA').resize((W,H),Image.LANCZOS),((i%16)*W,(i//16)*H))
o.save('/home/user/warships/site/img/fleet.webp',quality=82,alpha_quality=85,method=5)
bg=Image.new('RGB',o.size,(52,70,88));bg.paste(o,(0,0),o)
for k in range(3):bg.crop((0,k*768,2048,min((k+1)*768,o.size[1]))).save(f'/tmp/cells/v{k}a.jpg');bg.crop((2048,k*768,4096,min((k+1)*768,o.size[1]))).save(f'/tmp/cells/v{k}b.jpg')
print(n,o.size)
