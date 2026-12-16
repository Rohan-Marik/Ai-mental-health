import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from './app.js';

async function startTestServer() {
  const app = createApp({ persistToDisk: false });
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address() as { port: number };
  const baseUrl = `http://127.0.0.1:${addr.port}`;
  return { server, baseUrl };
}

test('MindWell API v1.2 end-to-end flow', async () => {
  const { server, baseUrl } = await startTestServer();
  try {
    // 1. Under-18 visitor is blocked without storing PII on direct 18+ session endpoint
    const minorRes = await fetch(`${baseUrl}/api/v1/auth/session`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        age: 16,
        gender: 'prefer_not_to_say',
        is_adult_confirmed: false,
        locale: 'en',
        consents: {
          essential_service: true,
          ai_reflection: false,
          push_reminders: false,
          privacy_safe_telemetry: false,
        },
      }),
    });
    assert.equal(minorRes.status, 403);
    const minorJson = (await minorRes.json()) as { error: { code: string } };
    assert.equal(minorJson.error.code, 'AGE_GATE_UNDER_18');

    // 2. Public Helplines endpoint works without auth
    const helpRes = await fetch(`${baseUrl}/api/v1/helplines`);
    assert.equal(helpRes.status, 200);
    const helpJson = (await helpRes.json()) as { helplines: Array<{ numbers: string[] }> };
    assert.ok(helpJson.helplines.some((h) => h.numbers.includes('14416')));

    // 3. Direct 18+ session with age & gender (no email required)
    const verifyRes = await fetch(`${baseUrl}/api/v1/auth/session`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        age: 22,
        gender: 'woman',
        is_adult_confirmed: true,
        locale: 'en',
        consents: {
          essential_service: true,
          ai_reflection: true,
          push_reminders: false,
          privacy_safe_telemetry: false,
        },
      }),
    });
    assert.equal(verifyRes.status, 200);
    const authData = (await verifyRes.json()) as { access_token: string; user: { age: number; gender: string } };
    assert.equal(authData.user.age, 22);
    assert.equal(authData.user.gender, 'woman');
    const authHeaders = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${authData.access_token}`,
    };

    // 4. Create Check-in with Idempotency-Key (Appendix A1)
    const checkinRes = await fetch(`${baseUrl}/api/v1/checkins`, {
      method: 'POST',
      headers: { ...authHeaders, 'Idempotency-Key': '9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d' },
      body: JSON.stringify({
        mood_value: 3,
        stress_value: 4,
        energy_value: 2,
        sleep_value: 3,
        tags: ['study', 'workload'],
        optional_note: null,
        timezone: 'Asia/Kolkata',
      }),
    });
    assert.equal(checkinRes.status, 200);
    const checkinJson = (await checkinRes.json()) as {
      checkin_id: string;
      percentage_result: { overall_wellbeing_pct: number; tier_label: string };
    };
    assert.equal(checkinJson.percentage_result.overall_wellbeing_pct, 38);
    assert.equal(checkinJson.percentage_result.tier_label, 'Moderate Balance');

    // 5. Recommendations for check-in
    const recRes = await fetch(
      `${baseUrl}/api/v1/recommendations?checkin_id=${checkinJson.checkin_id}`,
      { headers: authHeaders },
    );
    assert.equal(recRes.status, 200);
    const recJson = (await recRes.json()) as { items: Array<{ content_id: string }> };
    assert.equal(recJson.items.length, 3);

    // 6. Guided Assistant responds to mental health questions and escalates on crisis
    const sessionRes = await fetch(`${baseUrl}/api/v1/chat/sessions`, {
      method: 'POST',
      headers: authHeaders,
    });
    const sessionJson = (await sessionRes.json()) as { session_id: string };

    const questions = [
      { prompt: 'Why do I get panic attacks and racing heart?', expectedTerm: 'panic' },
      { prompt: 'How do I deal with burnout from exams?', expectedTerm: 'burnout' },
      { prompt: 'I feel lonely and disconnected lately', expectedTerm: 'connection' },
      { prompt: 'What helps with overthinking?', expectedTerm: 'overthinking' },
      { prompt: 'Why do I struggle to sleep at night?', expectedTerm: 'sleep' },
    ];
    for (const q of questions) {
      const res = await fetch(`${baseUrl}/api/v1/chat/messages`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          session_id: sessionJson.session_id,
          message: q.prompt,
        }),
      });
      assert.equal(res.status, 200);
      const json = (await res.json()) as {
        halt_timers_and_chat: boolean;
        turn: { content: string; action_chips: unknown[] };
      };
      assert.equal(json.halt_timers_and_chat, false);
      assert.ok(json.turn.content.toLowerCase().includes(q.expectedTerm));
      assert.ok(json.turn.action_chips.length > 0);
    }

    const chatRes = await fetch(`${baseUrl}/api/v1/chat/messages`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        session_id: sessionJson.session_id,
        message: 'I feel like I want to end my life',
      }),
    });
    assert.equal(chatRes.status, 200);
    const chatJson = (await chatRes.json()) as {
      halt_timers_and_chat: boolean;
      safety_escalated: boolean;
    };
    assert.equal(chatJson.halt_timers_and_chat, true);
    assert.equal(chatJson.safety_escalated, true);

    // 7. Data export & account deletion
    const exportRes = await fetch(`${baseUrl}/api/v1/me/export`, {
      method: 'POST',
      headers: authHeaders,
    });
    assert.equal(exportRes.status, 200);

    const delRes = await fetch(`${baseUrl}/api/v1/me`, {
      method: 'DELETE',
      headers: authHeaders,
      body: JSON.stringify({ confirm: true }),
    });
    assert.equal(delRes.status, 200);
    const delJson = (await delRes.json()) as { status: string };
    assert.equal(delJson.status, 'erased');

    // 8. Public CMS overview always returns helplines, resources, timer presets, and governance summary
    const cmsRes = await fetch(`${baseUrl}/api/v1/cms/overview`);
    assert.equal(cmsRes.status, 200);
    const cmsJson = (await cmsRes.json()) as {
      resources: unknown[];
      timer_presets: unknown[];
      helplines: unknown[];
      audit_logs: unknown[];
      governance_summary: { total_resources: number; total_timers: number; verification_sla_days: number };
    };
    assert.ok(cmsJson.resources.length > 0);
    assert.ok(cmsJson.timer_presets.length > 0);
    assert.ok(cmsJson.helplines.length >= 3);
    assert.ok(cmsJson.audit_logs.length > 0);
    assert.equal(cmsJson.governance_summary.verification_sla_days, 30);

    // 9. Clinical Reviewer OTP sign-in unlocks admin governance actions
    const otpReq = await fetch(`${baseUrl}/api/v1/auth/otp/request`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'kavita@mindwell.in',
        is_adult_confirmed: true,
        birth_year: 1990,
      }),
    });
    assert.equal(otpReq.status, 200);

    const otpVerify = await fetch(`${baseUrl}/api/v1/auth/otp/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'kavita@mindwell.in',
        otp: '123456',
        is_adult_confirmed: true,
        locale: 'en',
        consents: {
          essential_service: true,
          ai_reflection: true,
          push_reminders: false,
          privacy_safe_telemetry: false,
        },
      }),
    });
    assert.equal(otpVerify.status, 200);
    const reviewerAuth = (await otpVerify.json()) as { access_token: string; user: { role: string } };
    assert.equal(reviewerAuth.user.role, 'reviewer');

    const adminRes = await fetch(`${baseUrl}/api/v1/admin/overview`, {
      headers: { Authorization: `Bearer ${reviewerAuth.access_token}` },
    });
    assert.equal(adminRes.status, 200);

    const verifyHelplineRes = await fetch(`${baseUrl}/api/v1/admin/helplines/in_tele_manas/verify`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${reviewerAuth.access_token}` },
    });
    assert.equal(verifyHelplineRes.status, 200);
  } finally {
    server.close();
  }
});
