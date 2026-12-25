// Dựng file Excel theo mẫu S1a-HKD (Thông tư 152/2025/TT-BTC).
async function buildBook(ExcelJS, {kind, rows, period, info}) {
  const wb=new ExcelJS.Workbook(), ws=wb.addWorksheet(kind==='thu'?'S1a-HKD':'Chi tiêu',{pageSetup:{paperSize:9,orientation:'portrait',fitToPage:true,fitToWidth:1,fitToHeight:0,horizontalCentered:true,margins:{left:.5,right:.4,top:.5,bottom:.5,header:.2,footer:.2}}});
  ws.columns=[{width:14},{width:54},{width:34}];
  const font=(o={})=>({name:'Times New Roman',size:12,...o}), thin={style:'thin'}, box={top:thin,left:thin,bottom:thin,right:thin};
  const put=(a,v,o={},al={})=>{const c=ws.getCell(a);c.value=v;c.font=font(o);c.alignment={vertical:'middle',wrapText:true,...al};return c};
  const C={horizontal:'center'}, dots='..............................';
  [['HỘ, CÁ NHÂN KINH DOANH: ',info.name],['Mã số thuế: ',info.tax],['Địa chỉ: ',info.addr]].forEach(([l,v],i)=>{ws.mergeCells(`A${i+1}:B${i+1}`);put(`A${i+1}`,l+(v||dots),{bold:true});ws.getRow(i+1).height=v&&(l+v).length>58?34:18});
  if(kind==='thu'){put('C1','Mẫu số S1a-HKD',{bold:true},C);ws.mergeCells('C2:C4');put('C2','(Kèm theo Thông tư số 152/2025/TT-BTC ngày 31 tháng 12 năm 2025 của Bộ trưởng Bộ Tài chính)',{size:11},C);ws.getRow(4).height=18}
  else put('C1','Sổ theo dõi nội bộ',{italic:true},C);
  const line=(n,v,o)=>{ws.mergeCells(`A${n}:C${n}`);put(`A${n}`,v,o,C);ws.getRow(n).height=20};
  line(6,kind==='thu'?'SỔ CHI TIẾT DOANH THU BÁN HÀNG HÓA, DỊCH VỤ':'SỔ CHI TIẾT CÁC KHOẢN CHI TIÊU',{bold:true,size:14});
  line(7,'Địa điểm kinh doanh: '+(info.place||dots)); line(8,'Kỳ kê khai: '+period);
  ['Ngày tháng','Giao dịch','Số tiền'].forEach((t,i)=>{put('ABC'[i]+10,t,{bold:true},C).border=box;put('ABC'[i]+11,'AB1'[i]==='1'?1:'AB'[i],{bold:true},C).border=box});
  const n=Math.max(rows.length,18), first=12;
  for(let i=0;i<n;i++){const r=rows[i],y=first+i;
    const a=put('A'+y,r?new Date(r.date+'T00:00:00Z'):null,{},C);a.numFmt='dd/mm/yyyy';a.border=box;
    put('B'+y,r?r.desc:null).border=box;
    const c=put('C'+y,r?r.amount:null,{},{horizontal:'right'});c.numFmt='#,##0 "₫"';c.border=box;
    ws.getRow(y).height=r?Math.max(1,Math.ceil(r.desc.length/50))*17+4:21}
  const t=first+n, sum=rows.reduce((s,r)=>s+r.amount,0);
  ws.mergeCells(`A${t}:B${t}`);put('A'+t,'Tổng cộng',{bold:true},C).border=box;ws.getCell('B'+t).border=box;
  const c=put('C'+t,rows.length?{formula:`SUM(C${first}:C${t-1})`,result:sum}:null,{bold:true},{horizontal:'right'});c.numFmt='#,##0 "₫"';c.border=box;ws.getRow(t).height=22;
  put('C'+(t+2),'Ngày ... tháng ... năm ...',{},C);put('C'+(t+3),'NGƯỜI ĐẠI DIỆN HỘ KINH DOANH/ CÁ NHÂN KINH DOANH',{bold:true},C);ws.getRow(t+3).height=50;put('C'+(t+4),'(Ký, họ tên, đóng dấu)',{},C);
  ws.pageSetup.printTitlesRow='10:11';
  return wb.xlsx.writeBuffer();
}
if (typeof module!=='undefined') module.exports=buildBook;
