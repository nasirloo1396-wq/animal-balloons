from pathlib import Path
import re, xml.etree.ElementTree as ET
from PIL import Image
root=Path('android/app')
gradle=root/'build.gradle'
s=gradle.read_text()
s,n1=re.subn(r'(?m)^([ \t]*versionCode\s+)(\d+)\s*$',r'\g<1>2',s)
s,n2=re.subn(r'(?m)^([ \t]*versionName\s+)["\'][^"\']+["\']\s*$',r'\g<1>"1.1.0"',s)
assert n1==n2==1, 'Android version fields not found'
gradle.write_text(s+'\n')
m=root/'src/main/AndroidManifest.xml';a='http://schemas.android.com/apk/res/android';t='http://schemas.android.com/tools'
ET.register_namespace('android',a);ET.register_namespace('tools',t)
tree=ET.parse(m);manifest=tree.getroot();app=manifest.find('application');assert app is not None
app.set('{'+a+'}allowBackup','false');app.set('{'+a+'}usesCleartextTraffic','false')
# Remove Internet permission, including any contributions from library manifests.
for el in list(manifest.findall('uses-permission')):
 if el.get('{'+a+'}name')=='android.permission.INTERNET':manifest.remove(el)
ET.SubElement(manifest,'uses-permission',{'{'+a+'}name':'android.permission.INTERNET','{'+t+'}node':'remove'})
tree.write(m,encoding='utf-8',xml_declaration=True)
res=root/'src/main/res';icon=Image.open('assets/icon.jpg').convert('RGB')
for density,size in {'mdpi':48,'hdpi':72,'xhdpi':96,'xxhdpi':144,'xxxhdpi':192}.items():
 folder=res/('mipmap-'+density);folder.mkdir(parents=True,exist_ok=True)
 scaled=icon.resize((size,size),Image.Resampling.LANCZOS)
 for name in ['ic_launcher','ic_launcher_round']:
  for ext in ['.webp','.png','.xml']:
   (folder/(name+ext)).unlink(missing_ok=True)
  scaled.save(folder/(name+'.png'))
# Adaptive icon safe-zone: central padded icon on matching blue background.
folder=res/'drawable-nodpi';folder.mkdir(exist_ok=True)
fg=Image.new('RGBA',(432,432),(0,0,0,0));size=282
fg.alpha_composite(icon.resize((size,size),Image.Resampling.LANCZOS).convert('RGBA'),((432-size)//2,(432-size)//2))
fg.save(folder/'nab_icon_foreground.png')
values=res/'values';values.mkdir(exist_ok=True);(values/'nab_icon_color.xml').write_text('<resources><color name="nab_icon_background">#03B8F4</color></resources>')
folder=res/'mipmap-anydpi-v26';folder.mkdir(exist_ok=True)
adaptive='<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android"><background android:drawable="@color/nab_icon_background"/><foreground android:drawable="@drawable/nab_icon_foreground"/></adaptive-icon>'
for name in ['ic_launcher','ic_launcher_round']:(folder/(name+'.xml')).write_text(adaptive)
print('Android 1.1.0 (2), icons and offline permission configured')
