/**
 * JJJ v2.1 Live Classroom Service
 * Adaptive Polling (CacheService-backed), Meet/Zoom optional link,
 * Teacher Host Controls (Start / Next / Reveal / Lock / End), and Student Live Room.
 */
import { Api } from '../api.js';
import { Session } from '../session.js';
import { generateEventId } from '../store.js';
import { showToast } from '../math-ui.js';

let pollTimer = null;

function stopPolling() {
  if (pollTimer) {
    clearTimeout(pollTimer);
    pollTimer = null;
  }
}

export const LiveClassroom = {
  stop: stopPolling,

  render(container, teacherAuth = null) {
    stopPolling();
    container.innerHTML = `
      <div class="engine-stack">
        <div class="engine-card">
          <h3>📡 Canlı Sınıfa Katıl (Öğrenci)</h3>
          <p class="voxel-card-meta">Öğretmeninin verdiği 6 haneli oda kodunu gir.</p>
          <div class="inline-form">
            <input id="live-join-code" class="voxel-input" placeholder="Oda Kodu (Örn: A7K9P2)" maxlength="8" />
            <button id="btn-live-join" class="btn-voxel btn-secondary btn-sm" type="button">Odaya Katıl</button>
          </div>
          <div id="live-student-stage" class="engine-stack" style="margin-top:0.85rem;"></div>
        </div>

        ${teacherAuth ? `
        <div class="engine-card">
          <h3>🎛️ Canlı Sınıf Yönetimi (Öğretmen)</h3>
          <div class="portal-form-grid">
            <label><strong>Mod</strong>
              <select id="live-mode" class="voxel-input">
                <option value="quiz">1. Canlı Quiz (Öncelikli)</option>
                <option value="sync">2. Senkron Sunum / Ders</option>
                <option value="exam">3. Gözetimli Canlı Sınav</option>
              </select>
            </label>
            <label><strong>Bölüm Kodu (topicKey)</strong>
              <input id="live-topic" class="voxel-input" placeholder="Örn: g09-fizik-u01-k01" />
            </label>
            <label><strong>Online Ders Bağlantısı (Opsiyonel)</strong>
              <input id="live-meet" class="voxel-input" placeholder="https://meet.google.com/..." />
            </label>
          </div>
          <div class="inline-form" style="margin-top:0.75rem;">
            <button id="btn-live-create" class="btn-voxel btn-sm" type="button">🚀 Yeni Oda Oluştur</button>
          </div>
          <div id="live-host-deck" style="margin-top:1rem;"></div>
        </div>` : ''}
      </div>
    `;

    // Student Join Flow
    container.querySelector('#btn-live-join')?.addEventListener('click', () => {
      const code = (container.querySelector('#live-join-code')?.value || '').trim().toUpperCase();
      if (!code) return showToast('Lütfen oda kodunu girin.');
      const host = container.querySelector('#live-student-stage');
      this.startStudentPolling(code, host);
    });

    // Teacher Create Room Flow
    if (teacherAuth) {
      container.querySelector('#btn-live-create')?.addEventListener('click', async () => {
        const mode = container.querySelector('#live-mode')?.value || 'quiz';
        const topicKey = (container.querySelector('#live-topic')?.value || '').trim();
        const meetingUrl = (container.querySelector('#live-meet')?.value || '').trim();
        const res = await Api.call('live.createSession', { mode, topicKey, meetingUrl }, teacherAuth);
        if (!res.ok) return showToast(res.error?.message || 'Oda oluşturulamadı.');
        this.renderHostDeck(res.data.roomCode, mode, teacherAuth, container.querySelector('#live-host-deck'));
      });
    }
  },

  async startStudentPolling(roomCode, hostEl) {
    stopPolling();
    const poll = async () => {
      try {
        const res = await Api.call('live.getSessionState', { roomCode });
        if (!res.ok) {
          hostEl.innerHTML = `<div class="feedback-box status-err">${res.error?.message || 'Oda bulunamadı.'}</div>`;
          return;
        }
        const st = res.data;
        hostEl.innerHTML = `
          <div class="feedback-box">
            <div class="badge-row">
              <span class="pill-tag">Oda: ${st.roomCode}</span>
              <span class="pill-tag">Mod: ${st.mode}</span>
              <span class="pill-tag">Durum: ${st.status}</span>
              <span class="pill-tag">Soru/Slayt #${st.currentIndex + 1}</span>
            </div>
            ${st.meetingUrl ? `<p><a class="btn-voxel btn-accent btn-sm" href="${st.meetingUrl}" target="_blank" rel="noopener noreferrer">🎥 Canlı Derse Katıl (Meet/Zoom)</a></p>` : ''}
            ${st.status === 'active' && !st.locked ? `
              <div class="inline-form">
                <input id="live-ans-input" class="voxel-input" placeholder="Cevabın (Örn: A, B, 12...)" />
                <button id="btn-live-send" class="btn-voxel btn-secondary btn-sm" type="button">Cevabı Gönder</button>
              </div>
            ` : `<p class="voxel-card-meta">${st.status === 'ended' ? 'Oturum sona erdi.' : st.locked ? 'Cevap gönderimi öğretmen tarafından kilitlendi.' : 'Öğretmenin oturumu başlatması bekleniyor...'}</p>`}
          </div>
        `;

        hostEl.querySelector('#btn-live-send')?.addEventListener('click', async () => {
          if (!Session.isAuthenticatedStudent()) {
            return showToast('Cevap göndermek için Öğrenci Hesabı ile giriş yapın.');
          }
          const ans = (hostEl.querySelector('#live-ans-input')?.value || '').trim();
          if (!ans) return;
          const sendRes = await Api.call('live.submitResponse', {
            eventId: generateEventId(),
            roomCode,
            questionIdx: st.currentIndex,
            answerPayload: ans
          });
          showToast(sendRes.ok ? 'Cevabın gönderildi!' : (sendRes.error?.message || 'Gönderilemedi.'));
        });

        if (st.pollIntervalMs && st.pollIntervalMs > 0) {
          pollTimer = setTimeout(poll, st.pollIntervalMs);
        }
      } catch {
        pollTimer = setTimeout(poll, 10000);
      }
    };
    poll();
  },

  renderHostDeck(roomCode, mode, teacherAuth, deckEl) {
    let idx = 0;
    let locked = false;
    let reveal = false;

    const update = async (patch) => {
      const res = await Api.call('live.updateSessionState', { roomCode, ...patch }, teacherAuth);
      if (res.ok) showToast('Oda durumu güncellendi.');
      else showToast(res.error?.message || 'Güncelleme hatası.');
    };

    deckEl.innerHTML = `
      <div class="feedback-box status-ok">
        <strong>Aktif Oda Kodu:</strong> <code style="font-size:1.2rem;">${roomCode}</code> (${mode})
      </div>
      <div class="inline-form" style="margin-top:0.65rem;">
        <button id="host-start" class="btn-voxel btn-secondary btn-sm" type="button">▶ Başlat</button>
        <button id="host-next" class="btn-voxel btn-sm" type="button">⏭ Sonraki Soru/Slayt</button>
        <button id="host-lock" class="btn-voxel btn-ghost btn-sm" type="button">🔒 Cevapları Kilitle</button>
        <button id="host-reveal" class="btn-voxel btn-accent btn-sm" type="button">👁️ Cevabı Göster</button>
        <button id="host-end" class="btn-voxel btn-ghost btn-sm" type="button">⏹ Oturumu Bitir</button>
      </div>
    `;

    deckEl.querySelector('#host-start')?.addEventListener('click', () => update({ status: 'active', currentIndex: idx, locked: false }));
    deckEl.querySelector('#host-next')?.addEventListener('click', () => { idx++; reveal = false; locked = false; update({ currentIndex: idx, revealAnswer: false, locked: false }); });
    deckEl.querySelector('#host-lock')?.addEventListener('click', () => { locked = !locked; update({ locked }); });
    deckEl.querySelector('#host-reveal')?.addEventListener('click', () => { reveal = !reveal; update({ revealAnswer: reveal }); });
    deckEl.querySelector('#host-end')?.addEventListener('click', async () => {
      const res = await Api.call('live.endSession', { roomCode }, teacherAuth);
      showToast(res.ok ? `Oturum bitti. Toplam yanıt: ${res.data.totalResponses}` : 'Bitirilemedi.');
    });
  }
};
