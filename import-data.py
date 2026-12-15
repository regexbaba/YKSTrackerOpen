"""Refresh the 2018–26 snapshot after reviewing publisher table changes."""
from pathlib import Path
from urllib.request import urlopen
from bs4 import BeautifulSoup as B
urls={
 'alt2':'https://www.derecerehberim.com/tyt-konulari',
 'alt':'https://www.derecerehberim.com/ayt-konulari',
 'tyt':'https://www.rehberimsensin.com/tyt-konulari-ve-soru-dagilimlari',
 'ayt':'https://www.rehberimsensin.com/ayt-konulari-ve-soru-dagilimlari',
 'kim':'https://yks360.com.tr/cikmis-sorular-konu-dagilimi/tyt/kimya/'
}
def tables(f):
 cache=Path(f+'.tmp')
 if not cache.exists():
  with urlopen(urls[f],timeout=30) as response:
   cache.write_bytes(response.read())
 return [[[c.get_text(' ',strip=True) for c in r.select('th,td')] for r in t.select('tr')] for t in B(cache.read_bytes(),'html.parser').select('table')]

import json,functools
tables=functools.cache(tables)
data=[]
for exam,subjects in [('TYT','Türkçe Matematik Geometri Fizik Kimya Biyoloji Tarih Coğrafya Felsefe Din_Kültürü'),('AYT','Matematik Geometri Edebiyat Fizik Kimya Biyoloji Tarih Coğrafya Felsefe_Grubu Din_Kültürü')]:
 for i,subject in enumerate(subjects.split(),1):
  groups={}
  for year in range(2018,2027):
   f,j=('alt2' if exam=='TYT' else 'alt'),i
   if exam=='TYT':
    if i==8:f,j='tyt',7
    if i==5 and year==2025:f,j='kim',0
   else:
    if i==3 and year!=2026:f,j='ayt',0
    if i==8:f,j='ayt',2
    if i==10 and year==2021:f,j='ayt',9
   table=tables(f)[j]
   assert table[0][2027-year].startswith(str(year))
   for row in table[1:-1]:
    name=row[0].strip().replace(chr(8217),chr(39))
    if exam=='TYT' and subject=='Kimya' and name in ('Atomun Yapısı','Periyodik Tablo'):
     name='Atom ve Periyodik Sistem'
    name={'Edebî Sanatlar':'Edebi Sanatlar','Batı Edebiyatı Akımları':'Batı Edebiyat Akımları','Millî Edebiyat':'Milli Edebiyat','Servet-i Fünûn ve Fecr-i Âti Edebiyatı':'Servet-i Fünun Ve Fecr-i Ati Edebiyatı','Allah, İnsan İlişkisi':'Allah ve İnsan İlişkisi','Kur\'an\'da Bazı Kavramlar':"Kur'an'da Bazı Kavramlar"}.get(name,name)
    v=row[2027-year]
    assert v.isdigit() or v in {'–','––','·'}, (f,name,year,v)
    if v.isdigit() and int(v):groups.setdefault(name,[0]*9)[year-2018]+=int(v)
  for name,counts in groups.items():data.append(dict(exam=exam,subject=subject.replace('_',' '),name=name,counts=counts))
print(len(data))
for e,expected in [('TYT',120),('AYT',160)]:
 assert all(sum(x['counts'][y] for x in data if x['exam']==e)==expected for y in range(9))
json.dump(data,open('src/topics.json','w',encoding='utf8'),ensure_ascii=False,indent=1)
