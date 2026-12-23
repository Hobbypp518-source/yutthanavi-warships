import sys
from PIL import Image
f=sys.argv[2:];im=[Image.open(x).convert('RGB') for x in f];w,h=im[0].size
o=Image.new('RGB',(w*2,h*((len(im)+1)//2)))
for i,x in enumerate(im):o.paste(x,((i%2)*w,(i//2)*h))
o.save(sys.argv[1])
