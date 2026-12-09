export function downloadReceipt(title: string, subtitle: string, results: boolean[], filename: string) {
  const canvas=document.createElement('canvas');canvas.width=1200;canvas.height=1200
  const ctx=canvas.getContext('2d');if(!ctx)return
  ctx.fillStyle='#f5f2eb';ctx.fillRect(0,0,1200,1200)
  ctx.fillStyle='#a35a00';ctx.font='700 25px sans-serif';ctx.fillText('STACKUNFOLD  /  LEARNING RECEIPT',90,115)
  ctx.fillStyle='#171715';ctx.font='700 62px sans-serif';ctx.fillText(title,90,245,1020)
  ctx.fillStyle='#6b655d';ctx.font='30px sans-serif';ctx.fillText(subtitle,90,315,1020)
  results.forEach((right,i)=>{const x=90+(i%10)*95,y=410+Math.floor(i/10)*95;ctx.fillStyle=right?'#7d9d78':'#b7b0a5';ctx.fillRect(x,y,70,70)})
  ctx.fillStyle='#6b655d';ctx.font='24px sans-serif';ctx.fillText('A little more unfolded.',90,1080)
  const link=document.createElement('a');link.download=filename;link.href=canvas.toDataURL('image/png');link.click()
}
