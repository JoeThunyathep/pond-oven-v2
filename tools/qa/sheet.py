# uv run --with Pillow python sheet.py OUT.png HEIGHT a.png b.png … : puts screenshots side by side
import sys
from PIL import Image
o,h,f=sys.argv[1],int(sys.argv[2]),sys.argv[3:]; im=[Image.open(x).convert('RGB') for x in f]; im=[i.resize((round(i.width*h/i.height),h)) for i in im]
W=Image.new('RGB',(sum(i.width+10 for i in im),h),'white'); x=0
for i in im: W.paste(i,(x,0)); x+=i.width+10
W.save(o)
