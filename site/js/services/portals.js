/**
 * JJJ v2.1 Portals: Student Account & Leaderboard, Parent Portal, Multi-Teacher Dashboard & CSV Export.
 */
import { Api } from '../api.js';
import { Session } from '../session.js';
import { showToast } from '../math-ui.js';
import { LiveClassroom } from './live-classroom.js';

function downloadCsv(filename, rows) {
  const csv = rows.map((r) => r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export const Portals = {
  render(container) {
    LiveClassroom.stop();
    let activeTab = 'student';
    let teacherSession = null;

    container.innerHTML = `
      <div class="portal-tabs" role="tablist">
        <button class="btn-chip portal-tab active" data-tab="student" type="button">🎒 Öğrenci</button>
        <button class="btn-chip portal-tab" data-tab="parent" type="button">👨‍👩‍👧 Veli Paneli</button>
        <button class="btn-chip portal-tab" data-tab="teacher" type="button">👩‍🏫 Öğretmen Paneli</button>
        <button class="btn-chip portal-tab" data-tab="live" type="button">📡 Canlı Sınıf</button>
      </div>
      <div id="portal-body" class="engine-stack" style="margin-top:1rem;"></div>
    `;

    const body = container.querySelector('#portal-body');
    const tabs = container.querySelectorAll('.portal-tab');

    const drawTab = () => {
      LiveClassroom.stop();
      tabs.forEach((t) => t.classList.toggle('active', t.dataset.tab === activeTab));
      if (activeTab === 'student') this.renderStudentTab(body);
      else if (activeTab === 'parent') this.renderParentTab(body);
      else if (activeTab === 'teacher') this.renderTeacherTab(body, teacherSession, (ts) => { teacherSession = ts; drawTab(); });
      else if (activeTab === 'live') LiveClassroom.render(body, teacherSession?.auth || null);
    };

    tabs.forEach((t) => t.addEventListener('click', () => { activeTab = t.dataset.tab; drawTab(); }));
    drawTab();
  },

  renderStudentTab(body) {
    const s = Session.get();
    body.innerHTML = `
      <div class="engine-card">
        <h3>🎒 Öğrenci Hesabı & Senkronizasyon</h3>
        <p class="voxel-card-meta">Mevcut durum: <strong>${s.role === 'student' ? `${s.aliasName} (${s.studentCode})` : 'Misafir (Yerel kayıt)'}</strong></p>
        ${s.role === 'student' ? `
          <div class="inline-form">
            <input id="stu-join-code" class="voxel-input" placeholder="Şube Katılım Kodu (Örn: X9K2M4)" />
            <button id="btn-stu-join" class="btn-voxel btn-sm" type="button">Şubeye Katıl</button>
            <button id="btn-stu-sync" class="btn-voxel btn-secondary btn-sm" type="button">🔄 Şimdi Senkronize Et</button>
            <button id="btn-stu-board" class="btn-voxel btn-accent btn-sm" type="button">🏆 Liderlik Tablosu</button>
          </div>
          <div style="margin-top:0.85rem;">
            <button id="btn-wipe-device" class="btn-voxel btn-ghost btn-sm" type="button">🧹 Çıkış Yap ve Bu Cihazdaki Verileri Temizle</button>
          </div>
          <div id="leaderboard-slot" style="margin-top:1rem;"></div>
        ` : `
          <div class="portal-grid">
            <div class="portal-subcard">
              <h4>Giriş Yap (Mevcut Kod)</h4>
              <input id="stu-login-code" class="voxel-input" placeholder="Öğrenci Kodu (JJJ-1234)" />
              <input id="stu-login-pin" class="voxel-input" type="password" maxlength="4" placeholder="4 Haneli PIN" />
              <button id="btn-stu-login" class="btn-voxel btn-sm" type="button">Giriş Yap</button>
            </div>
            <div class="portal-subcard">
              <h4>Yeni Rumuz Oluştur (KVKK Uyumlu)</h4>
              <input id="stu-reg-alias" class="voxel-input" placeholder="Rumuz (Örn: Kâşif Deniz)" />
              <input id="stu-reg-grade" class="voxel-input" type="number" min="1" max="12" placeholder="Sınıf (4, 9, 10...)" />
              <input id="stu-reg-pin" class="voxel-input" type="password" maxlength="4" placeholder="Öğrenci PIN (4 hane)" />
              <input id="stu-reg-ppin" class="voxel-input" type="password" maxlength="4" placeholder="Veli PIN (4 hane)" />
              <input id="stu-reg-join" class="voxel-input" placeholder="Şube Kodu (Opsiyonel)" />
              <button id="btn-stu-reg" class="btn-voxel btn-secondary btn-sm" type="button">Kod Oluştur</button>
            </div>
          </div>
        `}
      </div>
    `;

    body.querySelector('#btn-stu-login')?.addEventListener('click', async () => {
      const studentCode = (body.querySelector('#stu-login-code')?.value || '').trim().toUpperCase();
      const pin = (body.querySelector('#stu-login-pin')?.value || '').trim();
      const res = await Api.call('student.login', {}, { role: 'student', studentCode, pin });
      if (!res.ok) return showToast(res.error?.message || 'Giriş başarısız.');
      Session.set({ role: 'student', studentCode, pin, ...res.data.profile });
      showToast('Giriş yapıldı!');
      this.renderStudentTab(body);
    });

    body.querySelector('#btn-stu-reg')?.addEventListener('click', async () => {
      const aliasName = (body.querySelector('#stu-reg-alias')?.value || '').trim();
      const grade = Number(body.querySelector('#stu-reg-grade')?.value || 0);
      const pin = (body.querySelector('#stu-reg-pin')?.value || '').trim();
      const parentPin = (body.querySelector('#stu-reg-ppin')?.value || '').trim();
      const joinCode = (body.querySelector('#stu-reg-join')?.value || '').trim();
      const res = await Api.call('student.register', { aliasName, grade, pin, parentPin, joinCode }, { role: 'guest' });
      if (!res.ok) return showToast(res.error?.message || 'Kayıt başarısız.');
      Session.set({ role: 'student', studentCode: res.data.studentCode, pin, aliasName, grade, classId: res.data.classId });
      showToast(`Öğrenci kodun oluşturuldu: ${res.data.studentCode}`);
      this.renderStudentTab(body);
    });

    body.querySelector('#btn-stu-join')?.addEventListener('click', async () => {
      const joinCode = (body.querySelector('#stu-join-code')?.value || '').trim();
      const res = await Api.call('student.joinClass', { joinCode });
      showToast(res.ok ? `Şubeye katıldın: ${res.data.sectionName}` : (res.error?.message || 'Hata'));
    });

    body.querySelector('#btn-stu-sync')?.addEventListener('click', async () => {
      const r = await Api.flushSyncQueue();
      showToast(r.ok ? `Senkronize edildi (${r.synced} kayıt).` : 'Senkronizasyon beklemede.');
    });

    body.querySelector('#btn-stu-board')?.addEventListener('click', async () => {
      const slot = body.querySelector('#leaderboard-slot');
      const res = await Api.call('student.getLeaderboard', { grade: s.grade, classId: s.classId });
      if (!res.ok) return showToast(res.error?.message || 'Tablo yüklenemedi.');
      slot.innerHTML = `
        <h4>🏆 Sınıf / Şube Liderlik Tablosu</h4>
        <div class="engine-stack">
          ${(res.data.entries || []).map((e) => `
            <div class="lb-row ${e.isSelf ? 'lb-self' : ''}">
              <span><strong>#${e.rank}</strong> ${e.maskedName} ${e.isSelf ? '(Sen)' : ''}</span>
              <span><strong>${e.xp} XP</strong> · 🔥 ${e.streak} gün</span>
            </div>
          `).join('')}
        </div>
      `;
    });

    body.querySelector('#btn-wipe-device')?.addEventListener('click', () => {
      Session.logoutAndWipeDevice();
      showToast('Çıkış yapıldı ve bu cihazdaki veriler temizlendi.');
      this.renderStudentTab(body);
    });
  },

  renderParentTab(body) {
    body.innerHTML = `
      <div class="engine-card">
        <h3>👨‍👩‍👧 Veli Takip Paneli</h3>
        <p class="voxel-card-meta">5 hatalı denemede güvenlik gereği 15 dakika kilitlenir.</p>
        <div class="inline-form">
          <input id="par-code" class="voxel-input" placeholder="Öğrenci Kodu (JJJ-1234)" />
          <input id="par-pin" class="voxel-input" type="password" maxlength="4" placeholder="Veli PIN (4 hane)" />
          <button id="btn-par-go" class="btn-voxel btn-sm" type="button">Raporu Görüntüle</button>
        </div>
        <div id="parent-report-slot" style="margin-top:1rem;"></div>
      </div>
    `;

    body.querySelector('#btn-par-go')?.addEventListener('click', async () => {
      const studentCode = (body.querySelector('#par-code')?.value || '').trim().toUpperCase();
      const parentPin = (body.querySelector('#par-pin')?.value || '').trim();
      const res = await Api.call('parent.getReport', { studentCode, parentPin }, { role: 'parent' });
      const slot = body.querySelector('#parent-report-slot');
      if (!res.ok) {
        slot.innerHTML = `<div class="feedback-box status-err">${res.error?.message || 'Giriş başarısız.'}</div>`;
        return;
      }
      const d = res.data;
      slot.innerHTML = `
        <div class="kpi-strip">
          <div class="kpi-box"><span>Öğrenci</span><strong>${d.aliasName} (${d.grade}. Sınıf)</strong></div>
          <div class="kpi-box"><span>Toplam XP</span><strong>${d.xp} XP</strong></div>
          <div class="kpi-box"><span>Günlük Seri</span><strong>🔥 ${d.streak} gün</strong></div>
          <div class="kpi-box"><span>Aktif Hata Defteri</span><strong>${d.errorCount}</strong></div>
        </div>
        <h4>Tamamlanan Bölümler (${d.progress.length})</h4>
        <div class="table-wrap">
          <table class="report-table">
            <thead><tr><th>Bölüm</th><th>Ders</th><th>Alıştırma</th><th>En İyi Quiz</th><th>Yazılı Sınav</th></tr></thead>
            <tbody>
              ${d.progress.map((p) => `<tr><td>${p.topicKey}</td><td>${p.lessonDone ? '✓' : '—'}</td><td>${p.practiceDone ? '✓' : '—'}</td><td>${p.quizBest !== '' ? `%${p.quizBest}` : '—'}</td><td>${p.senaryoBest !== '' ? `${p.senaryoBest}/100` : '—'}</td></tr>`).join('')}
            </tbody>
          </table>
        </div>
      `;
    });
  },

  renderTeacherTab(body, teacherSession, onLoginChange) {
    if (!teacherSession) {
      body.innerHTML = `
        <div class="engine-card">
          <h3>👩‍🏫 Öğretmen Girişi</h3>
          <div class="inline-form">
            <input id="tch-id" class="voxel-input" placeholder="Öğretmen Kimliği (TCH-XXXXX)" />
            <input id="tch-pin" class="voxel-input" type="password" placeholder="Öğretmen PIN" />
            <button id="btn-tch-login" class="btn-voxel btn-sm" type="button">Giriş Yap</button>
          </div>
        </div>
        <details class="engine-card">
          <summary><strong>🔑 Yönetici İşlemleri (Yeni Öğretmen Ekle)</strong></summary>
          <div class="portal-form-grid" style="margin-top:0.75rem;">
            <input id="adm-key" class="voxel-input" type="password" placeholder="JJJ_ADMIN_KEY" />
            <input id="adm-tname" class="voxel-input" placeholder="Öğretmen Adı" />
            <input id="adm-tpin" class="voxel-input" type="password" placeholder="Öğretmen PIN (en az 4 hane)" />
          </div>
          <button id="btn-adm-add-tch" class="btn-voxel btn-accent btn-sm" style="margin-top:0.65rem;" type="button">Öğretmen Oluştur</button>
        </details>
      `;

      body.querySelector('#btn-tch-login')?.addEventListener('click', async () => {
        const teacherId = (body.querySelector('#tch-id')?.value || '').trim();
        const pin = (body.querySelector('#tch-pin')?.value || '').trim();
        const auth = { role: 'teacher', teacherId, pin };
        const res = await Api.call('teacher.login', {}, auth);
        if (!res.ok) return showToast(res.error?.message || 'Giriş başarısız.');
        onLoginChange({ auth, ...res.data });
      });

      body.querySelector('#btn-adm-add-tch')?.addEventListener('click', async () => {
        const adminKey = (body.querySelector('#adm-key')?.value || '').trim();
        const displayName = (body.querySelector('#adm-tname')?.value || '').trim();
        const pin = (body.querySelector('#adm-tpin')?.value || '').trim();
        const res = await Api.call('admin.createTeacher', { displayName, pin }, { role: 'admin', adminKey });
        showToast(res.ok ? `Öğretmen oluşturuldu: ${res.data.teacherId}` : (res.error?.message || 'Hata'));
      });
      return;
    }

    body.innerHTML = `
      <div class="engine-card">
        <div class="engine-header-row">
          <h3>👩‍🏫 ${teacherSession.displayName} (${teacherSession.teacherId})</h3>
          <button id="btn-tch-logout" class="btn-voxel btn-ghost btn-sm" type="button">Çıkış</button>
        </div>
        <div class="inline-form">
          <input id="cls-grade" class="voxel-input" type="number" min="1" max="12" placeholder="Sınıf (4, 9, 10)" />
          <input id="cls-name" class="voxel-input" placeholder="Şube Adı (Örn: 9-A)" />
          <button id="btn-cls-create" class="btn-voxel btn-secondary btn-sm" type="button">+ Şube Oluştur</button>
        </div>
        <div class="card-grid" id="tch-classes-grid"></div>
        <div id="tch-report-slot" style="margin-top:1.25rem;"></div>
      </div>
    `;

    body.querySelector('#btn-tch-logout')?.addEventListener('click', () => onLoginChange(null));

    body.querySelector('#btn-cls-create')?.addEventListener('click', async () => {
      const grade = Number(body.querySelector('#cls-grade')?.value || 0);
      const sectionName = (body.querySelector('#cls-name')?.value || '').trim();
      const res = await Api.call('teacher.createClass', { grade, sectionName }, teacherSession.auth);
      if (!res.ok) return showToast(res.error?.message || 'Şube oluşturulamadı.');
      teacherSession.classes.push(res.data);
      showToast(`Şube oluşturuldu! Katılım Kodu: ${res.data.joinCode}`);
      this.renderTeacherTab(body, teacherSession, onLoginChange);
    });

    const grid = body.querySelector('#tch-classes-grid');
    (teacherSession.classes || []).forEach((cls) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'voxel-card';
      card.innerHTML = `
        <span class="voxel-card-title">${cls.sectionName} (${cls.grade}. Sınıf)</span>
        <span class="voxel-card-meta">Katılım Kodu: <strong>${cls.joinCode}</strong></span>
      `;
      card.addEventListener('click', async () => {
        const repRes = await Api.call('teacher.getClassReport', { classId: cls.classId }, teacherSession.auth);
        if (!repRes.ok) return showToast(repRes.error?.message || 'Rapor alınamadı.');
        this.renderClassReport(repRes.data, teacherSession.auth, body.querySelector('#tch-report-slot'));
      });
      grid.appendChild(card);
    });
  },

  renderClassReport(data, teacherAuth, slot) {
    const students = data.students || [];
    slot.innerHTML = `
      <div class="engine-header-row">
        <h4>📊 Şube Raporu: ${data.classInfo.sectionName} (${students.length} Öğrenci)</h4>
        <div class="inline-form">
          <button id="btn-export-csv" class="btn-voxel btn-accent btn-sm" type="button">⬇ CSV İndir</button>
          <button id="btn-print-rep" class="btn-voxel btn-ghost btn-sm" type="button">🖨️ Yazdır</button>
        </div>
      </div>
      <div class="table-wrap">
        <table class="report-table">
          <thead><tr><th>Kod</th><th>Rumuz</th><th>XP</th><th>Seri</th><th>Quiz Ort.</th><th>Yazılı Ort.</th><th>Durum</th><th>KVKK</th></tr></thead>
          <tbody>
            ${students.map((st) => `
              <tr class="${st.strugglingFlag ? 'row-struggling' : ''}">
                <td>${st.studentCode}</td>
                <td>${st.aliasName}</td>
                <td>${st.xp}</td>
                <td>${st.streak}</td>
                <td>${st.avgQuiz !== null ? `%${st.avgQuiz}` : '—'}</td>
                <td>${st.avgSenaryo !== null ? `${st.avgSenaryo}/100` : '—'}</td>
                <td>${st.strugglingFlag ? '<span class="pill-tag status-err">⚠ Destek Önerilir</span>' : '<span class="pill-tag status-ok">İyi</span>'}</td>
                <td><button type="button" class="btn-chip btn-del-stu" data-code="${st.studentCode}">Sil</button></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;

    slot.querySelector('#btn-export-csv')?.addEventListener('click', () => {
      const rows = [
        ['OgrenciKodu', 'Rumuz', 'XP', 'GunlukSeri', 'QuizOrt', 'YaziliOrt', 'DestekGerekli'],
        ...students.map((s) => [s.studentCode, s.aliasName, s.xp, s.streak, s.avgQuiz ?? '', s.avgSenaryo ?? '', s.strugglingFlag ? 'EVET' : 'HAYIR'])
      ];
      downloadCsv(`JJJ_${data.classInfo.sectionName}_Rapor.csv`, rows);
    });

    slot.querySelector('#btn-print-rep')?.addEventListener('click', () => window.print());

    slot.querySelectorAll('.btn-del-stu').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const code = btn.dataset.code;
        if (!window.confirm(`${code} kodlu öğrencinin tüm verileri KVKK gereği kalıcı olarak silinsin mi?`)) return;
        const r = await Api.call('teacher.deleteStudentData', { studentCode: code, classId: data.classInfo.classId }, teacherAuth);
        showToast(r.ok ? 'Öğrenci verileri silindi.' : (r.error?.message || 'Silinemedi.'));
        if (r.ok) btn.closest('tr')?.remove();
      });
    });
  }
};
