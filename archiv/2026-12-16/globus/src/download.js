export function download(source,type,name) {
  const blob=new Blob([source],{type:type+';charset=utf-8'})
  const url=URL.createObjectURL(blob)
  const link=document.createElement('a')
  link.href=url
  link.download=name
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(()=>URL.revokeObjectURL(url),1000)
}

// Keep the original application shell, before any controls or projected
// geometry have been produced. Store inputs and the chosen material ID.
// Reopening a saved copy runs the exact same solver, also for future edits.
export function experimentFile() {
  const shell=document.documentElement.cloneNode(true)
  const data=shell.querySelector('#experiment')
  const settings=JSON.parse(data.textContent)
  function save(frame,layers) {
    const selection=layers.watch ? {watch:layers.watch,showLoss:layers.showLoss} : {}
    const block=frame.run.block ? {blockOffset:frame.run.blockOffset} : {}
    const material=frame.run.material ? {material:frame.run.material} : {}
    const experiment=layers.collision ? {collision:layers.collision} : {}
    data.textContent=JSON.stringify({t:frame.t,changes:frame.run.changes,...block,...material,...selection,...experiment})
    download('<!DOCTYPE html>\n'+shell.outerHTML,'text/html',
      'vectorTectonic-Lauf-'+frame.t.toFixed(1)+'-Mio-Jahre.html')
  }
  return {...settings,save}
}
