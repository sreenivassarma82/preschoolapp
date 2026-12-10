'use strict';
const BlankAdmissionForm=(()=>{
 async function pdf(){if(TeacherProfile.teacher()||TeacherProfile.atLogin())throw Error('Only the administrator can download admission forms.');const W=1240,H=1754,c=document.createElement('canvas');c.width=W;c.height=H;const ctx=c.getContext('2d');if(!ctx)throw Error('PDF rendering is unavailable.');const logo=await new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>reject(Error('Could not load the school logo. Refresh online and retry.'));im.src='assets/little-wings-logo.jpg';});ctx.fillStyle='#fff';ctx.fillRect(0,0,W,H);ctx.fillStyle='#111';
 const text=(value,x,y,size=20,bold=false)=>{ctx.font=`${bold?'bold ':''}${size}px Arial`;ctx.fillStyle='#111';ctx.fillText(value,x,y);};
 const line=(x,y,width)=>{ctx.strokeStyle='#777';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+width,y);ctx.stroke();};
 const field=(label,x,y,width)=>{text(label,x,y,19);line(x,y+42,width);};
 const section=(label,y)=>{ctx.fillStyle='#eef7e8';ctx.fillRect(70,y-24,1100,32);text(label,80,y,20,true);};
 const check=(label,x,y)=>{ctx.strokeStyle='#444';ctx.strokeRect(x,y-14,14,14);text(label,x+22,y,19);};
 const wrap=(value,y,size=17,width=1100)=>{ctx.font=size+'px Arial';let row='';for(const word of value.split(' ')){if(ctx.measureText(row+' '+word).width>width&&row){text(row,70,y,size);y+=23;row=word;}else row+=(row?' ':'')+word;}if(row)text(row,70,y,size);return y+23;};
 ctx.drawImage(logo,465,14,310,310*logo.naturalHeight/logo.naturalWidth);ctx.textAlign='center';text('ADMISSION FORM',W/2,213,30,true);ctx.textAlign='left';
 text('Select branch:',70,255,20,true);let x=235,y=255;for(const branch of data.branches.filter(b=>!b.archived)){ctx.font='19px Arial';const width=ctx.measureText(branch.name).width+55;if(x+width>1170){x=235;y+=27;}check(branch.name,x,y);x+=width;}
 // Bound the printable header; full branch names can also be handwritten if a school has many branches.
 if(y>282)throw Error('Too many branch names for the one-page form. Use a shorter branch list before printing.');
 field('Academic year:',70,315,480);field('Admission no. (office use):',635,315,535);section('STUDENT DETAILS',405);
 ctx.strokeStyle='#777';ctx.strokeRect(1010,425,160,210);text('PHOTO',1050,530,18);
 field('Surname:',70,450,280);field('First name:',380,450,280);field('Middle name:',690,450,280);
 field('Date of birth:',70,535,360);text('Gender:',480,535,19);check('Male',590,535);check('Female',730,535);
 text('Class applied for:',70,620,19);x=280;for(const grade of classes){check(grade,x,620);x+=170;}
 field('Admission date:',70,680,480);field('Blood group (optional):',635,680,535);section('PARENTS & CONTACT DETAILS',770);
 field('Father’s full name:',70,815,520);field('Mother’s full name:',650,815,520);
 field('Mobile number:',70,910,520);field('Other contact number (optional):',650,910,520);
 field('Residential address:',70,1000,1100);line(70,1102,1100);section('FEES & INSTALLMENT REFERENCE',1155);
 field('Annual school fee:',70,1200,330);field('Discount:',445,1200,300);field('Net school fee:',790,1200,380);
 text('Installment scheme:',70,1290,19);check('3 installments',290,1290);check('Monthly',530,1290);text('Fixed monthly amount:',750,1290,18);line(950,1300,220);
 field('Installment 1:',70,1340,330);field('Installment 2:',445,1340,330);field('Installment 3:',820,1340,350);

 text('Installments are for reference only. Collections may be of any amount.',70,1420,17);section('ACKNOWLEDGMENT',1470);
 text('Parent signatory:',70,1510,18);check('Father',255,1510);check('Mother',410,1510);field('Parent signature:',70,1550,520);field('Staff signature / acknowledged by:',650,1550,520);
 text('Notes:',70,1610,18);line(150,1615,1020);
 line(70,1640,1100);let fy=1665;for(const address of SchoolDocuments.addresses){ctx.font='14px Arial';let row='';for(const word of address.split(' ')){if(ctx.measureText(row+' '+word).width>1100&&row){text(row,70,fy,14);fy+=17;row=word;}else row+=(row?' ':'')+word;}text(row,70,fy,14);fy+=18;}if(fy>H)throw Error('The address footer is too long for one A4 page.');
 const blob=await new Promise(resolve=>c.toBlob(resolve,'image/jpeg',0.96));if(!blob)throw Error('Could not create the admission form PDF.');if(TeacherProfile.teacher()||TeacherProfile.atLogin())throw Error('Sign in as administrator to download.');return Marksheet.jpegPDF([new Uint8Array(await blob.arrayBuffer())],W,H);
 }
 let saving=false;function bind(){const button=$('#downloadBlankAdmissionForm');if(!button)return;button.onclick=async()=>{if(saving)return;saving=true;button.disabled=true;const status=$('#blankAdmissionFormStatus');try{status.textContent='Preparing PDF…';const blob=await pdf();download(blob,'Little-Wings-Blank-Admission-Form.pdf','application/pdf');status.textContent='PDF ready. Download started.';activity('Blank admission form downloaded','Admission form','One-page A4 printable form');}catch(error){status.textContent=error.message;}finally{saving=false;button.disabled=false;}};}
 return{pdf,bind};
})();
