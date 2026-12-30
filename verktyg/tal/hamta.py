import tarfile,urllib.request,sys,os,re,json,subprocess,io
from concurrent.futures import ThreadPoolExecutor
B='https://storage.googleapis.com/xtreme_translations/FLEURS102/'
L='af_za am_et ar_eg az_az be_by bg_bg bn_in ca_es cmn_hans_cn cs_cz cy_gb da_dk de_de el_gr es_419 et_ee fa_ir fi_fi fil_ph fr_fr ga_ie gl_es ha_ng he_il hi_in hr_hr hu_hu hy_am id_id ig_ng is_is it_it ja_jp ka_ge kea_cv kk_kz km_kh ko_kr lb_lu ln_cd lo_la lt_lt lv_lv mi_nz mk_mk ml_in mn_mn mt_mt my_mm nb_no ne_np nl_nl om_et pa_in pl_pl ps_af pt_br ro_ro ru_ru si_lk sk_sk sl_si so_so sr_rs sw_ke ta_in te_in tg_tj th_th tr_tr uk_ua ur_pk uz_uz vi_vn wo_sn xh_za yo_ng yue_hant_hk zu_za ckb_iq'.split()
os.makedirs('wav',exist_ok=True)
SV={}
for l in open('sv_se/dev.tsv'):
  p=l.rstrip('\n').split('\t');SV[p[0]]=p[2]
def ren(s):return not re.search(r'(?<![.!?:"”] )(?<!^)\b[A-ZÅÄÖ]',s) and not re.search(r'\d',s) and len(s)<150
OK={k for k,v in SV.items() if ren(v)}
def one(c):
  if os.path.exists(f'wav/{c}.json'):return c,'fanns'
  for t in range(3):
    try:
      r=urllib.request.urlopen(B+c+'.tar.gz',timeout=60);T=tarfile.open(fileobj=r,mode='r|gz');M={};got=[];n=0
      for m in T:
        if m.name.endswith('dev.tsv'):
          for l in T.extractfile(m).read().decode().split('\n'):
            p=l.split('\t')
            if len(p)>6:M[p[1]]=p
        elif m.name.endswith('.wav'):
          n+=1;p=M.get(os.path.basename(m.name))
          if not p or p[0] not in OK or p[0] in [g[0] for g in got]:
            if n>260:break
            continue
          d=int(p[5])/16000
          if not 4.5<=d<=13:continue
          g=[x[4] for x in got].count(p[6])
          if g>=2 and n<150:continue
          i=len(got)+1;open(f'wav/{c}-{i}.wav','wb').write(T.extractfile(m).read());got.append([p[0],p[2],SV[p[0]],d,p[6]])
          if len(got)==3:break
      json.dump(got,open(f'wav/{c}.json','w'),ensure_ascii=False);return c,len(got),n
    except Exception as e:err=str(e)
  return c,'FEL',err
print(len(SV),len(OK))
with ThreadPoolExecutor(6) as x:
  for r in x.map(one,sys.argv[1:] or L):print(*r,flush=True)
