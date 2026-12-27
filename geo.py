import json,os
from shapely.geometry import shape,mapping,Point
from shapely.ops import unary_union
W=os.path.expanduser('~/w');D=W+'/dl/'
L=lambda n:json.load(open(D+n))['features']
def rnd(o,n):
  if isinstance(o,(list,tuple)):
    return round(o[0],n),round(o[1],n) if not isinstance(o[0],(list,tuple)) else None if False else round(o[1],n)
def polys(g,tol,n,mina=0):
  g=g.simplify(tol);ps=[g] if g.geom_type=='Polygon' else [p for p in getattr(g,'geoms',[]) if p.geom_type=='Polygon']
  big=max([p.area for p in ps] or [0]);out=[]
  for p in ps:
    if p.area<mina and p.area<big:continue
    out.append([[round(v,n) for v in xy] for xy in p.exterior.coords])
    for h in p.interiors:
      if h.length>1.5:out.append([[round(v,n) for v in xy] for xy in h.coords])
  return out
def lines(g,tol,n):
  g=g.simplify(tol);ls=[g] if g.geom_type=='LineString' else list(g.geoms)
  return [[[round(v,n) for v in xy] for xy in l.coords] for l in ls]
C=[]
for f in L('ne_swe.json'):
  p=f['properties']
  if p['ADMIN']=='Antarctica':continue
  C+=polys(shape(f['geometry']).buffer(0),.04,2,.012)
lk=L('landskap.json')
sweden=unary_union([shape(f['geometry']).buffer(0) for f in L('ne_swe.json') if f['properties']['ADM0_A3']=='SWE'])
LS={}
for f in lk:
  g=shape(f['geometry']).buffer(0);LS[f['properties']['landskap']]=g
S={k:polys(g.intersection(sweden.buffer(.02)),.012,3,.004) for k,g in LS.items()}
lakes=[]
for f in L('ne_10m_lakes.json'):
  p=f['properties']
  if p['scalerank']<=2 or (p.get('name') or '') in('Vättern','Mälaren','Hjälmaren','Vattern','Malaren'):lakes+=polys(shape(f['geometry']).buffer(0),.03,2,.05)
T={}
def add(name,kind,view,geoms,line=False):
  T[name]={'k':kind,'v':view,('l' if line else 'p'):geoms}
sea={'Svarta havet':'europa','Bengaliska viken':'asien','Sydkinesiska havet':'asien','Arabiska havet':'asien','Karibiska havet':'nordamerika','Mexikanska golfen':'nordamerika','Hudson Bay':'nordamerika','Kaspiska havet':'asien','Röda havet':'afrika','Persiska viken':'asien','Norska havet':'europa','Biscayabukten':'europa','Östersjön':'europa','Barents hav':'europa','Nordsjön':'europa','Irländska sjön':'europa','Gula havet':'asien','Tasmanhavet':'oceanien','Korallhavet':'oceanien','Japanska havet':'asien','Berings hav':'varlden','Adriatiska havet':'europa','Tyrrenska havet':'europa','Engelska kanalen':'europa','Bottniska viken':'europa','Adenviken':'afrika','Moçambiquekanalen':'afrika','Guineabukten':'afrika','Medelhavet':'europa','Indiska oceanen':'varlden','Norra ishavet':'varlden','Egeiska havet':'europa'}
mt={'Alperna':'europa','Pyrenéerna':'europa','Karpaterna':'europa','Apenninerna':'europa','Skanderna':'europa','Kaukasus':'europa','Uralbergen':'asien','Himalaya':'asien','Hindukush':'asien','Zagros':'asien','Altaj':'asien','Tianshan':'asien','Atlasbergen':'afrika','Drakensberg':'afrika','Anderna':'sydamerika','Klippiga bergen':'nordamerika','Appalacherna':'nordamerika','Great Dividing Range':'oceanien','Balkanbergen':'europa'}
ds={'Sahara':'afrika','Kalahariöknen':'afrika','Namiböknen':'afrika','Gobiöknen':'asien','Atacamaöknen':'sydamerika','Rub al-Khali':'asien'}
isl={'Madagaskar':'afrika','Borneo':'asien','Sumatra':'asien','Java':'asien','Sri Lanka':'asien','Tasmania':'oceanien','Nya Guinea':'oceanien','Sicilien':'europa','Sardinien':'europa','Korsika':'europa','Hokkaido':'asien','Eldslandet':'sydamerika','Sachalin':'asien','Kreta':'europa'}
def grab(fs,m,kind):
  acc={}
  for f in fs:
    p=f['properties'];n=p.get('name_sv') or p.get('NAME_SV') or p.get('NAME') or p.get('name')
    if n in m:acc.setdefault(n,[]).append(shape(f['geometry']).buffer(0))
  for n,g in acc.items():add(n,kind,m[n],polys(unary_union(g),.12 if kind!='o' else .04,2,.02))
  print(kind,'missing',set(m)-set(acc))
grab(L('ne_10m_geography_marine_polys.json'),sea,'hav')
R=L('ne_10m_geography_regions_polys.json')
grab(R,mt,'berg');grab(R,ds,'oken');grab(R,isl,'o')
rv={'Nilen':('afrika',['Nile','Albert Nile','Victoria Nile','Bahr el Jebel','El Bahr el Abyad']),'Amazonfloden':('sydamerika',['Amazonas','Marañón']),'Donau':('europa',['Donau','Danube','Duna','Dunaj','Dunav','Dunărea']),'Rhen':('europa',['Rhein','Rhin','Rhine','Waal']),'Volga':('europa',['Volga']),'Ganges':('asien',['Ganges']),'Indus':('asien',['Indus']),'Mekong':('asien',['Mekong','Lancang']),'Yangtze':('asien',['Yangtze','Chang Jiang','Jinsha']),'Gula floden':('asien',['Huang']),'Mississippi':('nordamerika',['Mississippi']),'Rio Grande':('nordamerika',['Rio Grande']),'Kongofloden':('afrika',['Congo','Lualaba']),'Niger':('afrika',['Niger']),'Zambezi':('afrika',['Zambezi']),'Eufrat':('asien',['Euphrates','Al Furat','Firat']),'Tigris':('asien',['Tigris','Dicle']),'Seine':('europa',['Seine']),'Loire':('europa',['Loire']),'Elbe':('europa',['Elbe','Labe']),'Oder':('europa',['Oder','Odra']),'Wisła':('europa',['Vistula','Wisła']),'Dnepr':('europa',['Dnipro','Dnepre',"Dnepr"]),'Lena':('asien',['Lena']),'Ob':('asien',['Ob']),'Orinoco':('sydamerika',['Orinoco']),'Yukon':('nordamerika',['Yukon']),'Murray':('oceanien',['Murray']),'Ebro':('europa',['Ebro']),'Tajo':('europa',['Tajo','Tejo'])}
rf=L('ne_10m_rivers_lake_centerlines.json')
for n,(v,ns) in rv.items():
  gs=[shape(f['geometry']) for f in rf if f['properties'].get('name') in ns and f['geometry']]
  if not gs:print('no river',n);continue
  add(n,'flod',v,sum([lines(g,.05,2) for g in gs],[]),True)
print('river ends',{n:(T[n]['l'][0][0],T[n]['l'][-1][-1]) for n in rv if n in T})
P=L('ne_10m_populated_places.json')
cap={};
for f in P:
  p=f['properties']
  if p['FEATURECLA']=='Admin-0 capital':cap.setdefault(p['ISO_A2'],(p['NAME_SV'] or p['NAME'],[round(p['LONGITUDE'],3),round(p['LATITUDE'],3)]))
city={}
for f in P:
  p=f['properties']
  if p['ADM0NAME']=='Sweden':
    pt=Point(p['LONGITUDE'],p['LATITUDE']);l=[k for k,g in LS.items() if g.contains(pt)] or [min(LS,key=lambda k:LS[k].distance(pt))]
    city[p['NAME'].replace('Vannersborg','Vänersborg')]={'xy':[round(pt.x,3),round(pt.y,3)],'l':l[0]}
print(city);os.makedirs(W+'/app/docs',exist_ok=True)
json.dump({'c':C,'s':S,'lakes':lakes},open(W+'/app/geo.json','w'),separators=(',',':'),ensure_ascii=False)
json.dump({'T':T,'cap':cap,'city':city},open(W+'/app/targets.json','w'),separators=(',',':'),ensure_ascii=False)
print({f:os.path.getsize(f) for f in(W+'/app/geo.json',W+'/app/targets.json')},len(cap))
