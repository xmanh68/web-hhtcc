// Giao diện nội bộ HHTCC: Công văn, Hợp đồng, Nhân sự (KPI làm sau, chờ công thức)
const $ = (s, el = document) => el.querySelector(s);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = (n) => n == null ? '' : Number(n).toLocaleString('vi-VN');
const dmy = (s) => s ? s.slice(0, 10).split('-').reverse().join('/') : '';
const thisYear = String(new Date().getFullYear());

let KEY = sessionStorage.getItem('hh_noibo_key') || '';
async function api(path, opt = {}) {
  const headers = { 'content-type': 'application/json' };
  if (KEY) headers.authorization = 'Bearer ' + KEY;
  const r = await fetch('/api/noibo/' + path, { ...opt, headers, body: opt.body ? JSON.stringify(opt.body) : undefined });
  const data = await r.json().catch(() => ({}));
  if (r.status === 401) { showLogin(data.error); throw new Error(data.error || 'Chưa đăng nhập'); }
  if (!r.ok) throw new Error(data.error || ('Lỗi ' + r.status));
  return data;
}
function showLogin(msg) {
  const hadKey = !!KEY;
  sessionStorage.removeItem('hh_noibo_key'); KEY = '';
  $('#tabs').hidden = true;
  $('#view').innerHTML = `<form id="login" class="login"><h1>Đăng nhập nội bộ</h1>
    <p class="muted">Nhập khóa nội bộ (NOIBO_KEY) hoặc khóa quản trị.</p>
    <input id="key" type="password" autocomplete="current-password" required placeholder="Khóa">
    <button class="btn pri">Đăng nhập</button><p class="tag bad" ${msg && hadKey ? '' : 'hidden'}>${esc(msg || '')}</p></form>`;
  $('#login').onsubmit = async (e) => {
    e.preventDefault(); KEY = $('#key').value.trim();
    try { await start(); sessionStorage.setItem('hh_noibo_key', KEY); } catch (err) { /* showLogin đã hiện lại */ }
  };
}
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.hidden = false;
  clearTimeout(toast.h); toast.h = setTimeout(() => (t.hidden = true), 2500);
}

let NHAN_SU = [], HOP_DONG = [];
const nsOpts = (v) => '<option value=""></option>' + NHAN_SU.map(n => `<option value="${esc(n.ma)}"${n.ma === v || n.ten === v ? ' selected' : ''}>${esc(n.ten)}</option>`).join('');
const nsName = (v) => (NHAN_SU.find(n => n.ma === v || n.ten === v) || {}).ten || v || '';

// ---------- Cấu hình các trường ----------
const LOAI_HS = ['Công văn', 'Báo cáo', 'Quyết định', 'Tờ trình', 'Thông báo', 'Biên bản', 'Khác'];
const TRANG_THAI = ['Đang thực hiện', 'Tạm dừng', 'Đóng', 'Dừng'];
const LINH_VUC = ['Tư vấn giám sát', 'Tư vấn thẩm tra', 'Tư vấn đấu thầu', 'Khảo sát địa hình', 'Khảo sát, kiểm định', 'Lập dự án, thiết kế', 'Quản lý dự án', 'Thi công', 'Khác'];

const FORMS = {
  congvan: {
    title: 'công văn', key: 'id', fields: [
      ['so_cv', 'Số công văn *'], ['ngay', 'Ngày ban hành *', 'date'], ['loai', 'Loại hồ sơ', 'select', LOAI_HS],
      ['hop_dong_id', 'Hợp đồng', 'hd'], ['nguoi_soan', 'Người soạn', 'ns'], ['nguoi_ky', 'Người ký', 'ns'],
      ['noi_dung', 'Nội dung', 'textarea'], ['tep', 'Đường dẫn tệp (Drive…)', 'url'],
    ],
  },
  hopdong: {
    title: 'hợp đồng', key: 'id', fields: [
      ['id', 'Mã hợp đồng (HopdongID) *'], ['so_hd', 'Số hợp đồng'], ['ngay_ky', 'Ngày ký', 'date'],
      ['ten_hd', 'Tên hợp đồng *', 'textarea'], ['ten_gon', 'Tên viết gọn'], ['chu_dau_tu', 'Chủ đầu tư'],
      ['gia_tri', 'Giá trị (VNĐ)', 'money'], ['tien_do', 'Tiến độ (vd 30 ngày)'], ['han_hoan_thanh', 'Hạn hoàn thành', 'date'],
      ['ngay_hoan_thanh', 'Ngày hoàn thành thực tế', 'date'], ['linh_vuc', 'Lĩnh vực', 'select', LINH_VUC],
      ['trang_thai', 'Trạng thái', 'select', TRANG_THAI], ['lanh_dao', 'Lãnh đạo phụ trách', 'ns'],
      ['phong', 'Phòng phụ trách'], ['chu_tri', 'Chủ trì / Trưởng nhóm', 'ns'], ['ho_tro', 'Hỗ trợ (mã, cách nhau dấu phẩy)'],
      ['ky_thanh_toan', 'Kỳ thanh toán'], ['tinh_trang_hs', 'Tình trạng hồ sơ lưu', 'select', ['Đủ', 'Thiếu']],
      ['ho_so_luu', 'Hồ sơ lưu', 'textarea'], ['ghi_chu', 'Ghi chú', 'textarea'],
    ],
  },
  nhansu: {
    title: 'nhân sự', key: 'ma', fields: [
      ['ma', 'Mã nhân viên *'], ['ten', 'Tên gọi *'], ['ho_ten', 'Họ và tên'], ['chuc_vu', 'Chức vụ'],
      ['phong_ban', 'Phòng ban'], ['email', 'Email đăng nhập', 'email'], ['dang_lam', 'Đang làm việc', 'select', ['1', '0']],
    ],
  },
};

function fieldHtml([name, label, type, opts], v) {
  const wide = type === 'textarea' ? ' wide' : '';
  let input;
  if (type === 'textarea') input = `<textarea name="${name}">${esc(v)}</textarea>`;
  else if (type === 'select') input = `<select name="${name}"><option value=""></option>${opts.map(o => `<option${String(v) === o ? ' selected' : ''}>${esc(o)}</option>`).join('')}${v && !opts.includes(String(v)) ? `<option selected>${esc(v)}</option>` : ''}</select>`;
  else if (type === 'ns') input = `<select name="${name}">${nsOpts(v)}</select>`;
  else if (type === 'hd') input = `<input name="${name}" list="dl-hd" value="${esc(v)}" placeholder="Gõ mã hoặc tên viết gọn">`;
  else if (type === 'money') input = `<input name="${name}" inputmode="numeric" value="${esc(v == null ? '' : money(v))}">`;
  else input = `<input name="${name}" type="${type || 'text'}" value="${esc(type === 'date' && v ? v.slice(0, 10) : v)}">`;
  return `<label class="${wide}">${esc(label)}${input}</label>`;
}

function openForm(kind, row, onSaved) {
  const f = FORMS[kind], isNew = !row;
  row = row || {};
  if (kind === 'congvan' && isNew) row.ngay = new Date().toISOString().slice(0, 10);
  const frm = $('#frm');
  frm.innerHTML = `<h2>${isNew ? 'Thêm' : 'Sửa'} ${f.title}</h2>
    <div class="grid">${f.fields.map(fd => fieldHtml(fd, row[fd[0]])).join('')}</div>
    <datalist id="dl-hd">${HOP_DONG.map(h => `<option value="${esc(h.id)}">${esc(h.ten_gon || h.ten_hd)}</option>`).join('')}</datalist>
    <div class="actions">
      ${isNew ? '' : '<button type="button" class="btn del left" id="bDel">Xóa</button>'}
      <button type="button" class="btn" id="bCancel">Hủy</button>
      <button type="submit" class="btn pri">Lưu</button>
    </div>`;
  if (!isNew && frm.elements[f.key]) frm.elements[f.key].readOnly = true;
  $('#bCancel').onclick = () => $('#dlg').close();
  const del = $('#bDel');
  if (del) del.onclick = async () => {
    if (!confirm('Xóa bản ghi này? Thao tác được ghi vào nhật ký nhưng không tự khôi phục.')) return;
    try { await api(`${kind}/${encodeURIComponent(row[f.key])}`, { method: 'DELETE' }); $('#dlg').close(); toast('Đã xóa'); onSaved(); }
    catch (e) { alert(e.message); }
  };
  frm.onsubmit = async (ev) => {
    ev.preventDefault();
    const body = Object.fromEntries(new FormData(frm));
    if ('gia_tri' in body) body.gia_tri = body.gia_tri.replace(/\D/g, '');
    try {
      if (isNew) await api(kind, { method: 'POST', body });
      else await api(`${kind}/${encodeURIComponent(row[f.key])}`, { method: 'PUT', body });
      $('#dlg').close(); toast('Đã lưu'); onSaved();
    } catch (e) { alert(e.message); }
  };
  $('#dlg').showModal();
}

// ---------- Danh sách ----------
const yearOpts = (sel) => {
  let s = '<option value="">Tất cả năm</option>';
  for (let y = Number(thisYear) + 1; y >= 2019; y--) s += `<option${String(y) === sel ? ' selected' : ''}>${y}</option>`;
  return s;
};

async function viewList(kind) {
  const st = viewList.state[kind] || (viewList.state[kind] = { q: '', nam: thisYear, tt: '' });
  const v = $('#view');
  const titles = { congvan: 'Công văn', hopdong: 'Hợp đồng', nhansu: 'Nhân sự' };
  v.innerHTML = `<div class="bar"><h1>${titles[kind]}</h1>
    <input id="q" type="search" placeholder="Tìm…" value="${esc(st.q)}">
    ${kind !== 'nhansu' ? `<select id="nam">${yearOpts(st.nam)}</select>` : ''}
    ${kind === 'hopdong' ? `<select id="tt"><option value="">Mọi trạng thái</option>${TRANG_THAI.map(o => `<option${o === st.tt ? ' selected' : ''}>${o}</option>`).join('')}</select>` : ''}
    <button class="btn pri" id="bAdd">+ Thêm</button><span id="cnt" class="muted"></span></div>
    <div class="wrap" id="list"><p class="muted">Đang tải…</p></div>`;
  const load = async () => {
    const p = new URLSearchParams({ q: st.q, nam: kind === 'nhansu' ? '' : st.nam, trang_thai: kind === 'hopdong' ? st.tt : '' });
    try {
      const rows = await api(`${kind}?${p}`);
      
      if (kind === 'nhansu') NHAN_SU = rows;
      renderTable(kind, rows, load);
    } catch (e) { $('#list').innerHTML = `<p class="tag bad">${esc(e.message)}</p>`; }
  };
  let t;
  $('#q').oninput = (e) => { st.q = e.target.value; clearTimeout(t); t = setTimeout(load, 300); };
  if ($('#nam')) $('#nam').onchange = (e) => { st.nam = e.target.value; load(); };
  if ($('#tt')) $('#tt').onchange = (e) => { st.tt = e.target.value; load(); };
  $('#bAdd').onclick = () => openForm(kind, null, load);
  load();
}
viewList.state = {};

function renderTable(kind, rows, reload) {
  const L = $('#list');
  $('#cnt').textContent = `${rows.length} dòng`;
  let head, line, groupOf = null;
  if (kind === 'congvan') {
    head = ['Số công văn', 'Ngày', 'Nội dung', 'Hợp đồng', 'Loại', 'Người soạn', 'Người ký'];
    line = (r) => [esc(r.so_cv), dmy(r.ngay), `<div class="clip">${esc(r.noi_dung)}</div>`,
      esc((HOP_DONG.find(h => h.id === r.hop_dong_id) || {}).ten_gon || r.hop_dong_id), esc(r.loai), esc(nsName(r.nguoi_soan)), esc(nsName(r.nguoi_ky))];
    groupOf = (r) => r.ngay ? `Tháng ${Number(r.ngay.slice(5, 7))}/${r.ngay.slice(0, 4)}` : 'Không rõ ngày';
  } else if (kind === 'hopdong') {
    head = ['Mã', 'Số HĐ', 'Tên viết gọn / Tên HĐ', 'Chủ đầu tư', 'Ngày ký', 'Giá trị (VNĐ)', 'Chủ trì', 'Trạng thái', 'Hồ sơ'];
    line = (r) => [esc(r.id), esc(r.so_hd), `<div class="clip"><b>${esc(r.ten_gon)}</b>${r.ten_gon ? '<br>' : ''}<span class="muted">${esc(r.ten_hd)}</span></div>`,
      esc(r.chu_dau_tu), dmy(r.ngay_ky), money(r.gia_tri), esc(nsName(r.chu_tri)), esc(r.trang_thai),
      r.tinh_trang_hs ? `<span class="tag ${r.tinh_trang_hs === 'Đủ' ? 'ok' : 'bad'}">${esc(r.tinh_trang_hs)}</span>` : ''];
    groupOf = (r) => r.ngay_ky ? `Tháng ${Number(r.ngay_ky.slice(5, 7))}/${r.ngay_ky.slice(0, 4)}` : 'Không rõ ngày';
  } else {
    head = ['Mã', 'Tên', 'Họ và tên', 'Chức vụ', 'Phòng ban', 'Email', 'Đang làm'];
    line = (r) => [esc(r.ma), esc(r.ten), esc(r.ho_ten), esc(r.chuc_vu), esc(r.phong_ban), esc(r.email), r.dang_lam ? 'Có' : 'Không'];
  }
  const numCol = kind === 'hopdong' ? 5 : -1;
  let html = `<table class="tbl"><thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>`;
  let g = null;
  rows.forEach((r, i) => {
    if (groupOf) {
      const k = groupOf(r);
      if (k !== g) {
        g = k;
        const inG = rows.filter(x => groupOf(x) === k);
        const extra = kind === 'hopdong' ? ` · ${money(inG.reduce((s, x) => s + (x.gia_tri || 0), 0))} đ` : '';
        html += `<tr class="grp"><td colspan="${head.length}">${k} · ${inG.length} dòng${extra}</td></tr>`;
      }
    }
    html += `<tr class="row" data-i="${i}">${line(r).map((c, j) => `<td${j === numCol ? ' class="num"' : ''}>${c}</td>`).join('')}</tr>`;
  });
  if (kind === 'hopdong' && rows.length) html += `<tr><td colspan="5" class="sum">Tổng</td><td class="num sum">${money(rows.reduce((s, x) => s + (x.gia_tri || 0), 0))}</td><td colspan="3"></td></tr>`;
  html += '</tbody></table>';
  L.innerHTML = rows.length ? html : '<p class="muted">Chưa có dữ liệu.</p>';
  L.querySelectorAll('tr.row').forEach(tr => tr.onclick = () => openForm(kind, rows[tr.dataset.i], reload));
}

// ---------- Điều hướng ----------
async function route() {
  const tab = location.hash.slice(1) || 'congvan';
  document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
  viewList(FORMS[tab] ? tab : 'congvan');
}
document.querySelectorAll('#tabs button').forEach(b => b.onclick = () => { location.hash = b.dataset.tab; });
window.addEventListener('hashchange', route);

async function start() {
  const [me, ns, hd] = await Promise.all([api('toi'), api('nhansu'), api('hopdong?limit=5000')]);
  $('#me').innerHTML = `${esc(me.user)} · <a href="#" id="out">Đăng xuất</a>`;
  $('#out').onclick = (e) => { e.preventDefault(); KEY = ''; $('#me').textContent = ''; showLogin(); };
  NHAN_SU = ns; HOP_DONG = hd; $('#tabs').hidden = false;
  route();
}
start().catch(() => {});
