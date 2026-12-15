/**
 * KALYAN ENTERPRISES - Google Sheet <-> Supabase (VER83) - FIXED
 * Har tab ka naam aur har column ka naam DATABASE ke table/column jaisa hi hai.
 *
 * SETUP (ek baar):
 * 1. Google Sheet me Extensions > Apps Script. Purana saara code hata ke ye poora code paste karo. Save.
 * 2. Upar function list me "setup" chuno > Run (pehli baar Allow karo). 11 tabs apne aap ban jayenge,
 *    purane tabs ka naam "old_..." ho jayega (data delete nahi hota).
 * 3. Deploy > Manage deployments > pencil (Edit) > Version: New version > Execute as: Me,
 *    Who has access: Anyone > Deploy. (Purana URL wahi rahega - app me kuch badalna nahi.)
 *
 * NAYA SHEET: naya Sheet banao > Extensions > Apps Script > ye code paste > Deploy > New deployment > Web app
 *   (Execute as: Me, Who has access: Anyone) > URL app ke UPDATE CENTER me save karo > SHEET SETUP dabao.
 * FIXES in this version (VER76):
 * - NAYA: doGet action=rows (Sheet ka data app ko deta hai) - app ke UPDATE CENTER > DATABASE UPDATE ke liye
 * VER75 ke fixes:
 * - TAB NAME BUG: Google Sheets 'Orders' aur 'orders' ko ek hi naam maanta hai. Pehle setup() purane 'Orders',
 *   'Customers', 'Products', 'Payments' tab ko pehchan ke rename nahi karta tha, sirf upar ki header badal deta tha
 *   aur neeche purana data purane column order me reh jata tha (isliye mobile column me address, cust_type me date).
 *   Ab purane tabs pehle 'old_...' ban jate hain (data delete nahi hota) aur naye saaf tabs bante hain.
 * - Naye saaf tabs ke liye app me: Admin > Sheet Sync > DATABASE -> SHEET dabao.
 * - App version corrected to kalyan-ver70
 * - Text columns (mobile, order_no etc.) ALWAYS forced to plain text format (@)
 *   so Google Sheets never converts them to scientific notation / dates
 * - Empty POST body check added
 * - Cleaner column-name lookup (calculated once)
 * - Better comments
 */
var SCHEMA = {
  "orders": {
    "key": ["order_no"],
    "cols": [
      ["id","n"],["order_no","t"],["dt","t"],["order_date","t"],["order_time","t"],
      ["shop","t"],["mobile","t"],["items","t"],["total","n"],["units","n"],
      ["salesman","t"],["paid","b"],["paid_amt","n"],["stage","t"],["status","t"],
      ["delivery_status","t"],["cancel_return_reason","t"],["driver","t"],["helper","t"],
      ["pay_mode","t"],["received_by","t"],["receipt_no","t"],["created_at","t"],
      ["balance","n"],["pay_type","t"],["updated_at","t"]
    ]
  },
  "order_items": {
    "key": ["order_no","line_no"],
    "cols": [
      ["id","n"],["order_no","t"],["line_no","n"],["product","t"],["unit_label","t"],
      ["cases","n"],["case_qty","n"],["loose_units","n"],["total_units","n"],
      ["rate","n"],["catalog_rate","n"],["scheme","t"],["amount","n"],["created_at","t"]
    ]
  },
  "customers": {
    "key": ["mobile"],
    "cols": [
      ["id","n"],["name","t"],["mobile","t"],["addr","t"],["address","t"],
      ["address1","t"],["address2","t"],["landmark","t"],["location","t"],
      ["beat","t"],["district","t"],["state","t"],["gst","t"],["created_at","t"],["cust_type","t"],
      ["pincode","t"],["city","t"],["area","t"],["village","t"]
    ]
  },
  "products": {
    "key": ["name"],
    "cols": [
      ["id","n"],["name","t"],["cat","t"],["brand","t"],["mrp","n"],["rate","n"],
      ["case_qty","n"],["unit_label","t"],["hsn","t"],["barcode","t"],["gst_rate","n"],
      ["pack_size","t"],["created_at","t"],["scheme","t"],["photo_url","t"],["active","b"]
    ]
  },
  "payments": {
    "key": ["pay_id"],
    "cols": [
      ["id","n"],["order_no","t"],["shop","t"],["mobile","t"],["salesman","t"],
      ["amount","n"],["pay_mode","t"],["received_by","t"],["receipt_no","t"],
      ["cheque_no","t"],["cheque_bank","t"],["cheque_date","t"],["upi_txn_id","t"],
      ["pay_date","t"],["pay_time","t"],["created_at","t"],["pay_id","t"]
    ]
  },
  "salesman_travel": {
    "key": ["id"],
    "cols": [
      ["id","t"],["travel_date","t"],["salesman","t"],["salesman_id","t"],
      ["start_time","t"],["start_lat","n"],["start_lng","n"],["start_km","n"],
      ["end_time","t"],["end_lat","n"],["end_lng","n"],["end_km","n"],
      ["distance_km","n"],["duration_min","n"],["note","t"],["status","t"],
      ["created_at","t"],["updated_at","t"]
    ]
  },
  "login": {
    "key": ["role","name","login_time"],
    "cols": [
      ["id","n"],["role","t"],["name","t"],["mobile","t"],["login_time","t"],
      ["logout_time","t"],["duration_minutes","n"],["created_at","t"]
    ]
  },
  "shops": {
    "key": ["mobile"],
    "cols": [
      ["id","n"],["shop_name","t"],["mobile","t"],["address1","t"],["address2","t"],
      ["landmark","t"],["location","t"],["beat","t"],["district","t"],["state","t"],
      ["salesman","t"],["created_at","t"],["cust_type","t"],
      ["pincode","t"],["city","t"],["area","t"],["village","t"]
    ]
  },
  "stock": {
    "key": ["name"],
    "cols": [["id","n"],["name","t"],["qty","n"],["created_at","t"]]
  },
  "suppliers": {
    "key": ["mobile"],
    "cols": [["id","n"],["name","t"],["mobile","t"],["items","t"],["created_at","t"]]
  },
  "ke_pay_requests": {
    "key": ["id"],
    "cols": [
      ["id","n"],["mobile","t"],["shop","t"],["amount","n"],["upi_txn_id","t"],
      ["status","t"],["created_at","t"],["decided_at","t"],["decided_by","t"],["alloc","t"]
    ]
  }
};

var OLD_TABS = {
  orders: 'Orders',
  order_items: 'OrderItems',
  customers: 'Customers',
  products: 'Products',
  payments: 'Payments',
  salesman_travel: 'SalesmanTravel',
  login: 'LoginHistory'
  // shops, stock, suppliers, ke_pay_requests ke liye purane naam nahi the
};

/* exact (case-sensitive) tab naam se dhundo - getSheetByName case ko ignore karta hai */
function exact_(ss, name) {
  var all = ss.getSheets();
  for (var i = 0; i < all.length; i++) { if (all[i].getName() === name) return all[i]; }
  return null;
}

function uniqueOld_(ss, base) {
  var nm = 'old_' + base, n = 2;
  while (ss.getSheetByName(nm)) { nm = 'old_' + base + '_' + n; n++; }
  return nm;
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o))
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  var p = (e && e.parameter) || {};
  try {
    if (p.action === 'setup') {
      setup();
      return json_({ok: true, action: 'setup'});
    }
    if (p.action === 'rows' && SCHEMA[p.table]) {
      return json_(rows_(p.table, parseInt(p.offset, 10) || 0, Math.min(parseInt(p.limit, 10) || 300, 500)));
    }
    if (p.action === 'counts') {
      return json_({ok: true, counts: counts_()});
    }
    if (p.action === 'keys' && SCHEMA[p.table]) {
      return json_({ok: true, table: p.table, keys: keys_(p.table)});
    }
    return json_({ok: true, app: 'kalyan-ver83', tables: Object.keys(SCHEMA)});
  } catch (err) {
    return json_({ok: false, error: String(err)});
  }
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(25000);
    if (!e || !e.postData || !e.postData.contents) {
      return json_({ok: false, error: 'empty body'});
    }
    var body = JSON.parse(e.postData.contents);
    var table = body.table;
    var rows = body.rows || [];
    if (!SCHEMA[table]) {
      return json_({ok: false, error: 'unknown table ' + table});
    }
    if (body.action === 'delete') {
      return json_({ok: true, table: table, deleted: deleteRows_(table, body.key, body.value)});
    }
    var n = upsert_(table, rows);
    return json_({ok: true, table: table, written: n});
  } catch (err) {
    return json_({ok: false, error: String(err)});
  } finally {
    try { lock.releaseLock(); } catch (x) {}
  }
}

/* ---------- setup: 11 tabs, header = database ke column ---------- */
function setup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  Object.keys(SCHEMA).forEach(function(t) {
    var old = OLD_TABS[t];
    // purana tab (jaise 'Orders', 'Customers', 'OrderItems') exact naam se dhundo.
    // 'Orders' aur 'orders' Google Sheets me same naam hai, isliye pehle purane ko 'old_' bana do.
    var o = old && exact_(ss, old);
    if (o && old !== t) {
      o.setName(uniqueOld_(ss, old));   // purana data safe rahega
    }
    sheet_(t);
  });
}

function sheet_(t) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = exact_(ss, t);
  var cols = SCHEMA[t].cols;
  if (!sh) {
    if (ss.getSheetByName(t)) {
      throw new Error("Tab '" + t + "' ke naam se milta-julta purana tab hai. Pehle Run > setup chalao.");
    }
    sh = ss.insertSheet(t);
  }

  var names = cols.map(function(c) { return c[0]; });

  // ensure enough columns
  if (sh.getMaxColumns() < names.length) {
    sh.insertColumnsAfter(sh.getMaxColumns(), names.length - sh.getMaxColumns());
  }

  var cur = sh.getRange(1, 1, 1, names.length).getValues()[0];
  var same = names.every(function(n, i) { return cur[i] === n; });

  if (!same) {
    sh.getRange(1, 1, 1, names.length)
      .setValues([names])
      .setFontWeight('bold')
      .setBackground('#1A8A3A')
      .setFontColor('#ffffff');
    sh.setFrozenRows(1);
  }

  // ALWAYS force text format on text columns (mobile, order_no, etc.)
  // taaki scientific notation / auto-date conversion na ho
  cols.forEach(function(c, i) {
    if (c[1] === 't') {
      sh.getRange(1, i + 1, Math.max(sh.getMaxRows(), 1), 1).setNumberFormat('@');
    }
  });

  return sh;
}

/* ---------- upsert: key mile to wahi row update, nahi to nayi row ---------- */
function keyOf_(t, obj) {
  return SCHEMA[t].key.map(function(k) {
    return String(obj[k] == null ? '' : obj[k]).trim();
  }).join('|');
}

function conv_(type, v) {
  if (v === undefined) return undefined;
  if (v === null) return '';
  if (type === 'n') {
    if (v === '') return '';
    var x = Number(v);
    return isNaN(x) ? '' : x;
  }
  if (type === 'b') {
    return (v === true || v === 1 || v === '1' ||
            String(v).toLowerCase() === 'true' ||
            String(v).toLowerCase() === 'paid');
  }
  return String(v);
}

function upsert_(t, rows) {
  var sh = sheet_(t);
  var cols = SCHEMA[t].cols;
  var W = cols.length;
  var last = sh.getLastRow();

  // getRange(row, col, numRows, numCols)
  var data = last > 1 ? sh.getRange(2, 1, last - 1, W).getValues() : [];

  var idx = {};
  var colNames = cols.map(function(c) { return c[0]; });
  var kc = SCHEMA[t].key.map(function(k) { return colNames.indexOf(k); });

  data.forEach(function(r, i) {
    var k = kc.map(function(c) {
      return String(r[c] == null ? '' : r[c]).trim();
    }).join('|');
    idx[k] = i;
  });

  var appendRows = [];
  var touched = 0;

  rows.forEach(function(obj) {
    // special logout handling
    if (t === 'login' && !obj.login_time && obj.logout_time) {
      closeLogin_(data, cols, obj);
      touched++;
      return;
    }

    var k = keyOf_(t, obj);
    if (!k.replace(/\|/g, '')) return;   // empty key → skip

    if (t === 'login' && !obj.created_at) {
      obj.created_at = new Date().toISOString();
    }

    if (k in idx) {
      // update existing row
      var row = data[idx[k]];
      cols.forEach(function(c, i) {
        var v = conv_(c[1], obj[c[0]]);
        if (v !== undefined) row[i] = v;
      });
      touched++;
    } else {
      // new row
      var nr = cols.map(function(c) {
        var v = conv_(c[1], obj[c[0]]);
        return v === undefined ? '' : v;
      });
      idx[k] = data.length + appendRows.length;
      appendRows.push(nr);
      touched++;
    }
  });

  // write back updated existing rows
  if (data.length) {
    sh.getRange(2, 1, data.length, W).setValues(data);
  }

  // append new rows
  if (appendRows.length) {
    sh.getRange(data.length + 2, 1, appendRows.length, W).setValues(appendRows);
  }

  return touched;
}

function closeLogin_(data, cols, obj) {
  var names = cols.map(function(c) { return c[0]; });
  var iL = names.indexOf('login_time');
  var iO = names.indexOf('logout_time');
  var iD = names.indexOf('duration_minutes');
  var iR = names.indexOf('role');
  var iN = names.indexOf('name');

  for (var i = data.length - 1; i >= 0; i--) {
    var r = data[i];
    if (r[iO] !== '') continue;                         // already closed
    if (obj.role && String(r[iR]) !== String(obj.role)) continue;
    if (obj.name && String(r[iN]) !== String(obj.name)) continue;

    r[iO] = String(obj.logout_time);
    var a = new Date(r[iL]);
    var b = new Date(obj.logout_time);
    r[iD] = (isNaN(a) || isNaN(b)) ? '' : Math.max(0, Math.round((b - a) / 60000));
    return;   // sabse recent open login close kar diya
  }
}

/* ---------- check ke liye ---------- */
function counts_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var out = {};
  Object.keys(SCHEMA).forEach(function(t) {
    var sh = exact_(ss, t);
    out[t] = sh ? Math.max(0, sh.getLastRow() - 1) : -1;
  });
  return out;
}

function keys_(t) {
  var sh = sheet_(t);
  var cols = SCHEMA[t].cols;
  var last = sh.getLastRow();
  if (last < 2) return [];

  var data = sh.getRange(2, 1, last - 1, cols.length).getValues();
  var colNames = cols.map(function(c) { return c[0]; });
  var kc = SCHEMA[t].key.map(function(k) { return colNames.indexOf(k); });

  return data.map(function(r) {
    return kc.map(function(c) {
      return String(r[c] == null ? '' : r[c]).trim();
    }).join('|');
  });
}

/* ---------- Sheet ka data app ko do (DATABASE UPDATE ke liye) ---------- */
function rows_(t, offset, limit) {
  var sh = sheet_(t);
  var cols = SCHEMA[t].cols;
  var last = sh.getLastRow();
  var total = Math.max(0, last - 1);
  if (total === 0 || offset >= total) return {ok: true, table: t, total: total, offset: offset, rows: []};
  var n = Math.min(limit, total - offset);
  var data = sh.getRange(2 + offset, 1, n, cols.length).getValues();
  var out = data.map(function(r) {
    var o = {};
    cols.forEach(function(c, i) {
      var v = r[i];
      if (v instanceof Date) v = v.toISOString();
      o[c[0]] = (v === null || v === undefined) ? '' : v;
    });
    return o;
  });
  return {ok: true, table: t, total: total, offset: offset, rows: out};
}

/* ---------- VER80: customer delete - Sheet se bhi row hatao (key column ki value match) ---------- */
function deleteRows_(t, key, value) {
  var cols = SCHEMA[t].cols.map(function(c) { return c[0]; });
  var ci = cols.indexOf(key);
  if (ci < 0 || value === undefined || value === null || String(value) === '') return 0;
  var sh = sheet_(t);
  var last = sh.getLastRow();
  if (last < 2) return 0;
  var vals = sh.getRange(2, ci + 1, last - 1, 1).getValues();
  var want = String(value).replace(/\D/g, '').slice(-10), n = 0;
  for (var i = vals.length - 1; i >= 0; i--) {
    if (String(vals[i][0]).replace(/\D/g, '').slice(-10) === want) { sh.deleteRow(i + 2); n++; }
  }
  return n;
}
