"""Synthetic-only integration tests for optional document helpers."""
import hashlib, json, os, pathlib, subprocess, sys, tempfile, zipfile, importlib.util
REPO=pathlib.Path(__file__).resolve().parents[1]
CLI=REPO/'toolbox.js'
ENV={**os.environ,'RESEARCHFORGE_PYTHON':sys.executable,'PYTHONUTF8':'1'}
def invoke(code,*args):
    r=subprocess.run(['node',str(CLI),*map(str,args)],capture_output=True,encoding='utf-8',env=ENV,timeout=30)
    assert r.returncode==code,(r.returncode,r.stderr,r.stdout)
    return json.loads(r.stdout) if code!=2 else None
def zipwrite(path,files):
    with zipfile.ZipFile(path,'w') as z:
        for name,value in files.items():z.writestr(name,value)
def digest(p):return hashlib.sha256(p.read_bytes()).hexdigest()
W='http://schemas.openxmlformats.org/wordprocessingml/2006/main'
P='http://schemas.openxmlformats.org/presentationml/2006/main'
A='http://schemas.openxmlformats.org/drawingml/2006/main'
R='http://schemas.openxmlformats.org/officeDocument/2006/relationships'
PKG='http://schemas.openxmlformats.org/package/2006/relationships'
X='http://schemas.openxmlformats.org/spreadsheetml/2006/main'
with tempfile.TemporaryDirectory(prefix='rf-docs-') as temp:
    root=pathlib.Path(temp)
    def put(n,s): (root/n).write_text(s,encoding='utf-8')
    for text,value in [('Sensor reference 1.2e-3 mm',.0012),('Sensor reference -4.2E+2 mm',-420),('Sensor reference 5E−3 mm',.005),('Sensor reference 1,234.5 mm',1234.5),('Sensor reference −0.25 mm',-.25),('Sensor reference .25 mm',.25),('Sensor reference 42 mm',42)]:
        put('note.txt',text)
        report=invoke(0,'extract','scan',root,'Sensor','note.txt')
        assert [n['value'] for n in report['matches'][0]['numbers']]==[value],report
    for text in ['Sensor 1.2e--3 mm','Sensor 1,23 mm']:
        put('note.txt',text)
        assert not invoke(0,'extract','scan',root,'Sensor','note.txt')['matches'][0]['numbers']
    put('note.txt','Sensor 1e309 mm');invoke(2,'extract','scan',root,'Sensor','note.txt')
    print('PASS document 1 numeric exponent, grouping, signs and nonfinite rejection')
    put('note.txt','Sensor reference 1,234.5 mm')
    spec={'files':['note.txt'],'parameters':[{'id':'sensor','subjectPattern':'Sensor','requiredIn':['note.txt'],'units':['mm'],'datums':[{'datum':'reference','key':'r','pattern':'reference','expected':1234.5,'unit':'mm'}]}]}
    put('spec.json',json.dumps(spec));assert invoke(0,'extract','audit',root,'spec.json')['valid']
    spec['parameters'][0]['requiredIn'].append('absent.txt');put('spec.json',json.dumps(spec));assert invoke(1,'extract','audit',root,'spec.json')['notFoundCount']==1
    print('PASS document 2 scoped recipe and missing required occurrence')
    doc=f'<w:document xmlns:w="{W}"><w:body><w:p><w:r><w:t>Sensor 1.2e-3 mm</w:t></w:r></w:p><w:tbl><w:tr><w:tc><w:p><w:r><w:t>Sensor 2.5 mm</w:t></w:r></w:p></w:tc></w:tr></w:tbl></w:body></w:document>'
    comments=f'<w:comments xmlns:w="{W}"><w:comment w:id="0" w:author="Synthetic"><w:p><w:r><w:t>Sensor review</w:t></w:r></w:p></w:comment></w:comments>'
    zipwrite(root/'note.docx',{'word/document.xml':doc,'word/comments.xml':comments})
    slide=f'<p:sld xmlns:p="{P}" xmlns:a="{A}"><p:cSld><p:spTree><p:sp><p:nvSpPr><p:cNvPr id="2" name="Synthetic"/></p:nvSpPr><p:txBody><a:p><a:r><a:t>Sensor 3 mm</a:t></a:r></a:p></p:txBody></p:sp></p:spTree></p:cSld></p:sld>'
    notes=f'<p:notes xmlns:p="{P}" xmlns:a="{A}"><p:cSld><p:spTree><p:sp><p:txBody><a:p><a:r><a:t>Sensor notes 4 mm</a:t></a:r></a:p></p:txBody></p:sp></p:spTree></p:cSld></p:notes>'
    rels=f'<Relationships xmlns="{PKG}"><Relationship Id="r1" Type="{R}/notesSlide" Target="../notesSlides/notesSlide1.xml"/></Relationships>'
    parts={'ppt/slides/slide1.xml':slide,'ppt/slides/_rels/slide1.xml.rels':rels,'ppt/notesSlides/notesSlide1.xml':notes}
    zipwrite(root/'show.pptx',parts)
    workbook=f'<workbook xmlns="{X}" xmlns:r="{R}"><sheets><sheet name="Light" sheetId="1" r:id="r1"/></sheets></workbook>'
    sheet=f'<worksheet xmlns="{X}"><sheetData><row r="1"><c r="A1" t="inlineStr"><is><t>Sensor</t></is></c></row><row r="2"><c r="A2" t="inlineStr"><is><t>5 mm</t></is></c></row></sheetData></worksheet>'
    xlrels=f'<Relationships xmlns="{PKG}"><Relationship Id="r1" Type="{R}/worksheet" Target="worksheets/sheet1.xml"/></Relationships>'
    zipwrite(root/'data.xlsx',{'xl/workbook.xml':workbook,'xl/_rels/workbook.xml.rels':xlrels,'xl/worksheets/sheet1.xml':sheet})
    put('page.html','<p>Sensor 6 mm</p><script>const label="Sensor 7 mm";</script>');put('samples.csv','Sensor,other\n8 mm,value\n')
    names=['note.docx','show.pptx','data.xlsx','page.html','samples.csv']
    before={n:digest(root/n) for n in names}
    report=invoke(0,'extract','scan',root,'Sensor',*names)
    found={m['file'] for m in report['matches']}
    assert found==set(names),report
    assert any(m['locator']=='slide1#notes' for m in report['matches'])
    assert any(m['locator']=='table1.r1c1' for m in report['matches'])
    assert before=={n:digest(root/n) for n in names}
    print('PASS document 3 DOCX/PPTX/XLSX/HTML/CSV locations and read-only hashes')
    old=invoke(0,'doc-snapshot',root/'show.pptx')
    assert any(i['kind']=='notes' for i in old),old
    modified={**parts,'ppt/slides/slide1.xml':slide.replace('Sensor 3 mm','Sensor 4 mm')}
    zipwrite(root/'after.pptx',modified)
    new=invoke(0,'doc-snapshot',root/'after.pptx');put('contract.json',json.dumps({'before':old,'after':new,'allowed':[]}))
    check=invoke(1,'revision',root/'contract.json');assert any(v['page']=='slide1' for v in check['violations'])
    assert any(i['kind']=='comment' for i in invoke(0,'doc-snapshot',root/'note.docx'))
    print('PASS document 4 object snapshot and protected change detection')
    put('unknown.bin','Sensor 1 mm');invoke(2,'extract','scan',root,'Sensor','unknown.bin')
    invoke(2,'extract','scan',root,'Sensor','../outside.txt')
    zipwrite(root/'bad.docx',{'word/document.xml':'<!DOCTYPE x [<!ENTITY p "x">]><x>&p;</x>'})
    invoke(2,'extract','scan',root,'Sensor','bad.docx')
    print('PASS document 5 unsafe path, unsupported format and entity rejection')
    if importlib.util.find_spec('pypdf') or importlib.util.find_spec('pdfplumber'):
        stream=b'BT /F1 12 Tf 100 700 Td (Sensor 9 mm) Tj ET'
        objects=[b'<< /Type /Catalog /Pages 2 0 R >>',b'<< /Type /Pages /Kids [3 0 R] /Count 1 >>',b'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',b'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',b'<< /Length '+str(len(stream)).encode()+b' >>\nstream\n'+stream+b'\nendstream']
        data=b'%PDF-1.4\n';offsets=[]
        for i,obj in enumerate(objects,1):offsets.append(len(data));data+=f'{i} 0 obj\n'.encode()+obj+b'\nendobj\n'
        xref=len(data);data+=f'xref\n0 {len(objects)+1}\n0000000000 65535 f \n'.encode()
        for offset in offsets:data+=f'{offset:010d} 00000 n \n'.encode()
        data+=f'trailer\n<< /Size {len(objects)+1} /Root 1 0 R >>\nstartxref\n{xref}\n%%EOF\n'.encode()
        (root/'note.pdf').write_bytes(data)
        assert invoke(0,'extract','scan',root,'Sensor','note.pdf')['matches'][0]['locator'].startswith('page1#')
        print('PASS document 6 optional PDF text layer')
    else:print('SKIP document 6 PDF: optional dependency unavailable')

    # Exercise the optional extraction adapter through the unified Doctor, not just directly.
    put('doctor-note.txt','Sensor reference 1.2e-3 mm')
    recipe={'files':['doctor-note.txt'],'parameters':[{'id':'sensor','subjectPattern':'Sensor','requiredIn':['doctor-note.txt'],'units':['mm'],'datums':[{'datum':'reference','key':'a','pattern':'reference','expected':.0012,'unit':'mm'}]}]}
    put('doctor-spec.json',json.dumps(recipe))
    doctor={'version':1,'title':'Synthetic optional extraction','files':['doctor-note.txt','doctor-spec.json'],'checks':[{'id':'doc','kind':'extraction','inputs':{'spec':'doctor-spec.json'}}]}
    put('doctor-plan.json',json.dumps(doctor))
    assert invoke(0,'doctor','run',root,'doctor-plan.json')['checks'][0]['status']=='passed'
    doctor['files'].remove('doctor-note.txt');put('doctor-plan.json',json.dumps(doctor))
    invoke(2,'doctor','run',root,'doctor-plan.json')
    print('PASS document 7 Doctor extraction adapter and nested allowlist')
