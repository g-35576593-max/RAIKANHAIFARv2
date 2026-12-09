(() => {
  const cfg = window.APP_CONFIG || {};
  const $ = (id) => document.getElementById(id);
  const gallery = $("gallery");
  const photoCount = $("photo-count");
  const ownerDialog = $("owner-dialog");
  const imageDialog = $("image-dialog");
  let supabase = null, currentUser = null, photos = [];

  const configured = cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY &&
    !cfg.SUPABASE_URL.includes("YOUR-") && !cfg.SUPABASE_ANON_KEY.includes("YOUR_");

  function status(id, message, error=false) {
    const el=$(id); el.textContent=message; el.style.color=error?"#a34f43":"";
  }
  function esc(value) {
    return String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  }
  function showConfigError() {
    gallery.innerHTML='<div class="empty-state">Galeri belum disambungkan. Pemilik perlu melengkapkan tetapan Supabase dalam fail <strong>config.js</strong>.</div>';
    photoCount.textContent="Belum disediakan";
  }
  function setAdminView() {
    $("login-panel").hidden=!!currentUser;
    $("admin-panel").hidden=!currentUser;
  }
  async function loadPhotos() {
    if (!supabase) return showConfigError();
    gallery.innerHTML='<div class="loading">Memuatkan galeri…</div>';
    const {data,error}=await supabase.from("gallery_photos").select("id, image_url, public_id, created_at").eq("is_published",true).order("created_at",{ascending:false});
    if(error){gallery.innerHTML='<div class="empty-state">Galeri tidak dapat dimuatkan. Semak tetapan Supabase dan polisi akses.</div>';photoCount.textContent="Ralat";console.error(error);return;}
    photos=data||[]; renderPhotos();
  }
  function renderPhotos() {
    photoCount.textContent=`${photos.length} gambar`;
    $("admin-count").textContent=`${photos.length} gambar dalam galeri`;
    if(!photos.length){gallery.innerHTML='<div class="empty-state">Belum ada gambar dimuat naik.</div>';return;}
    gallery.innerHTML="";
    photos.forEach(p=>{
      const card=document.createElement("article");card.className="photo-card";
      const img=document.createElement("img");img.src=p.image_url;img.alt="Kenangan HAIQAL & FARHANAH";img.loading="lazy";
      img.addEventListener("click",()=>{$("lightbox-image").src=p.image_url;imageDialog.showModal();});
      card.appendChild(img);
      if(currentUser){
        const del=document.createElement("button");del.className="delete-button";del.type="button";del.textContent="PADAM";
        del.addEventListener("click",()=>deletePhoto(p));card.appendChild(del);
      }
      gallery.appendChild(card);
    });
  }
  async function login(event) {
    event.preventDefault();status("login-status","Sedang log masuk…");
    const {data,error}=await supabase.auth.signInWithPassword({email:$("email").value.trim(),password:$("password").value});
    if(error){status("login-status",error.message,true);return;}
    currentUser=data.user;setAdminView();ownerDialog.close();await loadPhotos();
  }
  async function logout() {
    await supabase.auth.signOut();currentUser=null;setAdminView();await loadPhotos();
  }
  async function upload(event) {
    event.preventDefault();
    const files=[...$("photo-files").files];
    if(!files.length)return;
    const button=$("upload-form").querySelector("button");button.disabled=true;
    let done=0;
    try {
      for(const file of files) {
        if(!/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error("Gunakan fail JPG, PNG atau WEBP sahaja.");
        if(file.size>12*1024*1024) throw new Error(`${file.name} melebihi had 12 MB.`);
        status("upload-status",`Memuat naik ${done+1}/${files.length}: ${file.name}`);
        const sign=await supabase.functions.invoke("cloudinary-sign",{body:{folder:"haiqal-farhanah"}});
        if(sign.error) throw sign.error;
        const payload=sign.data;
        if(!payload || !payload.signature || !payload.timestamp || !payload.api_key) throw new Error("Respons tandatangan Cloudinary tidak sah.");
        const form=new FormData();form.append("file",file);form.append("api_key",payload.api_key);
        form.append("timestamp",String(payload.timestamp));form.append("folder",payload.folder);
        form.append("signature",payload.signature);
        const response=await fetch(`https://api.cloudinary.com/v1_1/${cfg.CLOUDINARY_CLOUD_NAME}/image/upload`,{method:"POST",body:form});
        const result=await response.json();
        if(!response.ok) throw new Error(result.error?.message||"Muat naik ke Cloudinary gagal.");
        const {error:dbError}=await supabase.from("gallery_photos").insert({
          image_url:result.secure_url, public_id:result.public_id, uploaded_by:currentUser.id, is_published:true
        });
        if(dbError){
          // Jika rekod DB gagal, cuba padam aset Cloudinary melalui fungsi selamat.
          await supabase.functions.invoke("cloudinary-delete",{body:{public_id:result.public_id}});
          throw dbError;
        }
        done++;
      }
      status("upload-status",`${done} gambar berjaya dimuat naik.`);
      $("upload-form").reset();await loadPhotos();
    } catch(e) {console.error(e);status("upload-status",e.message||"Muat naik gagal.",true);}
    finally {button.disabled=false;}
  }
  async function deletePhoto(photo) {
    if(!confirm("Padam gambar ini daripada galeri? Tindakan ini tidak boleh dibatalkan."))return;
    const {error}=await supabase.functions.invoke("cloudinary-delete",{body:{public_id:photo.public_id}});
    if(error){alert("Gagal memadam aset. "+error.message);return;}
    const {error:dbError}=await supabase.from("gallery_photos").delete().eq("id",photo.id);
    if(dbError){alert("Aset dipadam tetapi rekod pangkalan data gagal dikemas kini. Hubungi pentadbir.");console.error(dbError);return;}
    await loadPhotos();
  }
  async function init() {
    if(!configured || !window.supabase){showConfigError();return;}
    if(!cfg.CLOUDINARY_CLOUD_NAME || cfg.CLOUDINARY_CLOUD_NAME.includes("YOUR_")) {
      gallery.innerHTML='<div class="empty-state">Lengkapkan CLOUDINARY_CLOUD_NAME dalam config.js untuk mengaktifkan muat naik.</div>';
    }
    supabase=window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY);
    const {data}=await supabase.auth.getSession();currentUser=data.session?.user||null;setAdminView();
    supabase.auth.onAuthStateChange((_event,session)=>{currentUser=session?.user||null;setAdminView();renderPhotos();});
    await loadPhotos();
  }
  $("owner-open").addEventListener("click",()=>{setAdminView();ownerDialog.showModal();});
  $("login-form").addEventListener("submit",login);
  $("upload-form").addEventListener("submit",upload);
  $("logout-button").addEventListener("click",logout);
  $("image-dialog").addEventListener("click",e=>{if(e.target===imageDialog)imageDialog.close();});
  init();
})();
