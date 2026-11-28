// server/email.ts

// Função auxiliar para obter as credenciais
function getBrevoConfig() {
  const apiKey = process.env.BREVO_API_KEY;
  const fromEmail = process.env.BREVO_FROM_EMAIL;
  const fromName = process.env.BREVO_FROM_NAME || " Alem Dart";

  if (!apiKey || !fromEmail) {
    throw new Error("BREVO_API_KEY ou BREVO_FROM_EMAIL não configurados no .env");
  }
  return { apiKey, fromEmail, fromName };
}

// Função genérica de envio usando a API do Brevo (HTTPS, porta 443)
export async function sendBrevoEmail({
  to,
  subject,
  html,
  replyTo,
}: {
  to: string;
  subject: string;
  html: string;
  replyTo?: string;
}) {
  const { apiKey, fromEmail, fromName } = getBrevoConfig();

  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      "api-key": apiKey,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      sender: { name: fromName, email: fromEmail },
      to: [{ email: to }],
      subject,
      htmlContent: html,
      ...(replyTo && { replyTo: { email: replyTo } }),
    }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(`Falha no Brevo: ${response.status} - ${JSON.stringify(errorData)}`);
  }
  return response.json();
}

// Função mantida para o Magic Link (usada no auth)
export async function sendMagicLinkEmail(
  email: string,
  token: string,
  origin: string
): Promise<void> {
  const verifyUrl = `${origin}/api/auth/verify-email?token=${token}`;
  const html = `
    <div style="font-family: Georgia, serif; max-width: 600px; margin: 0 auto; padding: 20px;">
      <h1 style="color: #1a1a2e; border-bottom: 2px solid #F97316; padding-bottom: 10px;">
        Bem-vindo ao Alem Dart
      </h1>
      <p>Clique no botão abaixo para verificar o seu email e criar a sua conta:</p>
      <div style="text-align: center; margin: 30px 0;">
        <a href="${verifyUrl}"
           style="background-color: #F97316; color: white; padding: 14px 28px; text-decoration: none; border-radius: 6px; font-size: 16px; font-weight: bold;">
          Verificar Email
        </a>
      </div>
      <p style="color: #666; font-size: 14px;">
        Este link expira em 1 hora. Se não solicitou este email, pode ignorá-lo em segurança.
      </p>
      <p style="color: #999; font-size: 12px; margin-top: 30px;">
       Alem Dart — Descubra. Coleccione. Crie.
      </p>
    </div>
  `;

  await sendBrevoEmail({
    to: email,
    subject: "Verifique o seu email - Alem Dart",
    html,
  });
}