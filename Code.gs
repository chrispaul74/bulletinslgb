/**
 * LGB Bulletins – Google Apps Script
 */

const SPREADSHEET_ID = '1f-V2wvOvK9boMM0K8Gg7-xYC5VWrN3kupc1rZn-67FA';
const SHEET_NAME = 'Feuille 1';
// Colonnes: A=SchoolID, B=Data, C=Nom, D=Classe, E=LastSaved, F=Photo1, G=Photo2, H=Photo3

function doGet(e) {
  try {
    const schoolId = e.parameter.schoolId;
    if (!schoolId) return jsonResponse({ success: false, error: 'Missing schoolId' });
    const sheet = SpreadsheetApp.openById(SPREADSHEET_ID).getSheetByName(SHEET_NAME);
    const row = findRow(sheet, schoolId);
    if (!row) return jsonResponse({ success: false, error: 'Not found' });
    const parsed = JSON.parse(row.data || '{}');
    // Reattach photos from separate columns
    if (!parsed.images) parsed.images = {};
    if (row.photo1) parsed.images['photo-eleve-zone-1'] = row.photo1;
    if (row.photo2) parsed.images['photo-eleve-zone-2'] = row.photo2;
    if (row.photo3) parsed.images['drawing-zone'] = row.photo3;
    return jsonResponse({ success: true, payload: parsed, data: parsed, classe: row.classe });
  } catch(err) {
    return jsonResponse({ success: false, error: err.message });
  }
}

function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents);
    if (body.type === 'save_to_sheet') return handleSave(body);
    if (body.type === 'export_pdf')    return handleExportPDF(body);
    return jsonResponse({ success: false, error: 'Unknown type: ' + body.type });
  } catch(err) {
    return jsonResponse({ success: false, error: err.message });
  }
}

function handleSave(body) {
  const { schoolId, nom, classe, payload } = body;
  if (!schoolId) return jsonResponse({ success: false, error: 'Missing schoolId' });

  // Extract images from payload — store separately in columns F, G, H
  const photo1 = (payload && payload.images && payload.images['photo-eleve-zone-1']) || '';
  const photo2 = (payload && payload.images && payload.images['photo-eleve-zone-2']) || '';
  const photo3 = (payload && payload.images && payload.images['drawing-zone']) || '';

  // Remove images from payload before storing in column B (size limit)
  const dataToStore = { 
    inputs: (payload && payload.inputs) || {}, 
    editables: (payload && payload.editables) || {},
    images: {} // images stored in separate columns
  };

  const sheet = SpreadsheetApp.openById(SPREADSHEET_ID).getSheetByName(SHEET_NAME);
  const dataStr = JSON.stringify(dataToStore);
  const timestamp = new Date().toISOString();
  const idx = findRowIndex(sheet, schoolId);

  if (idx > 0) {
    sheet.getRange(idx, 1, 1, 8).setValues([[schoolId, dataStr, nom, classe, timestamp, photo1, photo2, photo3]]);
  } else {
    sheet.appendRow([schoolId, dataStr, nom, classe, timestamp, photo1, photo2, photo3]);
  }

  return jsonResponse({ success: true, action: 'saved', schoolId });
}

function handleExportPDF(body) {
  return jsonResponse({ success: true, action: 'pdf_handled_by_browser' });
}

function findRow(sheet, schoolId) {
  const data = sheet.getDataRange().getValues();
  for (let i = 1; i < data.length; i++) {
    if (String(data[i][0]).trim() === String(schoolId).trim()) {
      return {
        schoolId: data[i][0],
        data:     data[i][1],
        nom:      data[i][2],
        classe:   data[i][3],
        photo1:   data[i][5] || '',
        photo2:   data[i][6] || '',
        photo3:   data[i][7] || '',
      };
    }
  }
  return null;
}

function findRowIndex(sheet, schoolId) {
  const data = sheet.getDataRange().getValues();
  for (let i = 1; i < data.length; i++) {
    if (String(data[i][0]).trim() === String(schoolId).trim()) return i + 1;
  }
  return -1;
}

function jsonResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
