const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host:   process.env.SMTP_HOST || 'smtp.yandex.ru',
  port:   parseInt(process.env.SMTP_PORT) || 587,
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
  family: 4,  
  tls: {
    rejectUnauthorized: false,
  },
  connectionTimeout: 10000,
  greetingTimeout: 10000,
  socketTimeout: 15000,
});

async function sendPasswordReset(email, resetToken, userName = 'Пользователь') {
  const resetUrl = `${process.env.CLIENT_URL || 'http://localhost:5173'}/reset-password?token=${resetToken}`;
  
  await transporter.sendMail({
    from:    `"3D-Портфолио" <${process.env.SMTP_USER}>`,
    to:      email,
    subject: 'Восстановление пароля — 3D-Портфолио',
    html: `
      <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto; padding: 20px;">
        <h2 style="color: #2563EB;">3D-Портфолио</h2>
        <p>Здравствуйте, ${userName}!</p>
        <p>Вы запросили восстановление пароля.</p>
        <p>Нажмите на кнопку ниже чтобы создать новый пароль:</p>
        <a href="${resetUrl}" target="_self" style="
          display:       inline-block;
          padding:       12px 28px;
          background:    #2563EB;
          color:         white;
          border-radius: 8px;
          text-decoration: none;
          font-weight:   600;
          margin:        16px 0;
        ">Создать новый пароль</a>
        <p style="color: #64748B; font-size: 13px;">
          Ссылка действительна 1 час.<br/>
          Если вы не запрашивали восстановление — проигнорируйте это письмо.
        </p>
        <hr style="border: none; border-top: 1px solid #E2E8F0; margin: 20px 0;" />
        <p style="color: #94A3B8; font-size: 12px;">
          Если кнопка не работает, скопируйте ссылку:<br/>
          <a href="${resetUrl}" target="_self" style="color: #2563EB;">${resetUrl}</a>
        </p>
      </div>
    `,
  });
}

module.exports = { transporter, sendPasswordReset };