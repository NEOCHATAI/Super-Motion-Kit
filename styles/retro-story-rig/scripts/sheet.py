"""contact sheet of the jpgs in a folder, labelled with the file name"""
import sys,glob,os
from PIL import Image,ImageDraw,ImageFont
d=sys.argv[1];cols=int(sys.argv[2]) if len(sys.argv)>2 else 5;cw=int(sys.argv[3]) if len(sys.argv)>3 else 288
fr=sorted(glob.glob(d+'/t*.jpg'));ch=int(cw*16/9);rows=(len(fr)+cols-1)//cols
sh=Image.new('RGB',(cols*cw,rows*ch),(0,0,0));dr=ImageDraw.Draw(sh);F=ImageFont.load_default()
for i,f in enumerate(fr):
    im=Image.open(f).resize((cw,ch));x,y=(i%cols)*cw,(i//cols)*ch;sh.paste(im,(x,y))
    dr.rectangle([x,y,x+64,y+22],fill=(0,0,0));dr.text((x+3,y+2),os.path.basename(f)[1:-4],font=F,fill=(255,255,0))
sh.save(d+'/sheet.jpg',quality=88)
