const APP_TITLE = 'Galeri Kenangan Haiqal & Farhanah';
const INITIAL_OWNER_PASSWORD = 'As01df34'; // Tukar sebelum penerbitan jika mahu kata laluan lain.
const MAX_FILE_BYTES = 8 * 1024 * 1024;

function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle(APP_TITLE)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/**
 * Jalankan fungsi ini SEKALI daripada editor Apps Script.
 * Ia mencipta folder Drive, Google Sheet dan menyimpan hash kata laluan.
 */
function setupGallery() {
  const props = PropertiesService.getScriptProperties();

  let folderId = props.getProperty('GALLERY_FOLDER_ID');
  let sheetId = props.getProperty('GALLERY_SHEET_ID');

  if (!folderId) {
    const folder = DriveApp.createFolder('Galeri Kenangan Haiqal & Farhanah');
    folderId = folder.getId();
    props.setProperty('GALLERY_FOLDER_ID', folderId);
  }

  if (!sheetId) {
    const ss = SpreadsheetApp.create('Rekod Galeri Haiqal & Farhanah');
    const sheet = ss.getSheets()[0];
    sheet.setName('Kiriman');
    sheet.appendRow(['ID', 'Nama', 'Ucapan', 'File ID', 'URL Gambar', 'Tarikh']);
    sheet.setFrozenRows(1);
    sheetId = ss.getId();
    props.setProperty('GALLERY_SHEET_ID', sheetId);
  }

  if (!props.getProperty('OWNER_PASSWORD_HASH')) {
    props.setProperty('OWNER_PASSWORD_HASH', hashPassword_(INITIAL_OWNER_PASSWORD));
  }

  return 'Persediaan selesai. Folder dan Google Sheet telah diwujudkan.';
}

function uploadPhoto(data) {
  validateSetup_();

  if (!data || !data.name || !data.base64) {
    throw new Error('Maklumat gambar tidak lengkap.');
  }

  const bytes = Utilities.base64Decode(data.base64);
  if (bytes.length > MAX_FILE_BYTES) {
    throw new Error('Saiz gambar melebihi 8 MB. Sila pilih gambar yang lebih kecil.');
  }

  const mime = data.mimeType || 'image/jpeg';
  if (!/^image\/(jpeg|png|webp)$/i.test(mime)) {
    throw new Error('Format gambar tidak disokong. Gunakan JPG, PNG atau WEBP.');
  }

  const safeName = String(data.name).trim().slice(0, 40);
  const wish = String(data.wish || '').trim().slice(0, 300);
  if (!safeName) throw new Error('Sila masukkan nama anda.');

  const id = Utilities.getUuid();
  const blob = Utilities.newBlob(bytes, mime, 'Kiriman-' + id + '.jpg');
  const folder = DriveApp.getFolderById(PropertiesService.getScriptProperties().getProperty('GALLERY_FOLDER_ID'));
  const file = folder.createFile(blob);
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);

  const imageUrl = 'https://drive.google.com/thumbnail?id=' + file.getId() + '&sz=w1200';
  const lock = LockService.getScriptLock();

  try {
    lock.waitLock(30000);
    const sheet = getSheet_();
    sheet.appendRow([id, safeName, wish, file.getId(), imageUrl, new Date()]);
  } finally {
    lock.releaseLock();
  }

  return { ok: true, message: 'Gambar dan ucapan berjaya dihantar.' };
}

function ownerLogin(password) {
  validateSetup_();
  const expected = PropertiesService.getScriptProperties().getProperty('OWNER_PASSWORD_HASH');
  if (!password || hashPassword_(String(password)) !== expected) {
    throw new Error('Kata laluan tidak tepat.');
  }

  const token = Utilities.getUuid() + Utilities.getUuid();
  CacheService.getScriptCache().put('owner_' + token, '1', 21600);
  return { token: token };
}

function getOwnerGallery(token) {
  requireOwner_(token);
  const values = getSheet_().getDataRange().getValues();
  if (values.length <= 1) return [];

  return values.slice(1).filter(row => row[0]).map(row => ({
    id: String(row[0]),
    name: String(row[1] || ''),
    wish: String(row[2] || ''),
    fileId: String(row[3] || ''),
    imageUrl: String(row[4] || ''),
    date: row[5] instanceof Date ? row[5].toISOString() : String(row[5] || '')
  })).reverse();
}

function deleteSubmission(token, id) {
  requireOwner_(token);
  const sheet = getSheet_();
  const values = sheet.getDataRange().getValues();
  const lock = LockService.getScriptLock();

  lock.waitLock(30000);
  try {
    for (let i = 1; i < values.length; i++) {
      if (String(values[i][0]) === String(id)) {
        const fileId = String(values[i][3] || '');
        if (fileId) {
          try { DriveApp.getFileById(fileId).setTrashed(true); } catch (e) {}
        }
        sheet.deleteRow(i + 1);
        return { ok: true };
      }
    }
  } finally {
    lock.releaseLock();
  }
  throw new Error('Kiriman tidak ditemui.');
}

function createGalleryZip(token) {
  requireOwner_(token);
  const rows = getOwnerGallery(token);
  if (!rows.length) throw new Error('Belum ada gambar untuk dimuat turun.');

  const blobs = [];
  rows.forEach((row, index) => {
    if (!row.fileId) return;
    try {
      const file = DriveApp.getFileById(row.fileId);
      const ext = (file.getMimeType() || '').split('/')[1] || 'jpg';
      blobs.push(file.getBlob().setName(
        String(index + 1).padStart(3, '0') + '-' +
        sanitizeFileName_(row.name) + '.' + ext
      ));
    } catch (e) {}
  });

  if (!blobs.length) throw new Error('Fail gambar tidak dapat ditemui.');
  const zipBlob = Utilities.zip(blobs, 'Galeri-Haiqal-Farhanah.zip');
  const folder = DriveApp.getFolderById(PropertiesService.getScriptProperties().getProperty('GALLERY_FOLDER_ID'));
  const zipFile = folder.createFile(zipBlob);
  zipFile.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return { url: 'https://drive.google.com/uc?export=download&id=' + zipFile.getId() };
}

function getWishesText(token) {
  requireOwner_(token);
  const rows = getOwnerGallery(token);
  const lines = ['NAMA,TARIKH,UCAPAN'];
  rows.forEach(row => {
    const date = row.date ? new Date(row.date).toLocaleString('ms-MY') : '';
    lines.push([
      csv_(row.name),
      csv_(date),
      csv_(row.wish)
    ].join(','));
  });
  return lines.join('\r\n');
}

function ownerLogout(token) {
  if (token) CacheService.getScriptCache().remove('owner_' + token);
  return { ok: true };
}

function validateSetup_() {
  const p = PropertiesService.getScriptProperties();
  if (!p.getProperty('GALLERY_FOLDER_ID') ||
      !p.getProperty('GALLERY_SHEET_ID') ||
      !p.getProperty('OWNER_PASSWORD_HASH')) {
    throw new Error('Pemilik perlu menjalankan setupGallery() sekali dalam Apps Script.');
  }
}

function requireOwner_(token) {
  if (!token || CacheService.getScriptCache().get('owner_' + token) !== '1') {
    throw new Error('Sesi pemilik tamat. Sila log masuk semula.');
  }
}

function getSheet_() {
  const id = PropertiesService.getScriptProperties().getProperty('GALLERY_SHEET_ID');
  return SpreadsheetApp.openById(id).getSheetByName('Kiriman');
}

function hashPassword_(password) {
  const digest = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    password,
    Utilities.Charset.UTF_8
  );
  return digest.map(b => ('0' + ((b + 256) % 256).toString(16)).slice(-2)).join('');
}

function sanitizeFileName_(value) {
  return String(value || 'Tetamu').replace(/[\\/:*?"<>|]/g, '').replace(/\s+/g, '-').slice(0, 40);
}

function csv_(value) {
  return '"' + String(value || '').replace(/"/g, '""') + '"';
}
