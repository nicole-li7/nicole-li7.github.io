// shared by every page: resume viewer and copy-email button
(function(){
  var dlg = document.getElementById('resumeDlg');
  if(dlg && dlg.showModal){
    document.querySelectorAll('.resume-btn').forEach(function(b){
      b.addEventListener('click', function(e){ e.preventDefault(); dlg.showModal(); });
    });
    document.getElementById('resumeClose').addEventListener('click', function(){ dlg.close(); });
    dlg.addEventListener('click', function(e){ if(e.target === dlg) dlg.close(); });
  }

  var copy = document.getElementById('copyEmail');
  if(copy){
    copy.addEventListener('click', function(){
      var addr = copy.getAttribute('data-email');
      function done(){ copy.textContent = 'Copied'; setTimeout(function(){ copy.textContent = 'Copy'; }, 1500); }
      function select(){ var r = document.createRange(); r.selectNodeContents(copy.previousElementSibling); var s = getSelection(); s.removeAllRanges(); s.addRange(r); }
      try{ navigator.clipboard.writeText(addr).then(done, select); }catch(e){ select(); }
    });
  }
})();
