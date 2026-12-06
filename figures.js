const anchors = document.querySelectorAll('a.image-link[href]');
if (anchors.length && typeof HTMLDialogElement !== 'undefined') {
  const dialog = document.createElement('dialog');
  dialog.className = 'figure-detail';
  dialog.setAttribute('aria-labelledby','detail-title');
  dialog.innerHTML = '<header class="dialog-head"><h2 id="detail-title">Scientific figure</h2><button type="button" data-zoom>Actual size</button><a class="open-file">Open original</a><form method="dialog"><button autofocus>Close</button></form></header><div class="image-scroll" tabindex="0" aria-label="Scrollable figure"><img alt=""></div><p class="detail-caption"></p>';
  document.body.append(dialog);
  const view = dialog.querySelector('.image-scroll');
  const displayed = dialog.querySelector('img');
  const caption = dialog.querySelector('.detail-caption');
  const file = dialog.querySelector('.open-file');
  const zoom = dialog.querySelector('button[data-zoom]');
  let opener;
  function setZoom(full) {
    view.dataset.zoom = full ? 'full' : 'fit';
    zoom.textContent = full ? 'Fit to window' : 'Actual size';
    zoom.setAttribute('aria-pressed',String(full));
    view.scrollTo(0,0);
  }

  zoom.addEventListener('click',()=>setZoom(view.dataset.zoom !== 'full'));
  dialog.addEventListener('close',()=>opener?.focus());
  for (const anchor of anchors) {
    const thumbnail = anchor.querySelector('img');
    if (!thumbnail) continue;
    anchor.setAttribute('aria-haspopup','dialog');
    anchor.addEventListener('click',event=>{
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      opener = anchor;
      displayed.src = anchor.href;
      displayed.alt = thumbnail.alt;
      file.href = anchor.href;
      caption.textContent = anchor.closest('figure')?.querySelector('figcaption')?.textContent.trim() || thumbnail.alt;
      dialog.showModal();
      setZoom(false);
    });
  }
}
