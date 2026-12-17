/**
 * Mengirim email OTP melalui Resend REST API (tanpa dependency tambahan).
 * Membutuhkan env: RESEND_API_KEY, dan opsional RESEND_FROM.
 */
async function sendOtpEmail({ to, username, otp }) {
  const apiKey = (process.env.RESEND_API_KEY || "").trim();
  if (!apiKey) {
    throw new Error("RESEND_API_KEY belum diatur di file .env server.");
  }

  const from = (process.env.RESEND_FROM || "Vintage Cafe <noreply@vintagecafebth.my.id>").trim();
  const html = `
    <div style="font-family:Inter,Arial,sans-serif;max-width:460px;margin:0 auto;padding:24px;background:#EEEEEE">
      <div style="background:#FFFFFF;border:1px solid #D4E6DD;border-radius:14px;overflow:hidden">
        <div style="background:#0E3B2E;color:#FFFFFF;padding:18px 22px">
          <h2 style="margin:0;font-size:18px">Gudang Vintage Cafe</h2>
          <p style="margin:4px 0 0;color:#D6F7E8;font-size:12px">Reset Password Akun</p>
        </div>
        <div style="padding:22px;color:#071D16;font-size:14px;line-height:1.6">
          <p style="margin-top:0">Halo <b>${username}</b>,</p>
          <p>Gunakan kode OTP berikut untuk mengatur ulang password akun Anda (berlaku selama <b>10 menit</b>):</p>
          <div style="margin:18px 0;padding:14px;text-align:center;background:#D6F7E8;border:1px solid #5EB397;border-radius:10px;font-size:28px;font-weight:800;letter-spacing:6px;color:#0E3B2E">
            ${otp}
          </div>
          <p style="margin-bottom:0;color:#174D38;font-size:12px">Jika Anda tidak meminta reset password, abaikan email ini.</p>
        </div>
      </div>
    </div>
  `;

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [to],
      subject: `Kode OTP Reset Password (${otp}) - Gudang Vintage Cafe`,
      html,
    }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.message || `Gagal mengirim email lewat Resend (${res.status})`);
  }
  return data;
}

module.exports = { sendOtpEmail };
